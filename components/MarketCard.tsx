'use client'

import { Market } from '@/types'
import Link from 'next/link'
import { formatDistanceToNow } from 'date-fns'
import { TrendingUp, Clock, DollarSign } from 'lucide-react'

interface MarketCardProps {
  market: Market
}

export default function MarketCard({ market }: MarketCardProps) {
  const yesPercentage = Math.round(market.yes_price * 100)
  const noPercentage = Math.round(market.no_price * 100)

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
      <div className="group bg-slate-900 rounded-2xl p-6 border border-slate-800 hover:border-purple-500/50 transition-all duration-300 cursor-pointer hover:shadow-xl hover:shadow-purple-500/10">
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

        {/* Volume */}
        <div className="flex items-center gap-2 mb-4 pb-4 border-b border-slate-800">
          <DollarSign className="w-4 h-4 text-slate-500" />
          <span className="text-xs text-slate-500">Volume</span>
          <span className="text-sm font-semibold text-white ml-auto">
            ${market.total_volume.toLocaleString()}
          </span>
        </div>

        {/* Price Display */}
        <div className="grid grid-cols-2 gap-3">
          {/* Yes */}
          <div className="relative overflow-hidden bg-gradient-to-br from-purple-500/10 to-purple-600/5 border border-purple-500/30 rounded-xl p-4 hover:from-purple-500/20 hover:to-purple-600/10 transition-all">
            <div className="relative z-10">
              <div className="text-xs text-purple-300 mb-1 font-medium">
                Yes
              </div>
              <div className="text-2xl font-bold text-white mb-1">
                {yesPercentage}¢
              </div>
              <div className="flex items-center gap-1 text-xs text-purple-400">
                <TrendingUp className="w-3 h-3" />
                <span>{yesPercentage}%</span>
              </div>
            </div>
            <div className="absolute inset-0 bg-gradient-to-br from-purple-500/5 to-transparent"></div>
          </div>

          {/* No */}
          <div className="relative overflow-hidden bg-gradient-to-br from-red-500/10 to-red-600/5 border border-red-500/30 rounded-xl p-4 hover:from-red-500/20 hover:to-red-600/10 transition-all">
            <div className="relative z-10">
              <div className="text-xs text-red-300 mb-1 font-medium">No</div>
              <div className="text-2xl font-bold text-white mb-1">
                {noPercentage}¢
              </div>
              <div className="flex items-center gap-1 text-xs text-red-400">
                <TrendingUp className="w-3 h-3 rotate-180" />
                <span>{noPercentage}%</span>
              </div>
            </div>
            <div className="absolute inset-0 bg-gradient-to-br from-red-500/5 to-transparent"></div>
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