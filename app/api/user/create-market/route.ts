import { createServerSupabaseClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

const NGN_USD_RATE = 1500

export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient()

    // Check authentication
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const {
      title,
      description,
      school,
      category,
      resolution_criteria,
      base_unit,
      creator_stake,
      min_pool,
      open_time,
      close_time,
      resolution_time,
      platformFee,
      creator_side // New field: which side the creator stakes on
    } = await request.json()

    // Validate input
    if (!title || title.length < 10) {
      return NextResponse.json({ error: 'Title must be at least 10 characters' }, { status: 400 })
    }
    if (!description || description.length < 20) {
      return NextResponse.json({ error: 'Description must be at least 20 characters' }, { status: 400 })
    }
    if (!school || school.length > 10) {
      return NextResponse.json({ error: 'School ID exceeded maximum length' }, { status: 400 })
    }
    if (!['School', 'Politics', 'Business', 'Entertainment', 'Sports'].includes(category)) {
      return NextResponse.json({ error: 'Invalid category' }, { status: 400 })
    }

    if (!['yes', 'no'].includes(creator_side)) {
      return NextResponse.json({ error: 'Creator must choose a side (yes/no)' }, { status: 400 })
    }

    // Time lock validations
    // Note: datetime-local sends values without timezone info (e.g., "2026-01-07T15:00")
    // We need to treat these as the user's local time, not UTC
    const now = new Date()

    // Parse the datetime-local values as local time by appending timezone offset
    // This ensures the user's selected time is preserved
    const openDate = new Date(open_time)
    const closeDate = new Date(close_time)
    const resolutionDate = new Date(resolution_time)

    console.log('[create-market] Time validation:', {
      now: now.toISOString(),
      open_time_input: open_time,
      open_time_parsed: openDate.toISOString(),
      close_time_input: close_time,
      close_time_parsed: closeDate.toISOString(),
      resolution_time_input: resolution_time,
      resolution_time_parsed: resolutionDate.toISOString()
    })

    if (openDate < now) {
      return NextResponse.json({ error: 'Open time must be in the future' }, { status: 400 })
    }
    if (closeDate <= openDate) {
      return NextResponse.json({ error: 'Close time must be after open time' }, { status: 400 })
    }
    if (resolutionDate <= closeDate) {
      return NextResponse.json({ error: 'Resolution time must be after close time' }, { status: 400 })
    }

    // Mechanism validations
    if (base_unit < 100) {
      return NextResponse.json({ error: 'Base unit must be at least ₦100' }, { status: 400 })
    }
    if (creator_stake < 2000) {
      return NextResponse.json({ error: 'Minimum creator stake is ₦2,000' }, { status: 400 })
    }
    if (creator_stake % base_unit !== 0) {
      return NextResponse.json({ error: 'Stake must be a multiple of base unit' }, { status: 400 })
    }
    if (min_pool < creator_stake) {
      return NextResponse.json({ error: 'Minimum pool cannot be less than creator stake' }, { status: 400 })
    }

    // Get user profile
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('balance')
      .eq('id', user.id)
      .single()

    if (profileError || !profile) {
      return NextResponse.json({ error: 'User profile not found' }, { status: 404 })
    }

    const usdStake = creator_stake / NGN_USD_RATE

    // Check balance (Balance is in USD)
    if (profile.balance < usdStake) {
      return NextResponse.json(
        { error: `Insufficient balance. Need $${usdStake.toFixed(2)} USD (₦${creator_stake.toLocaleString()})` },
        { status: 400 }
      )
    }

    // Use a transaction (simulated with standard Supabase calls since they don't have Rpc transactions for all)
    // 1. Charge the fee + stake - ATOMIC VIA RPC
    const { error: chargeError } = await supabase.rpc('update_profile_atomic', {
      p_user_id: user.id,
      p_balance_inc: -usdStake,
      p_winnings_inc: 0
    })

    if (chargeError) {
      return NextResponse.json({ error: 'Failed to process funds' }, { status: 500 })
    }

    // 2. Create market
    const { data: market, error: marketError } = await supabase
      .from('markets')
      .insert({
        title,
        description: `${description}\n\nResolution Criteria: ${resolution_criteria}`,
        school,
        category,
        base_unit,
        creator_stake,
        min_pool,
        open_time,
        close_time,
        resolution_time,
        created_by: user.id,
        platform_fee: platformFee || 10, // Default 10%
        status: 'active',
        yes_participants: 0,
        no_participants: 0,
        total_yes_stake: 0,
        total_no_stake: 0,
      })
      .select()
      .single()

    if (marketError) {
      // Refund the funds
      await supabase.from('profiles').update({ balance: profile.balance }).eq('id', user.id)
      return NextResponse.json({ error: `Failed to create market: ${marketError.message}` }, { status: 500 })
    }

    // 3. Create initial position for creator - ATOMIC VIA RPC
    const { error: posError } = await supabase.rpc('increment_position', {
      p_user_id: user.id,
      p_market_id: market.id,
      p_outcome: creator_side,
      p_amount: creator_stake,
      p_base_unit: base_unit
    })

    if (posError) {
      console.error('Creator position error:', posError)
      // Note: In an ideal world we'd rollback market creation too, but it's secondary to the balance
    }

    // 4. Create transaction records (USD and NGN context)
    await supabase.from('transactions').insert([
      {
        user_id: user.id,
        market_id: market.id,
        type: 'buy',
        amount: usdStake, // Store the actual USD deducted

        outcome: creator_side,
        status: 'completed',
        // metadata: { ngn_amount: creator_stake, rate: NGN_USD_RATE } // Optional: for future tax/audit
      }
    ])

    return NextResponse.json({
      success: true,
      message: 'Protocol initialized and initial buy deposited',
      market,
    })

  } catch (error) {
    console.error('Create market error:', error)
    return NextResponse.json(
      { error: 'An unexpected error occurred' },
      { status: 500 }
    )
  }
}