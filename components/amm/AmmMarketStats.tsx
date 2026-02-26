'use client'

import { TrendingUp, BarChart3, Zap, Waves } from 'lucide-react'

interface AmmMarketStatsProps {
    yesPrice: number;
    noPrice: number;
    volume: number;
    yesPool: number;
    noPool: number;
}

const NGN_USD_RATE = 1500

export default function AmmMarketStats({ yesPrice, noPrice, volume, yesPool, noPool }: AmmMarketStatsProps) {
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-10">
            <div className="flex items-center justify-between p-6 rounded-3xl bg-white/[0.02] border border-white/5 transition-colors hover:bg-white/[0.04]">
                <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-2xl bg-white/5">
                        <Waves className="w-5 h-5 text-slate-400" />
                    </div>
                    <div className="flex flex-col">
                        <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">AMM Prices</span>
                        <div className="flex gap-6">
                            <div>
                                <div className="text-[9px] font-black text-green-400/60 uppercase tracking-widest">Yes</div>
                                <div className="text-2xl font-mono font-black text-white">₦{yesPrice.toFixed(2)}</div>
                            </div>
                            <div>
                                <div className="text-[9px] font-black text-red-400/60 uppercase tracking-widest">No</div>
                                <div className="text-2xl font-mono font-black text-white">₦{noPrice.toFixed(2)}</div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
                <div className="bg-purple-500/[0.03] border border-purple-500/10 rounded-3xl p-6 hover:bg-purple-500/[0.05] transition-colors group">
                    <div className="flex items-center justify-between mb-3 text-purple-400/60 transition-colors group-hover:text-purple-400">
                        <span className="text-[10px] font-black uppercase tracking-widest">Volume</span>
                        <BarChart3 className="w-4 h-4" />
                    </div>
                    <div className="text-2xl font-mono font-black text-white">
                        ₦{volume.toLocaleString()}
                    </div>
                    <div className="text-[9px] font-bold text-blue-500/40 uppercase tracking-tighter mt-1">
                        ≈ ${(volume / NGN_USD_RATE).toFixed(2)} USD
                    </div>
                </div>

                <div className="bg-indigo-500/[0.03] border border-indigo-500/10 rounded-3xl p-6 hover:bg-indigo-500/[0.05] transition-colors group">
                    <div className="flex items-center justify-between mb-3 text-indigo-400/60 transition-colors group-hover:text-indigo-400">
                        <span className="text-[10px] font-black uppercase tracking-widest">Liquidity</span>
                        <Zap className="w-4 h-4" />
                    </div>
                    <div className="text-2xl font-mono font-black text-white">
                        ₦{(yesPool + noPool).toLocaleString()}
                    </div>
                    <div className="text-[9px] font-bold text-blue-500/40 uppercase tracking-tighter mt-1">
                        ≈ ${((yesPool + noPool) / NGN_USD_RATE).toFixed(2)} USD
                    </div>
                </div>
            </div>
        </div>
    )
}
