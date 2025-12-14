import { createServerSupabaseClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'
import axios from 'axios'

export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient()

    // Check authentication
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { amount, wallet_address } = await request.json()

    if (!amount || amount <= 0) {
      return NextResponse.json({ error: 'Invalid withdrawal amount' }, { status: 400 })
    }

    if (!wallet_address) {
      return NextResponse.json({ error: 'Wallet address required' }, { status: 400 })
    }

    // Check user balance
    const { data: balanceData } = await supabase
      .from('user_balances')
      .select('balance')
      .eq('user_id', user.id)
      .single()

    if (!balanceData || balanceData.balance < amount) {
      return NextResponse.json({ error: 'Insufficient balance' }, { status: 400 })
    }

    // Make withdrawal via NowPayments Payout API
    const payoutResponse = await axios.post(
      'https://api.nowpayments.io/v1/payout',
      {
        amount,
        currency: 'usdtmatic', // Base USDC
        address: wallet_address,
        external_id: `${user.id}-${Date.now()}`,
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.NOWPAYMENTS_API_KEY}`,
          'Content-Type': 'application/json',
        },
        timeout: 15000,
      }
    )

    // Update user balance & log transaction
    await supabase.from('user_balances').update({
      balance: balanceData.balance - amount
    }).eq('user_id', user.id)

    await supabase.from('transactions').insert({
      user_id: user.id,
      type: 'withdrawal',
      amount,
      status: 'pending',
      external_id: payoutResponse.data.id,
    })

    return NextResponse.json({ success: true, payout: payoutResponse.data })
  } catch (error: any) {
    console.error('Withdraw API error:', error.response?.data || error)
    return NextResponse.json(
      { error: error.response?.data?.message || 'Withdrawal failed' },
      { status: 500 }
    )
  }
}
