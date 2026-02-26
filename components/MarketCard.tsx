'use client'

import { Market, AmmMarket } from '@/types'
import Link from 'next/link'
import { formatDistanceToNow } from 'date-fns'
import { Clock, DollarSign, TrendingUp, BarChart3, Waves } from 'lucide-react'
import ShareButton from './ShareButton'

const NGN_USD_RATE = 1500

interface MarketCardProps {
  market: Market | AmmMarket
  isAmm?: boolean
}

export default function MarketCard({ market, isAmm = false }: MarketCardProps) {
  const ammMarket = market as AmmMarket
  const normalMarket = market as Market


  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'School':
        return 'from-blue-500 to-cyan-500'
      case 'Politics':
        return 'from-red-500 to-orange-500'
      case 'Business':
        return 'from-green-500 to-emerald-500'
      case 'Entertainment':
        return 'from-purple-500 to-pink-500'
      case 'Sports':
        return 'from-yellow-500 to-amber-500'
      default:
        return 'from-slate-500 to-slate-400'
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
      case 'Entertainment':
        return 'bg-purple-500/20 text-purple-400 border-purple-500/30'
      case 'Sports':
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30'
      default:
        return 'bg-slate-500/20 text-slate-400 border-slate-500/30'
    }
  }




  return (
    <Link href={isAmm ? `/amm-markets/${market.id}` : `/market/${market.id}`} className="block group">
      <div className="relative h-full bg-[#0d0d0f] rounded-[2rem] p-7 border border-white/[0.05] group-hover:border-white/10 transition-all duration-500 cursor-pointer overflow-hidden">
        {/* Glow Background (on hover) */}
        <div
          className={`absolute -inset-10 opacity-0 group-hover:opacity-20 transition-opacity duration-700 blur-[80px] -z-10 bg-gradient-to-br ${getCategoryColor(market.category)}`}
        />

        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex gap-2 items-center">
            <span
              className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border ${getCategoryBadgeColor(
                market.category
              )}`}
            >
              {market.category}
            </span>
            <ShareButton marketId={market.id} title={market.title} variant="icon" marketType={isAmm ? 'amm' : 'pari-mutuel'} />
          </div>
          <div className="flex items-center gap-1.5 text-slate-500 text-[10px] font-bold uppercase tracking-wider">
            <div className={`w-1.5 h-1.5 rounded-full animate-pulse ${isAmm
              ? (ammMarket.status === 'active' ? 'bg-green-500' : 'bg-orange-500')
              : (new Date() < new Date(normalMarket.open_time) ? 'bg-orange-500' :
                new Date() < new Date(normalMarket.close_time) ? 'bg-green-500' : 'bg-red-500')
              }`} />
            <span>
              {isAmm
                ? (ammMarket.status === 'active' ? 'Trending' : 'Pending Verification')
                : (new Date() < new Date(normalMarket.open_time) ? 'Opening In ' :
                  new Date() < new Date(normalMarket.close_time) ? 'Ending In ' : 'Post-Lock ')}
              {!isAmm && (
                formatDistanceToNow(
                  new Date() < new Date(normalMarket.open_time) ? new Date(normalMarket.open_time) :
                    new Date() < new Date(normalMarket.close_time) ? new Date(normalMarket.close_time) : new Date(normalMarket.resolution_time),
                  { addSuffix: true }
                )
              )}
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

        {/* Stats Grid */}
        {isAmm ? (
          <div className="space-y-4">
            {/* AMM Price Stats */}
            <div className="flex items-center justify-between p-4 rounded-2xl bg-white/[0.02] border border-white/[0.05]">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-white/5">
                  <Waves className="w-3.5 h-3.5 text-slate-400" />
                </div>
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">AMM Market</span>
              </div>
              <div className="flex gap-4">
                <div className="text-right">
                  <div className="text-[9px] font-black text-green-400/60 uppercase tracking-widest">Yes</div>
                  <div className="text-lg font-mono font-black text-white">₦{(ammMarket.yes_price * 100).toFixed(1)}</div>
                </div>
                <div className="text-right">
                  <div className="text-[9px] font-black text-red-400/60 uppercase tracking-widest">No</div>
                  <div className="text-lg font-mono font-black text-white">₦{(ammMarket.no_price * 100).toFixed(1)}</div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="bg-purple-500/[0.03] border border-purple-500/10 rounded-2xl p-4 group-hover:bg-purple-500/[0.05] transition-colors">
                <div className="text-[9px] text-purple-400/60 mb-1 font-black uppercase tracking-widest text-left">Volume</div>
                <div className="text-lg font-mono font-black text-white text-left">
                  ₦{ammMarket.total_volume.toLocaleString()}
                </div>
                <div className="text-[8px] font-bold text-blue-500/40 uppercase tracking-tighter text-left mt-0.5">
                  ≈ ${(ammMarket.total_volume / NGN_USD_RATE).toFixed(2)} USD
                </div>
              </div>
              <div className="bg-indigo-500/[0.03] border border-indigo-500/10 rounded-2xl p-4 group-hover:bg-indigo-500/[0.05] transition-colors">
                <div className="text-[9px] text-indigo-400/60 mb-1 font-black uppercase tracking-widest">Liquidity</div>
                <div className="text-lg font-mono font-black text-white text-right">
                  ₦{(ammMarket.yes_pool_total + ammMarket.no_pool_total).toLocaleString()}
                </div>
                <div className="text-[8px] font-bold text-blue-500/40 uppercase tracking-tighter text-right mt-0.5">
                  ≈ ${((ammMarket.yes_pool_total + ammMarket.no_pool_total) / NGN_USD_RATE).toFixed(2)} USD
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Fixed Stake */}
            <div className="flex items-center justify-between p-4 rounded-2xl bg-white/[0.02] border border-white/[0.05]">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-white/5">
                  <DollarSign className="w-3.5 h-3.5 text-slate-400" />
                </div>
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Base Unit</span>
              </div>
              <div className="text-right">
                <div className="text-xl font-mono font-black text-white">
                  ₦{normalMarket.base_unit.toLocaleString()}
                </div>
                <div className="text-[9px] font-bold text-blue-500/60 uppercase tracking-widest text-right mt-0.5">
                  ≈ ${(normalMarket.base_unit / NGN_USD_RATE).toFixed(2)} USD
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="bg-purple-500/[0.03] border border-purple-500/10 rounded-2xl p-4 group-hover:bg-purple-500/[0.05] transition-colors">
                <div className="text-[9px] text-purple-400/60 mb-1 font-black uppercase tracking-widest text-left">Liquidity</div>
                <div className="text-lg font-mono font-black text-white text-left">
                  ₦{(normalMarket.total_yes_stake + normalMarket.total_no_stake).toLocaleString()}
                </div>
                <div className="text-[8px] font-bold text-blue-500/40 uppercase tracking-tighter text-left mt-0.5">
                  ≈ ${((normalMarket.total_yes_stake + normalMarket.total_no_stake) / NGN_USD_RATE).toFixed(2)} USD
                </div>
              </div>
              <div className="bg-indigo-500/[0.03] border border-indigo-500/10 rounded-2xl p-4 group-hover:bg-indigo-500/[0.05] transition-colors">
                <div className="text-[9px] text-indigo-400/60 mb-1 font-black uppercase tracking-widest">Pool Weight</div>
                <div className="text-xl font-mono font-black text-white text-right">
                  {((normalMarket.total_yes_stake + normalMarket.total_no_stake) / normalMarket.base_unit)} <span className="text-[10px] text-slate-600">U</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Bottom Bar Styling */}
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-purple-500/0 to-transparent group-hover:via-purple-500/20 transition-all duration-700" />
      </div>
    </Link>
  )
}

