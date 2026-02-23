'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { TrendingUp, Users, BarChart3, PlusCircle } from 'lucide-react'

interface AmmMarket {
    id: string;
    title: string;
    category: string;
    yes_price: number;
    total_volume: number;
    status: string;
    closes_at: string;
}

export default function AmmMarketsPage() {
    const [markets, setMarkets] = useState<AmmMarket[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        const fetchMarkets = async () => {
            try {
                // We'll use a standard supabase query for listing
                const { createClient } = await import('@/lib/supabase/client')
                const supabase = createClient()
                const { data } = await supabase
                    .from('tradeable_markets')
                    .select('id, title, category, yes_price, total_volume, status, closes_at')
                    .order('created_at', { ascending: false })

                setMarkets((data || []).map(m => ({
                    ...m,
                    yes_price: Number(m.yes_price) * 100
                })))
            } catch (err) {
                console.error(err)
            } finally {
                setLoading(false)
            }
        }

        fetchMarkets()
    }, [])

    return (
        <div className="min-h-screen bg-[#0a0a0b] text-white p-6 md:p-10">
            <div className="max-w-7xl mx-auto space-y-10">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="space-y-2">
                        <h1 className="text-4xl md:text-5xl font-black uppercase tracking-tighter">
                            Tradeable <span className="text-purple-500">Markets</span>
                        </h1>
                        <p className="text-white/40 font-medium">Predict the future. Trade shares. Exit anytime.</p>
                    </div>
                    <Link
                        href="/amm-markets/create"
                        className="flex items-center justify-center gap-2 bg-white text-black px-8 py-4 rounded-2xl font-black uppercase tracking-widest hover:bg-purple-500 hover:text-white transition-all shadow-xl shadow-white/5 active:scale-95"
                    >
                        <PlusCircle className="w-5 h-5" />
                        Create Tradeable Market
                    </Link>
                </div>

                {loading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {[1, 2, 3].map(i => (
                            <div key={i} className="h-64 bg-white/5 animate-pulse rounded-[2.5rem]" />
                        ))}
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {markets.map(market => (
                            <Link
                                key={market.id}
                                href={`/amm-markets/${market.id}`}
                                className="group relative bg-slate-900/40 backdrop-blur-3xl border border-white/10 rounded-[2.5rem] p-8 hover:border-purple-500/50 transition-all hover:translate-y-[-4px] flex flex-col gap-6 shadow-2xl"
                            >
                                <div className="flex justify-between items-start">
                                    <span className="px-4 py-1.5 bg-white/5 border border-white/5 rounded-full text-[10px] font-black uppercase tracking-widest text-white/40">
                                        {market.category || 'General'}
                                    </span>
                                    <div className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest ${market.status === 'active' ? 'bg-green-500/10 text-green-400' : 'bg-yellow-500/10 text-yellow-400'
                                        }`}>
                                        {market.status}
                                    </div>
                                </div>

                                <h2 className="text-2xl font-black leading-tight group-hover:text-purple-400 transition-colors">
                                    {market.title}
                                </h2>

                                <div className="mt-auto pt-6 border-t border-white/5 flex items-center justify-between">
                                    <div className="space-y-1">
                                        <span className="text-[10px] font-black uppercase tracking-widest text-white/20">Current Price</span>
                                        <div className="text-xl font-black text-white">₦{market.yes_price.toFixed(1)}</div>
                                    </div>
                                    <div className="text-right space-y-1">
                                        <span className="text-[10px] font-black uppercase tracking-widest text-white/20">Volume</span>
                                        <div className="text-sm font-bold text-white/60">₦{market.total_volume.toLocaleString()}</div>
                                    </div>
                                </div>

                                <div className="absolute inset-0 bg-gradient-to-br from-purple-500/5 to-blue-500/5 opacity-0 group-hover:opacity-100 transition-opacity rounded-[2.5rem]" />
                            </Link>
                        ))}
                    </div>
                )}
            </div>
        </div>
    )
}
