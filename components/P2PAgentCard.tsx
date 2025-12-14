'use client'

import { P2PAgentStats } from '@/types/p2p'
import { useState } from 'react'
import { Star, Shield, Phone, MessageCircle, BadgeCheck, TrendingUp } from 'lucide-react'
import P2POrderModal from './P2POrderModal'

interface P2PAgentCardProps {
    agent: P2PAgentStats
    userId: string
}

export default function P2PAgentCard({ agent, userId }: P2PAgentCardProps) {
    const [showOrderModal, setShowOrderModal] = useState(false)

    const getVerificationBadge = () => {
        switch (agent.verification_level) {
            case 'premium':
                return (
                    <span className="px-2 py-1 bg-yellow-500/20 text-yellow-400 border border-yellow-500/30 rounded text-xs font-semibold flex items-center gap-1">
                        <BadgeCheck className="w-3 h-3" />
                        Premium
                    </span>
                )
            case 'verified':
                return (
                    <span className="px-2 py-1 bg-blue-500/20 text-blue-400 border border-blue-500/30 rounded text-xs font-semibold flex items-center gap-1">
                        <Shield className="w-3 h-3" />
                        Verified
                    </span>
                )
            default:
                return (
                    <span className="px-2 py-1 bg-slate-700 text-slate-400 rounded text-xs font-semibold">
                        Basic
                    </span>
                )
        }
    }

    return (
        <>
            <div className="bg-slate-900 rounded-2xl p-6 border border-slate-800 hover:border-purple-500/50 transition-all">
                {/* Header */}
                <div className="flex items-start justify-between mb-4">
                    <div>
                        <h3 className="text-lg font-bold text-white mb-1">
                            {agent.agent_name}
                        </h3>
                        <div className="flex items-center gap-2">
                            {getVerificationBadge()}
                            <div className="flex items-center gap-1">
                                <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                                <span className="text-sm font-semibold text-white">
                                    {agent.rating.toFixed(1)}
                                </span>
                                <span className="text-xs text-slate-500">
                                    ({agent.total_reviews})
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-2 gap-3 mb-4">
                    <div className="bg-slate-800/50 rounded-lg p-3">
                        <div className="text-xs text-slate-400 mb-1">Total Trades</div>
                        <div className="text-lg font-bold text-white">
                            {agent.total_trades}
                        </div>
                    </div>
                    <div className="bg-slate-800/50 rounded-lg p-3">
                        <div className="text-xs text-slate-400 mb-1">Success Rate</div>
                        <div className="text-lg font-bold text-green-400">
                            {agent.success_rate.toFixed(0)}%
                        </div>
                    </div>
                </div>

                {/* Rate */}
                <div className="bg-purple-500/10 border border-purple-500/30 rounded-xl p-4 mb-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <div className="text-xs text-purple-300 mb-1">Exchange Rate</div>
                            <div className="text-2xl font-bold text-white">
                                ₦{agent.rate.toFixed(0)}
                            </div>
                        </div>
                        <div className="text-right">
                            <div className="text-xs text-slate-400">per $1 USD</div>
                            <div className="text-sm text-slate-300">
                                Min: ₦{agent.min_amount.toLocaleString()}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Limits */}
                <div className="mb-4 text-sm">
                    <div className="flex items-center justify-between text-slate-400 mb-1">
                        <span>Minimum</span>
                        <span className="text-white font-semibold">
                            ₦{agent.min_amount.toLocaleString()}
                        </span>
                    </div>
                    <div className="flex items-center justify-between text-slate-400">
                        <span>Maximum</span>
                        <span className="text-white font-semibold">
                            ₦{agent.max_amount.toLocaleString()}
                        </span>
                    </div>
                </div>

                {/* Contact */}
                <div className="flex gap-2 mb-4">
                    <a
                        href={`tel:${agent.phone_number}`}
                        className="flex-1 bg-slate-800 hover:bg-slate-700 text-white px-3 py-2 rounded-lg transition text-sm font-medium flex items-center justify-center gap-2"
                    >
                        <Phone className="w-4 h-4" />
                        Call
                    </a>
                    {agent.whatsapp_number && (
                        <a
                            href={`https://wa.me/${agent.whatsapp_number.replace(/\D/g, '')}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex-1 bg-green-600 hover:bg-green-700 text-white px-3 py-2 rounded-lg transition text-sm font-medium flex items-center justify-center gap-2"
                        >
                            <MessageCircle className="w-4 h-4" />
                            WhatsApp
                        </a>
                    )}
                </div>

                {/* Buy Button */}
                <button
                    onClick={() => setShowOrderModal(true)}
                    className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-semibold py-3 rounded-xl transition"
                >
                    Buy Crypto
                </button>

                {/* Bank Info Preview */}
                <div className="mt-4 pt-4 border-t border-slate-800">
                    <div className="text-xs text-slate-500 mb-1">Bank Details</div>
                    <div className="text-sm text-slate-300">
                        {agent.bank_name} • {agent.account_name}
                    </div>
                </div>
            </div>

            {showOrderModal && (
                <P2POrderModal
                    agent={agent}
                    userId={userId}
                    onClose={() => setShowOrderModal(false)}
                />
            )}
        </>
    )
}