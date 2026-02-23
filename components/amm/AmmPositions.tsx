'use client'

import { TrendingUp, TrendingDown, DollarSign } from 'lucide-react'

interface AmmPosition {
    yes_shares: number;
    no_shares: number;
    avg_cost_yes: number;
    avg_cost_no: number;
    unrealized_pnl: number;
    unrealized_pnl_pct: number;
}

interface AmmPositionsProps {
    position: AmmPosition | null;
}

export default function AmmPositions({ position }: AmmPositionsProps) {
    if (!position || (position.yes_shares === 0 && position.no_shares === 0)) {
        return (
            <div className="bg-slate-900/50 backdrop-blur-xl border border-white/10 rounded-3xl p-8 flex flex-col items-center justify-center text-center gap-4">
                <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center">
                    <TrendingUp className="w-8 h-8 text-white/20" />
                </div>
                <div className="space-y-1">
                    <h3 className="text-lg font-bold text-white/40">No Position</h3>
                    <p className="text-xs text-white/20 max-w-[200px]">You haven't traded in this market yet.</p>
                </div>
            </div>
        )
    }

    const isProfit = position.unrealized_pnl >= 0

    return (
        <div className="bg-slate-900/50 backdrop-blur-xl border border-white/10 rounded-3xl overflow-hidden flex flex-col">
            <div className="p-6 border-b border-white/5 flex justify-between items-center">
                <h3 className="font-black uppercase tracking-widest text-xs text-white/60">Your Position</h3>
                <div className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest flex items-center gap-1 ${isProfit ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'
                    }`}>
                    {isProfit ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                    {isProfit ? '+' : ''}{position.unrealized_pnl.toFixed(0)} ₦ ({position.unrealized_pnl_pct.toFixed(2)}%)
                </div>
            </div>

            <div className="p-6 grid grid-cols-2 gap-8">
                <div className="space-y-4">
                    <div className="space-y-1">
                        <span className="text-[10px] font-black uppercase tracking-widest text-white/30">YES Shares</span>
                        <div className="text-2xl font-black text-white">{position.yes_shares.toFixed(2)}</div>
                    </div>
                    <div className="space-y-1">
                        <span className="text-[10px] font-black uppercase tracking-widest text-white/30">Avg Cost</span>
                        <div className="text-sm font-bold text-white/60">₦{position.avg_cost_yes.toFixed(1)}</div>
                    </div>
                </div>

                <div className="space-y-4 text-right">
                    <div className="space-y-1">
                        <span className="text-[10px] font-black uppercase tracking-widest text-white/30">NO Shares</span>
                        <div className="text-2xl font-black text-white">{position.no_shares.toFixed(2)}</div>
                    </div>
                    <div className="space-y-1">
                        <span className="text-[10px] font-black uppercase tracking-widest text-white/30">Avg Cost</span>
                        <div className="text-sm font-bold text-white/60">₦{position.avg_cost_no.toFixed(1)}</div>
                    </div>
                </div>
            </div>

            <div className="bg-white/5 p-6 flex justify-between items-center">
                <span className="text-[10px] font-black uppercase tracking-widest text-white/40">Total Value</span>
                <div className="text-xl font-black text-white flex items-center gap-1">
                    <span className="text-green-400">₦</span>
                    {((position.yes_shares * position.avg_cost_yes + position.no_shares * position.avg_cost_no) + position.unrealized_pnl).toFixed(0)}
                </div>
            </div>
        </div>
    )
}
