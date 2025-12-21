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
    <Link href={`/market/${market.id}`}>
      <div className="group relative bg-slate-900 rounded-2xl p-6 border border-slate-800 hover:border-purple-500/50 transition-all duration-300 cursor-pointer hover:shadow-xl hover:shadow-purple-500/10">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <span
            className={`px-3 py-1 rounded-lg text-xs font-semibold border ${getCategoryBadgeColor(
              market.category
            )}`}
          >
            {market.category}
          </span>
          <div className="flex items-center gap-1 text-slate-400 text-xs">
            <Clock className="w-3 h-3" />
            <span>
              {formatDistanceToNow(new Date(market.end_date), {
                addSuffix: true,
              })}
            </span>
          </div>
        </div>

        {/* Title */}
        <h3 className="text-white font-semibold text-lg mb-3 line-clamp-2 group-hover:text-purple-400 transition-colors">
          {market.title}
        </h3>

        {/* Description */}
        {market.description && (
          <p className="text-slate-400 text-sm mb-4 line-clamp-2">
            {market.description}
          </p>
        )}

        {/* Fixed Stake */}
        <div className="flex items-center gap-2 mb-4 pb-4 border-b border-slate-800">
          <DollarSign className="w-4 h-4 text-slate-500" />
          <span className="text-xs text-slate-500">Stake per participant</span>
          <span className="text-sm font-semibold text-white ml-auto">
            ${market.price.toFixed(2)}
          </span>
        </div>

        {/* Participants */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-purple-800/10 border border-purple-500/30 rounded-xl p-4">
            <div className="text-xs text-purple-300 mb-1 font-medium">Min</div>
            <div className="text-2xl font-bold text-white">
              {market.min_participants || 0} Traders
            </div>
          </div>
          <div className="bg-red-800/10 border border-red-500/30 rounded-xl p-4">
            <div className="text-xs text-red-300 mb-1 font-medium">Max</div>
            <div className="text-2xl font-bold text-white">
              {market.max_participants || 0} Traders
            </div>
          </div>
        </div>

        {/* Hover Effect Gradient */}
        <div
          className={`absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-2xl bg-gradient-to-br ${getCategoryColor(
            market.category
          )} blur-xl -z-10`}
          style={{ filter: 'blur(40px)' }}
        ></div>
      </div>
    </Link>
  )
}
