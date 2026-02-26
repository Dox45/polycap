import { createServerSupabaseClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function POST(req: Request) {
    try {
        const supabase = await createServerSupabaseClient()
        const { data: { user }, error: authError } = await supabase.auth.getUser()

        if (authError || !user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const {
            title,
            description,
            category,
            resolution_source,
            closes_at,
            minimum_pool,
            initial_stake_amount,
            initial_stake_side
        } = await req.json()

        // 1. Validations
        if (!title || !resolution_source || !closes_at || !minimum_pool) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
        }

        if (new Date(closes_at) <= new Date()) {
            return NextResponse.json({ error: 'Closing date must be in the future' }, { status: 400 })
        }

        if (initial_stake_amount < minimum_pool * 0.05) {
            return NextResponse.json({ error: 'Initial stake must be at least 5% of minimum pool' }, { status: 400 })
        }

        // Check user balance first
        const { data: profile } = await supabase
            .from('profiles')
            .select('balance')
            .eq('id', user.id)
            .single()

        if (!profile || (profile.balance || 0) < initial_stake_amount) {
            return NextResponse.json({ error: 'Insufficient balance for initial stake' }, { status: 400 })
        }

        // 2. Initial AMM State
        const initialReserve = 100000
        const k = initialReserve * initialReserve

        // 3. Create Market in Transaction (Sequential for now, as Supabase RPC handles the trade)
        const { data: market, error: marketError } = await supabase
            .from('tradeable_markets')
            .insert({
                creator_id: user.id,
                title,
                description,
                category,
                resolution_source,
                closes_at,
                minimum_pool,
                yes_reserve: initialReserve,
                no_reserve: initialReserve,
                k_constant: k,
                status: 'pending'
            })
            .select()
            .single()

        if (marketError) throw marketError

        // 5. Execute initial stake via RPC

        const { data: tradeResult, error: tradeError } = await supabase.rpc('execute_amm_trade', {
            p_market_id: market.id,
            p_user_id: user.id,
            p_side: initial_stake_side,
            p_direction: 'buy',
            p_amount_naira: initial_stake_amount,
            p_shares_amount: 0
        })

        if (tradeError) {
            // Rollback market if trade fails (Manual cleanup since no cross-RPC transaction in simple client)
            await supabase.from('tradeable_markets').delete().eq('id', market.id)
            throw tradeError
        }

        return NextResponse.json({ market, tradeResult })
    } catch (error: any) {
        console.error('Market creation error:', error)
        return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 })
    }
}
