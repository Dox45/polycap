'use client'

import { TrendingUp, TrendingDown, DollarSign, Wallet } from 'lucide-react'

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
            <div className="bg-white/[0.02] backdrop-blur-2xl rounded-[2.5rem] p-8 border border-white/5 shadow-2xl flex flex-col items-center justify-center text-center gap-6">
                <div className="w-16 h-16 bg-white/5 rounded-2xl flex items-center justify-center">
                    <TrendingUp className="w-8 h-8 text-white/10" />
                </div>
                <div className="space-y-2">
                    <h3 className="text-xl font-black text-white/40 uppercase tracking-widest">No Active Yield</h3>
                    <p className="text-xs text-slate-500 max-w-[200px] font-medium leading-relaxed">
                        Your portfolio is currently empty for this market protocol.
                    </p>
                </div>
            </div>
        )
    }

    const isProfit = position.unrealized_pnl >= 0

    return (
        <div className="bg-white/[0.02] backdrop-blur-2xl rounded-[2.5rem] p-8 border border-white/5 shadow-2xl flex flex-col h-full">
            <div className="flex justify-between items-center mb-10">
                <h3 className="font-black uppercase tracking-widest text-xs text-white">Your Portofolio</h3>
                <div className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest flex items-center gap-2 ${isProfit ? 'bg-green-500/10 text-green-400 border border-green-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'
                    }`}>
                    {isProfit ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                    {isProfit ? 'P&L: +' : 'P&L: '}₦{position.unrealized_pnl.toFixed(0)} ({position.unrealized_pnl_pct.toFixed(1)}%)
                </div>
            </div>

            <div className="grid grid-cols-2 gap-8 mb-auto">
                <div className="space-y-4">
                    <div className="space-y-1">
                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">YES Units</span>
                        <div className="text-3xl font-mono font-black text-white">{position.yes_shares.toFixed(2)}</div>
                    </div>
                    <div className="space-y-1">
                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Avg Basis</span>
                        <div className="text-sm font-bold text-slate-400">₦{position.avg_cost_yes.toFixed(2)}</div>
                    </div>
                </div>

                <div className="space-y-4 text-right">
                    <div className="space-y-1">
                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">NO Units</span>
                        <div className="text-3xl font-mono font-black text-white">{position.no_shares.toFixed(2)}</div>
                    </div>
                    <div className="space-y-1">
                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Avg Basis</span>
                        <div className="text-sm font-bold text-slate-400">₦{position.avg_cost_no.toFixed(2)}</div>
                    </div>
                </div>
            </div>

            <div className="mt-10 p-6 rounded-3xl bg-white/[0.03] border border-white/5 flex justify-between items-center">
                <div className="flex items-center gap-3">
                    <div className="p-2 rounded-xl bg-white/5">
                        <Wallet className="w-4 h-4 text-purple-500" />
                    </div>
                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Market Value</span>
                </div>
                <div className="text-2xl font-mono font-black text-white flex items-baseline gap-1">
                    <span className="text-green-400 text-sm">₦</span>
                    {((position.yes_shares * position.avg_cost_yes + position.no_shares * position.avg_cost_no) + position.unrealized_pnl).toFixed(0)}
                </div>
            </div>
        </div>
    )
}
