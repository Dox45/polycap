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

        const { agent_id, amount_ngn, notes } = await request.json()

        if (!agent_id || !amount_ngn) {
            return NextResponse.json(
                { error: 'Missing required fields' },
                { status: 400 }
            )
        }

        // Get agent details
        const { data: agent, error: agentError } = await supabase
            .from('p2p_agents')
            .select('*')
            .eq('id', agent_id)
            .eq('is_active', true)
            .single()

        if (agentError || !agent) {
            return NextResponse.json({ error: 'Agent not found' }, { status: 404 })
        }

        // Validate amount
        if (amount_ngn < agent.min_amount || amount_ngn > agent.max_amount) {
            return NextResponse.json(
                { error: `Amount must be between ₦${agent.min_amount} and ₦${agent.max_amount}` },
                { status: 400 }
            )
        }

        // Calculate USD amount
        const amount_usd = amount_ngn / agent.rate

        // Create order
        const { data: order, error: orderError } = await supabase
            .from('p2p_orders')
            .insert({
                buyer_id: user.id,
                agent_id,
                amount_ngn,
                amount_usd,
                rate: agent.rate,
                status: 'pending',
                notes,
            })
            .select()
            .single()

        if (orderError) {
            console.error('Error creating order:', orderError)
            return NextResponse.json(
                { error: 'Failed to create order' },
                { status: 500 }
            )
        }

        return NextResponse.json({
            success: true,
            order_number: order.order_number,
            order_id: order.id,
            amount_usd: order.amount_usd,
        })
    } catch (error) {
        console.error('Create P2P order error:', error)
        return NextResponse.json(
            { error: 'An unexpected error occurred' },
            { status: 500 }
        )
    }
}