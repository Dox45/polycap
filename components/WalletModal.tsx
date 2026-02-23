'use client'

import { useState, useEffect } from 'react'
import { Wallet, X, Plus, ArrowLeft, ArrowUpRight, ArrowDownLeft, Shield, Clock } from 'lucide-react'
import DepositModal from './DepositModal'
import WithdrawModal from './WithdrawModal'
import { Profile } from '@/types'

interface WalletModalProps {
    profile: Profile | null
    isOpen: boolean
    onClose: () => void
}

export default function WalletModal({ profile, isOpen, onClose }: WalletModalProps) {
    const [activeTab, setActiveTab] = useState<'overview' | 'deposit' | 'withdraw'>('overview')
    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = "hidden";
        } else {
            document.body.style.overflow = "";
        } return () => {
            document.body.style.overflow = "";
        }
    }, [isOpen]);

    if (!isOpen) return null

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <div
                className="absolute inset-0 bg-black/90 backdrop-blur-xl animate-in fade-in duration-500"
                onClick={onClose}
            />

            <div className="relative w-full max-w-lg bg-[#0d0d0f] rounded-[2.5rem] border border-white/10 shadow-[0_0_100px_-20px_rgba(0,0,0,0.8)] overflow-hidden animate-in zoom-in-95 duration-300">
                <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/5 blur-[80px] rounded-full -z-10" />
                <div className="absolute bottom-0 left-0 w-64 h-64 bg-purple-600/5 blur-[80px] rounded-full -z-10" />

                {/* Header */}
                <div className="flex items-center justify-between p-8 border-b border-white/5">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-blue-500/10 border border-blue-500/20 rounded-xl flex items-center justify-center">
                            <Wallet className="w-5 h-5 text-blue-400" />
                        </div>
                        <div>
                            <h2 className="text-xl font-black text-white uppercase tracking-tight">Institutional Vault</h2>
                            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest leading-none mt-1">Registry ID: {profile?.id.slice(0, 8)}</p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 rounded-xl bg-white/5 text-slate-400 hover:text-white hover:bg-white/10 transition-all font-black text-xs uppercase"
                    >
                        ESC
                    </button>
                </div>

                {/* Tabs */}
                <div className="flex border-b border-white/5">
                    {(['overview', 'deposit', 'withdraw'] as const).map((tab) => (
                        <button
                            key={tab}
                            onClick={() => setActiveTab(tab)}
                            className={`flex-1 py-4 text-[10px] font-black uppercase tracking-[0.2em] transition-all relative ${activeTab === tab ? 'text-white' : 'text-slate-500 hover:text-slate-300'
                                }`}
                        >
                            {tab}
                            {activeTab === tab && (
                                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.5)]" />
                            )}
                        </button>
                    ))}
                </div>

                {/* Content */}
                <div className="p-8">
                    {activeTab === 'overview' && (
                        <div className="space-y-8 animate-in slide-in-from-bottom-2 duration-500">
                            <div className="text-center py-10 rounded-[2rem] bg-white/[0.02] border border-white/5 relative overflow-hidden group">
                                <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-transparent to-purple-500/5" />
                                <div className="relative z-10">
                                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em] mb-4 block">Total Valuation (USDT)</span>
                                    <div className="text-6xl font-mono font-black text-white tracking-tighter mb-2">
                                        ${profile?.balance?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                    </div>
                                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-green-500/10 border border-green-500/20 text-green-400 text-[9px] font-black uppercase tracking-widest">
                                        <Shield className="w-3 h-3" />
                                        Asset Protection Active
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <button
                                    onClick={() => setActiveTab('deposit')}
                                    className="flex flex-col items-center gap-3 p-6 rounded-3xl bg-white/[0.03] border border-white/5 hover:border-blue-500/30 hover:bg-white/[0.05] transition-all group"
                                >
                                    <div className="w-12 h-12 bg-blue-600/10 rounded-2xl flex items-center justify-center border border-blue-500/20 text-blue-400 group-hover:scale-110 transition-transform">
                                        <ArrowDownLeft className="w-6 h-6" />
                                    </div>
                                    <span className="text-[10px] font-black text-white uppercase tracking-widest">Inbound</span>
                                </button>
                                <button
                                    onClick={() => setActiveTab('withdraw')}
                                    className="flex flex-col items-center gap-3 p-6 rounded-3xl bg-white/[0.03] border border-white/5 hover:border-purple-500/30 hover:bg-white/[0.05] transition-all group"
                                >
                                    <div className="w-12 h-12 bg-purple-600/10 rounded-2xl flex items-center justify-center border border-purple-500/20 text-purple-400 group-hover:scale-110 transition-transform">
                                        <ArrowUpRight className="w-6 h-6" />
                                    </div>
                                    <span className="text-[10px] font-black text-white uppercase tracking-widest">Outbound</span>
                                </button>
                            </div>
                        </div>
                    )}

                    {activeTab === 'deposit' && (
                        <div className="animate-in slide-in-from-right-4 duration-500">
                            <DepositModal userId={profile?.id || ''} />
                            <div className="mt-8 p-6 rounded-2xl bg-blue-500/5 border border-blue-500/10">
                                <div className="flex items-start gap-4 text-[10px] text-slate-500 font-bold uppercase tracking-wider leading-relaxed">
                                    <Clock className="w-5 h-5 text-blue-500 flex-shrink-0" />
                                    <div>
                                        <span className="text-white font-black block mb-1">Standard Latency</span>
                                        Deposits typically settle within 2-5 minutes on the Polygon Network. Please ensure you send USDT (PoS).
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'withdraw' && (
                        <div className="animate-in slide-in-from-left-4 duration-500">
                            <WithdrawModal userId={profile?.id || ''} balance={profile?.balance || 0} />
                            <div className="mt-8 p-6 rounded-2xl bg-purple-500/5 border border-purple-500/10">
                                <div className="flex items-start gap-4 text-[10px] text-slate-500 font-bold uppercase tracking-wider leading-relaxed">
                                    <Shield className="w-5 h-5 text-purple-500 flex-shrink-0" />
                                    <div>
                                        <span className="text-white font-black block mb-1">Risk Protocol</span>
                                        Withdrawals are subject to internal audit to prevent market manipulation. Standard processing is sub-60 minutes.
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="px-8 py-6 bg-white/[0.02] border-t border-white/5 text-center">
                    <p className="text-[9px] font-black text-slate-600 uppercase tracking-[0.4em]">PolyCap Financial Layer v1.0.4</p>
                </div>
            </div>
        </div>
    )
}
