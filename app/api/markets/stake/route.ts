import { createServerSupabaseClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient()

    // Check auth
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { market_id, outcome } = await request.json()

    if (!market_id || !outcome)
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })

    if (outcome !== 'yes' && outcome !== 'no')
      return NextResponse.json({ error: 'Invalid outcome' }, { status: 400 })

    // Fetch user profile
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('balance, total_trades')
      .eq('id', user.id)
      .single()

    if (profileError || !profile)
      return NextResponse.json({ error: 'User not found' }, { status: 404 })

    // Fetch market
    const { data: market, error: marketError } = await supabase
      .from('markets')
      .select('*')
      .eq('id', market_id)
      .single()

    if (marketError || !market)
      return NextResponse.json({ error: 'Market not found' }, { status: 404 })

    const now = new Date()
    if (market.status !== 'active' || new Date(market.end_date) < now)
      return NextResponse.json({ error: 'Market is not active or has ended' }, { status: 400 })

    const stakeAmount = market.price

    //check if user has staked before
    const { data: existing } = await supabase
      .from('transactions')
      .select('id')
      .eq('user_id', user.id)
      .eq('market_id', market_id)
      .eq('type', 'stake')
      .eq('status', 'completed')
      .maybeSingle()

    if (existing) {
      return NextResponse.json({
        error: 'You have already participated in this market'
      }, { status: 400 })
    }


    if (profile.balance < stakeAmount)
      return NextResponse.json({ error: 'Insufficient balance' }, { status: 400 })

    // Deduct user balance and increment total trades
    const { error: balanceError } = await supabase
      .from('profiles')
      .update({
        balance: profile.balance - stakeAmount,
        total_trades: (profile.total_trades || 0) + 1,
      })
      .eq('id', user.id)

    if (balanceError) return NextResponse.json({ error: 'Failed to update balance' }, { status: 500 })

    // Insert position (prevent duplicate for same user/market/outcome)
    const { error: positionError } = await supabase.from('positions').upsert(
      {
        user_id: user.id,
        market_id,
        outcome,
        amount: stakeAmount,
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
      },
      { onConflict: ['user_id', 'market_id', 'outcome'] }
    )

    if (positionError) {
      // Rollback balance
      await supabase.from('profiles').update({ balance: profile.balance }).eq('id', user.id)
      return NextResponse.json({ error: 'Failed to record stake' }, { status: 500 })
    }

    // Increment participants count
    const { error: countError } = await supabase
      .from('markets')
      .update({
        yes_participants: outcome === 'yes' ? (market.yes_participants || 0) + 1 : market.yes_participants,
        no_participants: outcome === 'no' ? (market.no_participants || 0) + 1 : market.no_participants,
      })
      .eq('id', market_id)

    if (countError) console.error('Failed to increment participant count:', countError)

    // Create transaction record
    await supabase.from('transactions').insert({
      user_id: user.id,
      market_id,
      type: 'stake',
      amount: stakeAmount,
      outcome,
      status: 'completed',
      created_at: new Date(),
    })

    return NextResponse.json({
      success: true,
      message: 'Stake placed successfully',
      amount: stakeAmount,
      outcome,
    })
  } catch (error) {
    console.error('Stake error:', error)
    return NextResponse.json({ error: 'An unexpected error occurred' }, { status: 500 })
  }
}
