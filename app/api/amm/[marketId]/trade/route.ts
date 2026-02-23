import { createServerSupabaseClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function POST(
    req: Request,
    { params }: { params: Promise<{ marketId: string }> }
) {
    try {
        const { marketId } = await params
        const supabase = await createServerSupabaseClient()
        const { data: { user }, error: authError } = await supabase.auth.getUser()

        if (authError || !user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { side, direction, amount_naira, shares } = await req.json()

        if (!side || !direction) {
            return NextResponse.json({ error: 'Side and direction are required' }, { status: 400 })
        }

        if (direction === 'buy' && !amount_naira) {
            return NextResponse.json({ error: 'Amount in Naira is required for buys' }, { status: 400 })
        }

        if (direction === 'sell' && !shares) {
            return NextResponse.json({ error: 'Shares amount is required for sells' }, { status: 400 })
        }

        // Execute Trade via RPC
        const { data, error } = await supabase.rpc('execute_amm_trade', {
            p_market_id: marketId,
            p_user_id: user.id,
            p_side: side,
            p_direction: direction,
            p_amount_naira: amount_naira || 0,
            p_shares_amount: shares || 0
        })

        if (error) {
            return NextResponse.json({ error: error.message }, { status: 400 })
        }

        if (data && !data.success) {
            return NextResponse.json({ error: data.error }, { status: 400 })
        }

        return NextResponse.json(data)
    } catch (error: any) {
        console.error('Trade error:', error)
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}
