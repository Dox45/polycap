// import { createServerSupabaseClient } from '@/lib/supabase/server'
// import { NextRequest, NextResponse } from 'next/server'
// import { createClient } from '@supabase/supabase-js'

// // Use service role for webhook processing
// const supabaseAdmin = createClient(
//   process.env.NEXT_PUBLIC_SUPABASE_URL!,
//   process.env.SUPABASE_SERVICE_ROLE_KEY!
// )

// export async function POST(request: NextRequest) {
//   try {
//     const payload = await request.json()

//     console.log('NowPayments webhook received:', payload)

//     const {
//       payment_id,
//       payment_status,
//       pay_amount,
//       actually_paid,
//       price_amount,
//     } = payload

//     // Get deposit from database
//     const { data: deposit, error: depositError } = await supabaseAdmin
//       .from('deposits')
//       .select('*')
//       .eq('payment_id', payment_id)
//       .single()

//     if (depositError || !deposit) {
//       console.error('Deposit not found:', payment_id)
//       return NextResponse.json({ error: 'Deposit not found' }, { status: 404 })
//     }

//     // Update deposit status
//     await supabaseAdmin
//       .from('deposits')
//       .update({
//         payment_status,
//         actually_paid: actually_paid || 0,
//         updated_at: new Date().toISOString(),
//       })
//       .eq('payment_id', payment_id)

//     // If payment is finished, credit user's balance
//     if (payment_status === 'finished') {
//       // Get current user balance
//       const { data: profile } = await supabaseAdmin
//         .from('profiles')
//         .select('balance')
//         .eq('id', deposit.user_id)
//         .single()

//       if (profile) {
//         // Update user balance
//         const { error: balanceError } = await supabaseAdmin
//           .from('profiles')
//           .update({
//             balance: profile.balance + price_amount,
//           })
//           .eq('id', deposit.user_id)

//         if (balanceError) {
//           console.error('Error updating balance:', balanceError)
//         } else {
//           // Update transaction status
//           await supabaseAdmin
//             .from('transactions')
//             .update({ status: 'completed' })
//             .eq('payment_id', payment_id)

//           console.log(`Credited $${price_amount} to user ${deposit.user_id}`)
//         }
//       }
//     } else if (payment_status === 'failed' || payment_status === 'expired') {
//       // Update transaction status to failed
//       await supabaseAdmin
//         .from('transactions')
//         .update({ status: 'failed' })
//         .eq('payment_id', payment_id)

//       console.log(`Payment ${payment_id} ${payment_status}`)
//     }

//     return NextResponse.json({ success: true })
//   } catch (error) {
//     console.error('Webhook error:', error)
//     return NextResponse.json(
//       { error: 'Webhook processing failed' },
//       { status: 500 }
//     )
//   }
// }


import { createClient } from '@supabase/supabase-js'
import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'

// Use service role for webhook processing
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  }
)

export async function POST(request: NextRequest) {
  try {
    const text = await request.text()
    const payload = JSON.parse(text)

    // IPN Verification
    const ipnSecret = process.env.NOWPAYMENTS_IPN_KEY
    const sig = request.headers.get('x-nowpayments-sig')

    if (ipnSecret && sig) {
      const hmac = crypto.createHmac('sha512', ipnSecret)
      const sortedPayload = JSON.stringify(payload, Object.keys(payload).sort())
      hmac.update(sortedPayload)
      const signature = hmac.digest('hex')

      console.log('--- IPN DEBUG ---')
      console.log('IPN Secret (first 4 chars):', ipnSecret.substring(0, 4))
      console.log('Received Signature:', sig)
      console.log('Generated Signature:', signature)
      console.log('Sorted Payload String:', sortedPayload)
      console.log('-----------------')

      if (signature !== sig) {
        console.error('Invalid IPN signature')
        return NextResponse.json({ error: 'Invalid signature', debug: { received: sig, generated: signature } }, { status: 401 })
      }
    } else {
      console.warn('Skipping IPN verification: Missing secret or signature')
    }

    console.log('=== WEBHOOK RECEIVED ===')
    console.log('Payload:', JSON.stringify(payload, null, 2))
    console.log('Headers:', Object.fromEntries(request.headers.entries()))

    // IPN Verification
    const ipnSecret = process.env.NOWPAYMENTS_IPN_KEY
    const sig = request.headers.get('x-nowpayments-sig')

    if (ipnSecret && sig) {
      const hmac = crypto.createHmac('sha512', ipnSecret)
      const sortedPayload = JSON.stringify(sortObject(payload))
      hmac.update(sortedPayload)
      const signature = hmac.digest('hex')

      // Also try raw body signature (in case they sign the raw string)
      const hmacRaw = crypto.createHmac('sha512', ipnSecret)
      hmacRaw.update(text)
      const signatureRaw = hmacRaw.digest('hex')

      console.log('--- IPN DEBUG ---')
      console.log('IPN Secret (first 4 chars):', ipnSecret.substring(0, 4))
      console.log('Received Signature:', sig)
      console.log('Generated Signature (Sorted):', signature)
      console.log('Generated Signature (Raw):', signatureRaw)
      console.log('Sorted Payload String:', sortedPayload)
      console.log('Raw Body String:', text)
      console.log('-----------------')

      if (signature !== sig && signatureRaw !== sig) {
        console.error('Invalid IPN signature')
        return NextResponse.json({ error: 'Invalid signature', debug: { received: sig, generated: signature, generatedRaw: signatureRaw } }, { status: 401 })
      }
    } else {
      console.warn('Skipping IPN verification: Missing secret or signature')
    }

    console.log('=== WEBHOOK RECEIVED ===')
    console.log('Payload:', JSON.stringify(payload, null, 2))
    console.log('Headers:', Object.fromEntries(request.headers.entries()))

    const {
      payment_id,
      payment_status,
      pay_amount,
      actually_paid,
      price_amount,
      order_id,
    } = payload

    if (!payment_id) {
      console.error('Missing payment_id in webhook payload')
      return NextResponse.json({ error: 'Missing payment_id' }, { status: 400 })
    }

    console.log(`Processing payment ${payment_id} with status: ${payment_status}`)

    // Get deposit from database
    const { data: deposit, error: depositError } = await supabaseAdmin
      .from('deposits')
      .select('*')
      .eq('payment_id', payment_id.toString()) // Ensure string comparison
      .single()

    if (depositError || !deposit) {
      console.error('Deposit not found:', payment_id, depositError)
      return NextResponse.json({ error: 'Deposit not found' }, { status: 404 })
    }

    console.log('Found deposit:', deposit)

    // ... rest of the handler
  } catch (err: any) { // Use any to capture standard Error
    console.error('=== WEBHOOK ERROR ===')
    console.error('Error details:', err)
    // ...
  }

  // Helper for recursive sorting
  function sortObject(obj: any): any {
    if (typeof obj !== 'object' || obj === null) {
      return obj
    }
    if (Array.isArray(obj)) {
      return obj.map(sortObject)
    }
    return Object.keys(obj).sort().reduce((result: any, key: string) => {
      result[key] = sortObject(obj[key])
      return result
    }, {})
  }

  // Update deposit status
  const { error: updateError } = await supabaseAdmin
    .from('deposits')
    .update({
      payment_status,
      actually_paid: actually_paid || 0,
      updated_at: new Date().toISOString(),
    })
    .eq('payment_id', payment_id)

  if (updateError) {
    console.error('Error updating deposit:', updateError)
    return NextResponse.json(
      { error: 'Failed to update deposit' },
      { status: 500 }
    )
  }

  console.log('Deposit updated successfully')

  // If payment is finished, credit user's balance
  if (payment_status === 'finished') {
    console.log('Payment finished, crediting user balance...')

    // Get current user balance
    const { data: profile, error: profileError } = await supabaseAdmin
      .from('profiles')
      .select('balance')
      .eq('id', deposit.user_id)
      .single()

    if (profileError || !profile) {
      console.error('Profile not found:', deposit.user_id, profileError)
      return NextResponse.json(
        { error: 'User profile not found' },
        { status: 404 }
      )
    }

    console.log('Current balance:', profile.balance)
    console.log('Crediting amount:', price_amount)

    // Update user balance
    const newBalance = parseFloat(profile.balance) + parseFloat(price_amount)
    const { error: balanceError } = await supabaseAdmin
      .from('profiles')
      .update({
        balance: newBalance,
      })
      .eq('id', deposit.user_id)

    if (balanceError) {
      console.error('Error updating balance:', balanceError)
      return NextResponse.json(
        { error: 'Failed to update balance' },
        { status: 500 }
      )
    }

    console.log('Balance updated successfully. New balance:', newBalance)

    // Update transaction status
    const { error: txError } = await supabaseAdmin
      .from('transactions')
      .update({ status: 'completed' })
      .eq('payment_id', payment_id)

    if (txError) {
      console.error('Error updating transaction:', txError)
    } else {
      console.log('Transaction marked as completed')
    }

    console.log(`✅ Successfully credited $${price_amount} to user ${deposit.user_id}`)
  } else if (payment_status === 'failed' || payment_status === 'expired') {
    console.log(`Payment ${payment_status}, marking transaction as failed...`)

    // Update transaction status to failed
    const { error: txError } = await supabaseAdmin
      .from('transactions')
      .update({ status: 'failed' })
      .eq('payment_id', payment_id)

    if (txError) {
      console.error('Error updating transaction:', txError)
    } else {
      console.log('Transaction marked as failed')
    }
  } else {
    console.log(`Payment status: ${payment_status} - no action needed yet`)
  }

  console.log('=== WEBHOOK PROCESSED SUCCESSFULLY ===')
  return NextResponse.json({ success: true, status: payment_status })
} catch (error) {
  console.error('=== WEBHOOK ERROR ===')
  console.error('Error details:', error)
  console.error('Stack trace:', error instanceof Error ? error.stack : 'No stack trace')

  return NextResponse.json(
    { error: 'Webhook processing failed', details: error instanceof Error ? error.message : 'Unknown error' },
    { status: 500 }
  )
}
}

// Allow GET requests to verify webhook is working
export async function GET(request: NextRequest) {
  return NextResponse.json({
    status: 'ok',
    message: 'PolyCap webhook endpoint is running',
    timestamp: new Date().toISOString()
  })
}