import { createServerSupabaseClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

const NGN_USD_RATE = 1500

export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient()

    // Check auth
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { market_id, outcome, amount } = await request.json()

    if (!market_id || !outcome || !amount)
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })

    if (outcome !== 'yes' && outcome !== 'no')
      return NextResponse.json({ error: 'Invalid outcome' }, { status: 400 })

    // Fetch market first to get constraints
    const { data: market, error: marketError } = await supabase
      .from('markets')
      .select('*')
      .eq('id', market_id)
      .single()

    if (marketError || !market)
      return NextResponse.json({ error: 'Market not found' }, { status: 404 })

    // 1. Time locks validation
    const now = new Date()
    if (market.status !== 'active') {
      return NextResponse.json({ error: 'Market is not active' }, { status: 400 })
    }
    if (new Date(market.open_time) > now) {
      return NextResponse.json({ error: 'Market has not opened yet' }, { status: 400 })
    }
    if (new Date(market.close_time) < now) {
      return NextResponse.json({ error: 'Market betting has closed' }, { status: 400 })
    }

    // 2. Base unit validation
    if (amount % market.base_unit !== 0) {
      return NextResponse.json({ error: `Amount must be a multiple of the base unit (₦${market.base_unit})` }, { status: 400 })
    }

    // 3. User & Position validation
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('balance, total_trades')
      .eq('id', user.id)
      .single()

    if (profileError || !profile)
      return NextResponse.json({ error: 'User profile not found' }, { status: 404 })

    const usdAmount = Math.round((amount / NGN_USD_RATE) * 100) / 100 // Round to 2 decimal places for USD

    if (profile.balance < usdAmount)
      return NextResponse.json({ error: `Insufficient balance. Need $${usdAmount.toFixed(2)} USD` }, { status: 400 })

    // Side immutability: check if user already has a position on the OPPOSITE side
    const { data: oppositePosition } = await supabase
      .from('positions')
      .select('id')
      .eq('user_id', user.id)
      .eq('market_id', market_id)
      .neq('outcome', outcome)
      .maybeSingle()

    if (oppositePosition) {
      return NextResponse.json({ error: 'Side immutability: You cannot change sides once an order is placed' }, { status: 400 })
    }

    // 4. Max stake enforcement (≤ 30% of total potential pool or fixed logic)
    // We fetch the current transactions for this market to get the total pool size
    const { data: poolStats } = await supabase
      .from('transactions')
      .select('amount')
      .eq('market_id', market_id)
      .in('type', ['stake', 'buy'])
      .eq('status', 'completed')

    const totalPool = (poolStats?.reduce((sum, tx) => sum + tx.amount, 0) || 0)
    const maxStakePerUser = Math.max(market.base_unit * 10, totalPool * 0.3) // 30% or at least 10 units

    // Fetch user current stake ON THIS SIDE
    const { data: currentPosition } = await supabase
      .from('positions')
      .select('stake_amount')
      .eq('user_id', user.id)
      .eq('market_id', market_id)
      .eq('outcome', outcome)  // CRITICAL: Must filter by outcome
      .maybeSingle()

    const currentStake = currentPosition?.stake_amount || 0
    const futureStake = currentStake + amount
    if (futureStake > maxStakePerUser && totalPool > market.base_unit * 20) {
      return NextResponse.json({
        error: `Exceeds max stake (₦${maxStakePerUser.toLocaleString()}). Regulation cap is in effect.`
      }, { status: 400 })
    }

    console.log('[stake] Processing stake:', {
      user_id: user.id,
      market_id,
      outcome,
      amount_ngn: amount,
      amount_usd: usdAmount,
      current_stake: currentPosition?.stake_amount || 0,
      future_stake: futureStake,
      is_new_participant: !currentPosition
    })

    // 5. Transactional updates - ATOMIC VIA RPC
    // 1. Charge balance (Atomic Increment)
    const { error: balanceError } = await supabase.rpc('update_profile_atomic', {
      p_user_id: user.id,
      p_balance_inc: -usdAmount,
      p_winnings_inc: 0
    })

    if (balanceError) {
      console.error('[stake] Balance update failed:', balanceError)
      // If RPC doesn't exist yet, we fall back to the old logic or inform the user
      if (balanceError.message?.includes('function') && balanceError.message?.includes('does not exist')) {
        return NextResponse.json({
          error: 'Atomic Protocol not initialized. Admin must run the SQL scripts in Supabase.',
          details: 'Please refer to /supabase/rpc/ documentation.'
        }, { status: 500 })
      }
      return NextResponse.json({ error: 'Failed to update balance' }, { status: 500 })
    }

    // 2. Update position (Atomic Increment)
    const { error: positionError } = await supabase.rpc('increment_position', {
      p_user_id: user.id,
      p_market_id: market_id,
      p_outcome: outcome,
      p_amount: amount,
      p_base_unit: market.base_unit
    })

    if (positionError) {
      console.error('[stake] Position update failed:', positionError)
      // Rollback balance (Atomic)
      await supabase.rpc('update_profile_atomic', {
        p_user_id: user.id,
        p_balance_inc: usdAmount,
        p_winnings_inc: 0
      })
      return NextResponse.json({ error: 'Failed to record stake' }, { status: 500 })
    }

    console.log('[stake] Atomic updates completed via RPC')

    console.log('[stake] Atomic updates completed via RPC (Position + Market Stats)')

    // 7. Record transaction (Store USD as the source of truth for the ledger)
    const { error: txError } = await supabase.from('transactions').insert({
      user_id: user.id,
      market_id,
      type: 'buy',
      amount: usdAmount,
      outcome,
      status: 'completed',
    })

    if (txError) {
      console.error('[stake] Transaction insert failed:', txError)
      // We don't return error here because the stake WAS successful in balance/position/market
      // but we log it for manual reconciliation.
    }

    console.log('[order] SUCCESS - Order completed successfully')

    return NextResponse.json({
      success: true,
      message: `Order of ₦${amount.toLocaleString()} ($${usdAmount.toFixed(2)}) confirmed.`,
      new_total_position: futureStake,
    })
  } catch (error) {
    console.error('[stake] Unhandled error:', error)
    return NextResponse.json({ error: 'An unexpected error occurred' }, { status: 500 })
  }
}
