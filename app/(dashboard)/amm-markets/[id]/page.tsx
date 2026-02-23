'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { ArrowLeft, Share2, Info } from 'lucide-react'
import Link from 'next/link'
import AmmTradingChart from '@/components/amm/AmmTradingChart'
import AmmTradePanel from '@/components/amm/AmmTradePanel'
import AmmMarketStats from '@/components/amm/AmmMarketStats'
import AmmPositions from '@/components/amm/AmmPositions'

export default function AmmMarketDetailPage() {
    const { id } = useParams()
    const router = useRouter()
    const [market, setMarket] = useState<any>(null)
    const [loading, setLoading] = useState(true)
    const [refreshKey, setRefreshKey] = useState(0)

    useEffect(() => {
        const fetchMarket = async () => {
            try {
                const res = await fetch(`/api/amm/${id}`)
                const data = await res.json()
                if (data.error) throw new Error(data.error)
                setMarket(data)
            } catch (err) {
                console.error(err)
            } finally {
                setLoading(false)
            }
        }

        fetchMarket()
    }, [id, refreshKey])

    if (loading) return (
        <div className="min-h-screen bg-[#0a0a0b] flex items-center justify-center">
            <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin" />
        </div>
    )

    if (!market) return (
        <div className="min-h-screen bg-[#0a0a0b] flex items-center justify-center flex-col gap-4">
            <h1 className="text-2xl font-black uppercase text-white/40">Market not found</h1>
            <Link href="/amm-markets" className="text-purple-500 font-bold uppercase tracking-widest text-xs">Back to markets</Link>
        </div>
    )

    return (
        <div className="min-h-screen bg-[#0a0a0b] text-white p-6 md:p-10">
            <div className="max-w-7xl mx-auto flex flex-col gap-10">

                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                    <div className="space-y-4">
                        <button
                            onClick={() => router.push('/amm-markets')}
                            className="group flex items-center gap-2 text-white/40 hover:text-white transition-colors"
                        >
                            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
                            <span className="text-[10px] font-black uppercase tracking-widest">Back to markets</span>
                        </button>
                        <div className="space-y-2">
                            <div className="flex items-center gap-3">
                                <span className="px-3 py-1 bg-purple-500/10 border border-purple-500/20 rounded-full text-[10px] font-black uppercase tracking-widest text-purple-400">
                                    {market.category || 'General'}
                                </span>
                                <span className="text-[10px] font-black uppercase tracking-widest text-white/20">
                                    Closes {new Date(market.closes_at).toLocaleDateString()}
                                </span>
                            </div>
                            <h1 className="text-3xl md:text-5xl font-black uppercase tracking-tighter max-w-3xl leading-none">
                                {market.title}
                            </h1>
                        </div>
                    </div>
                    <div className="flex gap-3">
                        <button className="p-4 bg-white/5 border border-white/10 rounded-2xl hover:bg-white/10 transition-colors">
                            <Share2 className="w-5 h-5 text-white/60" />
                        </button>
                        <div className="bg-slate-900/50 backdrop-blur-xl border border-white/10 p-4 rounded-2xl flex flex-col items-end">
                            <span className="text-[10px] font-black uppercase tracking-widest text-white/20">Status</span>
                            <span className={`text-sm font-black uppercase tracking-widest ${market.status === 'active' ? 'text-green-400' : 'text-yellow-400'
                                }`}>
                                {market.status}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Stats Grid */}
                <AmmMarketStats
                    yesPrice={market.yes_price}
                    noPrice={market.no_price}
                    volume={market.total_volume}
                    yesPool={market.yes_pool_total}
                    noPool={market.no_pool_total}
                />

                {/* Main Content: Chart & Trade Panel */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

                    {/* Left Column: Chart & Positions */}
                    <div className="lg:col-span-8 flex flex-col gap-8">
                        <AmmTradingChart marketId={market.id} />

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            <AmmPositions position={market.user_position} />

                            <div className="bg-slate-900/40 backdrop-blur-3xl border border-white/10 rounded-[2.5rem] p-8 flex flex-col gap-6">
                                <div className="flex items-center gap-2 text-white/60">
                                    <Info className="w-5 h-5" />
                                    <h3 className="font-bold uppercase tracking-widest text-xs">About this market</h3>
                                </div>
                                <p className="text-sm text-white/40 leading-relaxed font-medium">
                                    {market.description || 'No description provided for this market.'}
                                </p>
                                <div className="pt-6 border-t border-white/5 space-y-4">
                                    <div className="space-y-1">
                                        <span className="text-[10px] font-black uppercase tracking-widest text-white/20">Resolution Source</span>
                                        <a
                                            href={market.resolution_source}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="block text-sm font-bold text-purple-400 hover:text-purple-300 truncate transition-colors"
                                        >
                                            {market.resolution_source}
                                        </a>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Right Column: Trade Panel */}
                    <div className="lg:col-span-4 sticky top-10">
                        <AmmTradePanel
                            marketId={market.id}
                            yesPrice={market.yes_price}
                            noPrice={market.no_price}
                            onTradeSuccess={() => setRefreshKey(k => k + 1)}
                        />
                    </div>
                </div>

            </div>
        </div>
    )
}
