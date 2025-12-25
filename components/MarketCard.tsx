'use client'

import { Market } from '@/types'
import Link from 'next/link'
import { formatDistanceToNow } from 'date-fns'
import { Clock, DollarSign } from 'lucide-react'

interface MarketCardProps {
  market: Market
}

export default function MarketCard({ market }: MarketCardProps) {
  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'School':
        return 'from-blue-500 to-cyan-500'
      case 'Politics':
        return 'from-red-500 to-orange-500'
      case 'Business':
        return 'from-green-500 to-emerald-500'
      default:
        return 'from-purple-500 to-pink-500'
    }
  }

  const getCategoryBadgeColor = (category: string) => {
    switch (category) {
      case 'School':
        return 'bg-blue-500/20 text-blue-400 border-blue-500/30'
      case 'Politics':
        return 'bg-red-500/20 text-red-400 border-red-500/30'
      case 'Business':
        return 'bg-green-500/20 text-green-400 border-green-500/30'
      default:
        return 'bg-purple-500/20 text-purple-400 border-purple-500/30'
    }
  }



  return (
    <Link href={`/market/${market.id}`} className="block group">
      <div className="relative h-full bg-[#0d0d0f] rounded-[2rem] p-7 border border-white/[0.05] group-hover:border-white/10 transition-all duration-500 cursor-pointer overflow-hidden">
        {/* Glow Background (on hover) */}
        <div
          className={`absolute -inset-10 opacity-0 group-hover:opacity-20 transition-opacity duration-700 blur-[80px] -z-10 bg-gradient-to-br ${getCategoryColor(market.category)}`}
        />

        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex gap-2">
            <span
              className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border ${getCategoryBadgeColor(
                market.category
              )}`}
            >
              {market.category}
            </span>
            <span
              className="px-3 py-1 rounded-full bg-white/5 text-slate-400 border border-white/10 text-[10px] font-black uppercase tracking-widest"
            >
              {market.school}
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-slate-500 text-[10px] font-bold uppercase tracking-wider">
            <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
            <span>
              {formatDistanceToNow(new Date(market.end_date), {
                addSuffix: true,
              })}
            </span>
          </div>
        </div>

        {/* Title */}
        <h3 className="text-white font-black text-xl mb-4 leading-snug group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-white group-hover:to-slate-400 transition-all duration-500">
          {market.title}
        </h3>

        {/* Description */}
        {market.description && (
          <p className="text-slate-500 text-sm mb-6 line-clamp-2 leading-relaxed font-medium">
            {market.description}
          </p>
        )}

        {/* Fixed Stake */}
        <div className="flex items-center justify-between mb-6 p-4 rounded-2xl bg-white/[0.02] border border-white/[0.05]">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-white/5">
              <DollarSign className="w-3.5 h-3.5 text-slate-400" />
            </div>
            <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Stake</span>
          </div>
          <span className="text-xl font-mono font-black text-white">
            ${market.price.toFixed(2)}
          </span>
        </div>

        {/* Participants */}
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-purple-500/[0.03] border border-purple-500/10 rounded-2xl p-4 group-hover:bg-purple-500/[0.05] transition-colors">
            <div className="text-[9px] text-purple-400/60 mb-1 font-black uppercase tracking-widest">Min Entry</div>
            <div className="text-xl font-mono font-black text-white">
              {market.min_participants || 0}
            </div>
          </div>
          <div className="bg-indigo-500/[0.03] border border-indigo-500/10 rounded-2xl p-4 group-hover:bg-indigo-500/[0.05] transition-colors">
            <div className="text-[9px] text-indigo-400/60 mb-1 font-black uppercase tracking-widest">Pool Cap</div>
            <div className="text-xl font-mono font-black text-white">
              {market.max_participants || 0}
            </div>
          </div>
        </div>

        {/* Bottom Bar Styling */}
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-purple-500/0 to-transparent group-hover:via-purple-500/20 transition-all duration-700" />
      </div>
    </Link>
  )
}
