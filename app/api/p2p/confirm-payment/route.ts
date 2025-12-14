import { createServerSupabaseClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
    try {
        const supabase = await createServerSupabaseClient()

        const {
            data: { user },
        } = await supabase.auth.getUser()

        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { order_number, payment_reference } = await request.json()

        if (!order_number || !payment_reference) {
            return NextResponse.json(
                { error: 'Missing required fields' },
                { status: 400 }
            )
        }

        // Get order
        const { data: order, error: orderError } = await supabase
            .from('p2p_orders')
            .select('*')
            .eq('order_number', order_number)
            .eq('buyer_id', user.id)
            .single()

        if (orderError || !order) {
            return NextResponse.json({ error: 'Order not found' }, { status: 404 })
        }

        if (order.status !== 'pending') {
            return NextResponse.json(
                { error: 'Order already processed' },
                { status: 400 }
            )
        }

        // Update order with payment info
        const { error: updateError } = await supabase
            .from('p2p_orders')
            .update({
                status: 'paid',
                payment_reference,
                updated_at: new Date().toISOString(),
            })
            .eq('id', order.id)

        if (updateError) {
            console.error('Error updating order:', updateError)
            return NextResponse.json(
                { error: 'Failed to update order' },
                { status: 500 }
            )
        }

        // Create transaction record
        await supabase.from('transactions').insert({
            user_id: user.id,
            type: 'deposit',
            amount: order.amount_usd,
            status: 'pending',
            payment_id: order_number,
        })

        return NextResponse.json({
            success: true,
            message: 'Payment submitted for verification',
            order_number: order.order_number,
        })
    } catch (error) {
        console.error('Confirm P2P payment error:', error)
        return NextResponse.json(
            { error: 'An unexpected error occurred' },
            { status: 500 }
        )
    }
}