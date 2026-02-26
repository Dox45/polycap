"use client"
import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { ArrowLeft, Share2, Info, Calendar, Users, TrendingUp } from 'lucide-react'
import Link from 'next/link'
import AmmTradingChart from '@/components/amm/AmmTradingChart'
import AmmTradePanel from '@/components/amm/AmmTradePanel'
import AmmMarketStats from '@/components/amm/AmmMarketStats'
import AmmPositions from '@/components/amm/AmmPositions'
import ShareButton from '@/components/ShareButton'
import { format } from 'date-fns'

function getCategoryColor(category: string) {
    switch (category) {
        case 'School': return 'bg-blue-500/20 text-blue-400 border-blue-500/30'
        case 'Politics': return 'bg-red-500/20 text-red-400 border-red-500/30'
        case 'Business': return 'bg-green-500/20 text-green-400 border-green-500/30'
        case 'Entertainment': return 'bg-purple-500/20 text-purple-400 border-purple-500/30'
        case 'Sports': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30'
        default: return 'bg-slate-500/20 text-slate-400 border-slate-500/30'
    }
}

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
            <Link href="/markets" className="text-purple-500 font-bold uppercase tracking-widest text-xs">Back to markets</Link>
        </div>
    )

    return (
        <div className="min-h-screen bg-[#0a0a0b] text-white selection:bg-purple-500/30 overflow-hidden relative">
            {/* Background Glows */}
            <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-purple-600/10 blur-[120px] rounded-full -z-10 animate-pulse" />
            <div className="absolute bottom-0 right-1/4 w-[400px] h-[400px] bg-blue-600/5 blur-[100px] rounded-full -z-10" />

            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 relative">
                <Link
                    href="/markets"
                    className="group inline-flex items-center gap-2 text-slate-500 hover:text-white transition-all mb-10 text-sm font-black uppercase tracking-widest"
                >
                    <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
                    <span>Exit Terminal</span>
                </Link>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    <div className="lg:col-span-2 space-y-8">
                        {/* Market Header */}
                        <div className="bg-white/[0.02] backdrop-blur-2xl rounded-[2.5rem] p-5 sm:p-8 md:p-10 border border-white/5 shadow-2xl relative overflow-hidden">
                            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 mb-8">
                                <div className="flex gap-3">
                                    <span
                                        className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border ${getCategoryColor(
                                            market.category
                                        )} shadow-sm`}
                                    >
                                        {market.category || 'General'}
                                    </span>
                                    <span className="px-4 py-1.5 rounded-full bg-white/5 text-slate-400 border border-white/10 text-[10px] font-black uppercase tracking-widest">
                                        AMM MARKET
                                    </span>
                                </div>

                                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                                    <ShareButton marketId={market.id} title={market.title} marketType="amm" />
                                    <div className="grid grid-cols-1 gap-2 text-right">
                                        <div className="flex items-center justify-end gap-2 text-slate-500 text-[10px] font-bold uppercase tracking-widest leading-none">
                                            <Calendar className="w-3 h-3 text-red-500/50" />
                                            <span>Closes: {format(new Date(market.closes_at), 'MMM dd, HH:mm')}</span>
                                        </div>
                                        <div className="flex items-center justify-end gap-2 text-blue-400 text-[10px] font-black uppercase tracking-widest leading-none">
                                            <div className={`w-1.5 h-1.5 rounded-full animate-pulse ${market.status === 'active' ? 'bg-green-500' : 'bg-orange-500'}`} />
                                            <span>Status: {market.status.toUpperCase()}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-white mb-6 leading-tight tracking-tighter bg-gradient-to-b from-white to-slate-400 bg-clip-text text-transparent break-words max-w-full">
                                {market.title}
                            </h1>

                            {market.description && (
                                <p className="text-slate-400 text-base md:text-lg leading-relaxed font-medium max-w-3xl break-words mb-10">
                                    {market.description}
                                </p>
                            )}

                            {/* Stats */}
                            <AmmMarketStats
                                yesPrice={market.yes_price}
                                noPrice={market.no_price}
                                volume={market.total_volume}
                                yesPool={market.yes_pool_total}
                                noPool={market.no_pool_total}
                            />
                        </div>

                        {/* Chart */}
                        <div className="bg-white/[0.02] backdrop-blur-2xl rounded-[2.5rem] p-5 sm:p-8 border border-white/5 shadow-2xl relative overflow-hidden">
                            <div className="flex items-center justify-between mb-8">
                                <h2 className="text-xl font-black text-white uppercase tracking-widest">
                                    Live Analytics
                                </h2>
                                <div className="flex items-center gap-2">
                                    <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Real-time Feed</span>
                                </div>
                            </div>
                            <div className="h-[500px]">
                                <AmmTradingChart marketId={market.id} />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            <AmmPositions position={market.user_position} />

                            <div className="bg-white/[0.02] backdrop-blur-2xl rounded-[2.5rem] p-8 border border-white/5 shadow-2xl flex flex-col gap-6">
                                <div className="flex items-center gap-2 text-white/60">
                                    <Info className="w-5 h-5 text-purple-500" />
                                    <h3 className="font-black uppercase tracking-widest text-xs">About this market</h3>
                                </div>
                                <p className="text-sm text-slate-400 leading-relaxed font-medium">
                                    This market uses an Automated Market Maker (AMM) protocol. You can buy or sell shares at any time based on the current liquidity pool.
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

                    {/* Trade Panel */}
                    <div className="lg:col-span-1">
                        <div className="sticky top-28 transition-all duration-500">
                            <AmmTradePanel
                                marketId={market.id}
                                yesPrice={market.yes_price}
                                noPrice={market.no_price}
                                userBalance={market.user_balance}
                                onTradeSuccess={() => setRefreshKey(k => k + 1)}
                            />
                        </div>
                    </div>
                </div>
            </main>
        </div>
    )
}
