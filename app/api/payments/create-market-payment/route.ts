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

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { amount, type } = await request.json()

    // Validate input
    if (!amount || amount < 5) {
      return NextResponse.json(
        { error: 'Invalid amount' },
        { status: 400 }
      )
    }

    // Create payment with NowPayments
    const nowPaymentsResponse = await axios.post(
      'https://api.nowpayments.io/v1/payment',
      {
        price_amount: amount,
        price_currency: 'usd',
        pay_currency: 'usdcbase', // USDC on Base
        order_id: `${user.id}-${type}-${Date.now()}`,
        order_description: `PolyCap ${type === 'market_creation' ? 'Market Creation Fee' : 'Deposit'} - $${amount}`,
        ipn_callback_url: `${process.env.NEXT_PUBLIC_APP_URL}/api/payments/webhook`,
      },
      {
        headers: {
          'x-api-key': process.env.NOWPAYMENTS_API_KEY!,
          'Content-Type': 'application/json',
        },
      }
    )

    const paymentData = nowPaymentsResponse.data

    // Store deposit in database
    const { data: deposit, error: depositError } = await supabase
      .from('deposits')
      .insert({
        user_id: user.id,
        payment_id: paymentData.payment_id,
        payment_status: paymentData.payment_status,
        pay_address: paymentData.pay_address,
        pay_amount: paymentData.pay_amount,
        pay_currency: paymentData.pay_currency,
        price_amount: paymentData.price_amount,
        price_currency: paymentData.price_currency,
        network: 'base',
      })
      .select()
      .single()

    if (depositError) {
      console.error('Error storing deposit:', depositError)
      return NextResponse.json(
        { error: 'Failed to store payment' },
        { status: 500 }
      )
    }

    // Create pending transaction
    await supabase.from('transactions').insert({
      user_id: user.id,
      type: type === 'market_creation' ? 'deposit' : 'deposit',
      amount: paymentData.price_amount,
      status: 'pending',
      payment_id: paymentData.payment_id,
    })

    return NextResponse.json({
      payment_id: paymentData.payment_id,
      payment_status: paymentData.payment_status,
      pay_address: paymentData.pay_address,
      pay_amount: paymentData.pay_amount,
      pay_currency: paymentData.pay_currency,
      price_amount: paymentData.price_amount,
      price_currency: paymentData.price_currency,
      network: 'base',
    })
  } catch (error: any) {
    console.error('Create market payment error:', error.response?.data || error)
    return NextResponse.json(
      { error: error.response?.data?.message || 'Failed to create payment' },
      { status: 500 }
    )
  }
}