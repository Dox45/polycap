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

    const usdAmount = amount / NGN_USD_RATE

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
      return NextResponse.json({ error: 'Side immutability: You cannot change sides once staked' }, { status: 400 })
    }

    // 4. Max stake enforcement (≤ 30% of total potential pool or fixed logic)
    // We fetch the current transactions for this market to get the total pool size
    const { data: poolStats } = await supabase
      .from('transactions')
      .select('amount')
      .eq('market_id', market_id)
      .eq('type', 'stake')
      .eq('status', 'completed')

    const totalPool = (poolStats?.reduce((sum, tx) => sum + tx.amount, 0) || 0)
    const maxStakePerUser = Math.max(market.base_unit * 10, totalPool * 0.3) // 30% or at least 10 units

    // Fetch user current stake
    const { data: currentPosition } = await supabase
      .from('positions')
      .select('stake_amount')
      .eq('user_id', user.id)
      .eq('market_id', market_id)
      .maybeSingle()

    const futureStake = (currentPosition?.stake_amount || 0) + amount
    if (futureStake > maxStakePerUser && totalPool > market.base_unit * 20) {
      return NextResponse.json({
        error: `Exceeds max stake (₦${maxStakePerUser.toLocaleString()}). Regulation cap is in effect.`
      }, { status: 400 })
    }

    // 5. Transactional updates
    // Update balance
    const { error: balanceError } = await supabase
      .from('profiles')
      .update({
        balance: profile.balance - usdAmount,
        total_trades: (profile.total_trades || 0) + 1,
      })
      .eq('id', user.id)

    if (balanceError) return NextResponse.json({ error: 'Failed to update balance' }, { status: 500 })

    // Upsert position
    const { error: positionError } = await supabase.from('positions').upsert(
      {
        user_id: user.id,
        market_id,
        outcome,
        stake_amount: futureStake,
        weight: futureStake / market.base_unit,
        is_active: true,
        updated_at: new Date(),
      },
      { onConflict: 'user_id,market_id,outcome' }
    )

    if (positionError) {
      // Rollback balance
      await supabase.from('profiles').update({ balance: profile.balance }).eq('id', user.id)
      return NextResponse.json({ error: 'Failed to record stake' }, { status: 500 })
    }

    // Record transaction (Store USD)
    await supabase.from('transactions').insert({
      user_id: user.id,
      market_id,
      type: 'stake',
      amount: usdAmount,
      outcome,
      status: 'completed',
    })

    // 6. Update market pool stats and participant counts
    const updateData: any = {
      [outcome === 'yes' ? 'total_yes_stake' : 'total_no_stake']: (market[outcome === 'yes' ? 'total_yes_stake' : 'total_no_stake'] || 0) + amount
    }

    if (!currentPosition) {
      updateData[outcome === 'yes' ? 'yes_participants' : 'no_participants'] = (market[outcome === 'yes' ? 'yes_participants' : 'no_participants'] || 0) + 1
    }

    await supabase
      .from('markets')
      .update(updateData)
      .eq('id', market.id)

    return NextResponse.json({
      success: true,
      message: `Stake of ₦${amount.toLocaleString()} ($${usdAmount.toFixed(2)}) confirmed.`,
      new_total_stake: futureStake,
    })
  } catch (error) {
    console.error('Stake error:', error)
    return NextResponse.json({ error: 'An unexpected error occurred' }, { status: 500 })
  }
}
