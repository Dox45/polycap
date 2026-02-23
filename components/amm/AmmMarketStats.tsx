'use client'

import { TrendingUp, BarChart3, Users, Zap } from 'lucide-react'

interface AmmMarketStatsProps {
    yesPrice: number;
    noPrice: number;
    volume: number;
    yesPool: number;
    noPool: number;
}

export default function AmmMarketStats({ yesPrice, noPrice, volume, yesPool, noPool }: AmmMarketStatsProps) {
    const stats = [
        { label: 'YES Price', value: `₦${yesPrice.toFixed(1)}`, icon: TrendingUp, color: 'text-green-400' },
        { label: 'NO Price', value: `₦${noPrice.toFixed(1)}`, icon: TrendingUp, color: 'text-red-400' },
        { label: '24h Volume', value: `₦${volume.toLocaleString()}`, icon: BarChart3, color: 'text-purple-400' },
        { label: 'Total Liquidity', value: `₦${(yesPool + noPool).toLocaleString()}`, icon: Zap, color: 'text-blue-400' },
    ]

    return (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 w-full">
            {stats.map((stat, i) => (
                <div key={i} className="bg-slate-900/50 backdrop-blur-xl border border-white/10 p-5 rounded-3xl flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                        <span className="text-[10px] font-black uppercase tracking-widest text-white/30">{stat.label}</span>
                        <stat.icon className={`w-4 h-4 ${stat.color}`} />
                    </div>
                    <span className={`text-xl font-black ${stat.color}`}>
                        {stat.value}
                    </span>
                </div>
            ))}
        </div>
    )
}
