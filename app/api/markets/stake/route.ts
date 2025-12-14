import { createServerSupabaseClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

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

    const { market_id, outcome, amount } = await request.json()

    // Validate input
    if (!market_id || !outcome || !amount) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    if (outcome !== 'yes' && outcome !== 'no') {
      return NextResponse.json({ error: 'Invalid outcome' }, { status: 400 })
    }

    if (amount < 0.1) {
      return NextResponse.json(
        { error: 'Minimum stake is $1' },
        { status: 400 }
      )
    }

    // Get user profile
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('balance, total_trades')
      .eq('id', user.id)
      .single()

    if (profileError || !profile) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Check balance
    if (profile.balance < amount) {
      return NextResponse.json(
        { error: 'Insufficient balance' },
        { status: 400 }
      )
    }

    // Get market
    const { data: market, error: marketError } = await supabase
      .from('markets')
      .select('*')
      .eq('id', market_id)
      .single()

    if (marketError || !market) {
      return NextResponse.json({ error: 'Market not found' }, { status: 404 })
    }

    // Check if market is active
    if (market.status !== 'active') {
      return NextResponse.json(
        { error: 'Market is not active' },
        { status: 400 }
      )
    }

    // Check if market has ended
    if (new Date(market.end_date) < new Date()) {
      return NextResponse.json({ error: 'Market has ended' }, { status: 400 })
    }

    // Calculate current price and shares
    const currentPrice = outcome === 'yes' ? market.yes_price : market.no_price
    const shares = amount / currentPrice

    // Start transaction - update user balance
    const { error: balanceError } = await supabase
      .from('profiles')
      .update({
        balance: profile.balance - amount,
        total_trades: (profile.total_trades || 0) + 1,
      })
      .eq('id', user.id)

    if (balanceError) {
      return NextResponse.json(
        { error: 'Failed to update balance' },
        { status: 500 }
      )
    }

    // Update or create position
    const { data: existingPosition } = await supabase
      .from('positions')
      .select('*')
      .eq('user_id', user.id)
      .eq('market_id', market_id)
      .eq('outcome', outcome)
      .single()

    if (existingPosition) {
      // Update existing position
      const newTotalAmount = existingPosition.amount + amount
      const newTotalShares = existingPosition.shares + shares
      const newAvgPrice = newTotalAmount / newTotalShares

      const { error: positionError } = await supabase
        .from('positions')
        .update({
          amount: newTotalAmount,
          shares: newTotalShares,
          avg_price: newAvgPrice,
        })
        .eq('id', existingPosition.id)

      if (positionError) {
        // Rollback balance
        await supabase
          .from('profiles')
          .update({ balance: profile.balance })
          .eq('id', user.id)

        return NextResponse.json(
          { error: 'Failed to update position' },
          { status: 500 }
        )
      }
    } else {
      // Create new position
      const { error: positionError } = await supabase.from('positions').insert({
        user_id: user.id,
        market_id,
        outcome,
        amount,
        shares,
        avg_price: currentPrice,
        is_active: true,
      })

      if (positionError) {
        // Rollback balance
        await supabase
          .from('profiles')
          .update({ balance: profile.balance })
          .eq('id', user.id)

        return NextResponse.json(
          { error: 'Failed to create position' },
          { status: 500 }
        )
      }
    }

    // Update market prices using the database function
    const { data: newPrices, error: priceError } = await supabase.rpc(
      'update_market_prices',
      {
        p_market_id: market_id,
        p_outcome: outcome,
        p_amount: amount,
      }
    )

    if (priceError) {
      console.error('Error updating market prices:', priceError)
    }

    // Create transaction record
    await supabase.from('transactions').insert({
      user_id: user.id,
      market_id,
      type: 'stake',
      amount,
      outcome,
      status: 'completed',
    })

    return NextResponse.json({
      success: true,
      message: 'Stake placed successfully',
      shares,
      avg_price: currentPrice,
    })
  } catch (error) {
    console.error('Stake error:', error)
    return NextResponse.json(
      { error: 'An unexpected error occurred' },
      { status: 500 }
    )
  }
}