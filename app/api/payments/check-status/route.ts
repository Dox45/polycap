import { NextRequest, NextResponse } from 'next/server'
import axios from 'axios'

export async function GET(request: NextRequest) {
  try {
    const payment_id = request.nextUrl.searchParams.get('payment_id')

    if (!payment_id) {
      return NextResponse.json(
        { error: 'Missing payment_id' },
        { status: 400 }
      )
    }

    // Get payment status from NowPayments
    const response = await axios.get(
      `https://api.nowpayments.io/v1/payment/${payment_id}`,
      {
        headers: {
          'x-api-key': process.env.NOWPAYMENTS_API_KEY!,
        },
      }
    )

    const paymentData = response.data

    return NextResponse.json({
      payment_id: paymentData.payment_id,
      payment_status: paymentData.payment_status,
      pay_address: paymentData.pay_address,
      pay_amount: paymentData.pay_amount,
      actually_paid: paymentData.actually_paid,
      pay_currency: paymentData.pay_currency,
      price_amount: paymentData.price_amount,
      price_currency: paymentData.price_currency,
      created_at: paymentData.created_at,
      updated_at: paymentData.updated_at,
    })
  } catch (error: any) {
    console.error('Check status error:', error.response?.data || error)
    return NextResponse.json(
      { error: error.response?.data?.message || 'Failed to check status' },
      { status: 500 }
    )
  }
}