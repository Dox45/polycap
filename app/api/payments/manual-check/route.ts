import { createClient } from '@supabase/supabase-js'
import { NextRequest, NextResponse } from 'next/server'
import axios from 'axios'

// Use service role for manual check
const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export async function POST(request: NextRequest) {
    try {
        const { payment_id } = await request.json()

        if (!payment_id) {
            return NextResponse.json(
                { error: 'Payment ID is required' },
                { status: 400 }
            )
        }

        console.log('=== MANUAL CHECK STARTED ===')
        console.log('Payment ID:', payment_id)

        // 1. Get payment status from NowPayments
        console.log('Fetching from NowPayments...')
        const nowPaymentsResponse = await axios.get(
            `https://api.nowpayments.io/v1/payment/${payment_id}`,
            {
                headers: {
                    'x-api-key': process.env.NOWPAYMENTS_API_KEY!,
                },
            }
        )

        const paymentData = nowPaymentsResponse.data
        console.log('NowPayments status:', paymentData.payment_status)
        console.log('Actually paid:', paymentData.actually_paid)

        // 2. Get deposit from database
        console.log('Fetching from database...')
        const { data: deposit, error: depositError } = await supabaseAdmin
            .from('deposits')
            .select('*')
            .eq('payment_id', payment_id)
            .single()

        if (depositError || !deposit) {
            console.error('Deposit not found:', depositError)
            return NextResponse.json(
                { error: 'Deposit not found in database' },
                { status: 404 }
            )
        }

        console.log('Database status:', deposit.payment_status)
        console.log('User ID:', deposit.user_id)

        // 3. Update deposit if status changed
        if (deposit.payment_status !== paymentData.payment_status) {
            console.log('Status mismatch! Updating...')

            const { error: updateError } = await supabaseAdmin
                .from('deposits')
                .update({
                    payment_status: paymentData.payment_status,
                    actually_paid: paymentData.actually_paid || 0,
                    updated_at: new Date().toISOString(),
                })
                .eq('payment_id', payment_id)

            if (updateError) {
                console.error('Failed to update deposit:', updateError)
                return NextResponse.json(
                    { error: 'Failed to update deposit' },
                    { status: 500 }
                )
            }

            console.log('Deposit updated successfully')
        }

        // 4. Credit balance if finished and not already credited
        if (paymentData.payment_status === 'finished') {
            console.log('Payment is finished. Checking if balance was credited...')

            // Check transaction status
            const { data: transaction } = await supabaseAdmin
                .from('transactions')
                .select('status')
                .eq('payment_id', payment_id)
                .single()

            if (transaction?.status === 'completed') {
                console.log('Balance already credited')
                return NextResponse.json({
                    success: true,
                    message: 'Payment already processed',
                    status: paymentData.payment_status,
                    already_credited: true,
                })
            }

            // Get profile
            const { data: profile } = await supabaseAdmin
                .from('profiles')
                .select('balance')
                .eq('id', deposit.user_id)
                .single()

            if (!profile) {
                console.error('Profile not found')
                return NextResponse.json(
                    { error: 'User profile not found' },
                    { status: 404 }
                )
            }

            // Update balance
            const newBalance = parseFloat(profile.balance) + parseFloat(paymentData.price_amount)
            console.log('Crediting balance:', {
                current: profile.balance,
                amount: paymentData.price_amount,
                new: newBalance,
            })

            const { error: balanceError } = await supabaseAdmin
                .from('profiles')
                .update({ balance: newBalance })
                .eq('id', deposit.user_id)

            if (balanceError) {
                console.error('Failed to update balance:', balanceError)
                return NextResponse.json(
                    { error: 'Failed to credit balance' },
                    { status: 500 }
                )
            }

            // Mark transaction as completed
            await supabaseAdmin
                .from('transactions')
                .update({ status: 'completed' })
                .eq('payment_id', payment_id)

            console.log('✅ Balance credited successfully!')

            return NextResponse.json({
                success: true,
                message: 'Balance credited successfully',
                amount_credited: paymentData.price_amount,
                new_balance: newBalance,
                status: paymentData.payment_status,
            })
        }

        console.log('=== MANUAL CHECK COMPLETED ===')

        return NextResponse.json({
            success: true,
            message: 'Status checked and updated',
            payment_status: paymentData.payment_status,
            database_status: deposit.payment_status,
            updated: deposit.payment_status !== paymentData.payment_status,
        })
    } catch (error: any) {
        console.error('=== MANUAL CHECK ERROR ===')
        console.error('Error:', error.response?.data || error.message)

        return NextResponse.json(
            {
                error: 'Manual check failed',
                details: error.response?.data?.message || error.message,
            },
            { status: 500 }
        )
    }
}