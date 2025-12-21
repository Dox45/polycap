import { createServerSupabaseClient } from '@/lib/supabase/server'
import { Profile } from '@/types'
import { P2PAgentStats } from '@/types/p2p'
import Navbar from '@/components/Navbar'
import P2PAgentCard from '@/components/P2PAgentCard'
import P2POrderModal from '@/components/P2POrderModal'
import { redirect } from 'next/navigation'
import { Users, Shield, Zap, BadgeCheck } from 'lucide-react'

export const dynamic = 'force-dynamic'

export default async function P2PPage() {
    const supabase = await createServerSupabaseClient()

    const {
        data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
        redirect('/login')
    }

    const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single()

    // Fetch active P2P agents
    const { data: agents } = await supabase
        .from('p2p_agent_stats')
        .select('*')
        .eq('is_active', true)
        .order('rating', { ascending: false })

    return (
        <div className="min-h-screen bg-black">
            <Navbar profile={profile} />

            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* Header */}
                <div className="mb-8">
                    <h1 className="text-4xl font-bold text-white mb-2">P2P Exchange</h1>
                    <p className="text-slate-400 text-lg">
                        Buy crypto with Naira from trusted agents
                    </p>
                </div>

                {/* Info Banner */}
                <div className="bg-gradient-to-br from-purple-500/10 to-pink-500/10 border border-purple-500/30 rounded-2xl p-6 mb-8">
                    <h2 className="text-xl font-bold text-white mb-4">
                        How P2P Exchange Works
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="flex gap-3">
                            <div className="flex-shrink-0">
                                <div className="w-10 h-10 bg-purple-500/20 rounded-xl flex items-center justify-center">
                                    <span className="text-purple-400 font-bold">1</span>
                                </div>
                            </div>
                            <div>
                                <h3 className="font-semibold text-white mb-1">
                                    Choose an Agent
                                </h3>
                                <p className="text-sm text-slate-400">
                                    Select a verified P2P agent with good ratings and available
                                    balance
                                </p>
                            </div>
                        </div>

                        <div className="flex gap-3">
                            <div className="flex-shrink-0">
                                <div className="w-10 h-10 bg-purple-500/20 rounded-xl flex items-center justify-center">
                                    <span className="text-purple-400 font-bold">2</span>
                                </div>
                            </div>
                            <div>
                                <h3 className="font-semibold text-white mb-1">
                                    Send Payment
                                </h3>
                                <p className="text-sm text-slate-400">
                                    Transfer Naira to the agent's bank account and upload payment
                                    proof
                                </p>
                            </div>
                        </div>

                        <div className="flex gap-3">
                            <div className="flex-shrink-0">
                                <div className="w-10 h-10 bg-purple-500/20 rounded-xl flex items-center justify-center">
                                    <span className="text-purple-400 font-bold">3</span>
                                </div>
                            </div>
                            <div>
                                <h3 className="font-semibold text-white mb-1">
                                    Get Your Crypto
                                </h3>
                                <p className="text-sm text-slate-400">
                                    Agent confirms payment and credits USD to your PolyCap balance
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
                    <div className="bg-[rgba(20,23,25,0.4)] backdrop-blur-lg rounded-xl p-4 border border-slate-800">
                        <div className="flex items-center gap-2 mb-2">
                            <Users className="w-4 h-4 text-purple-400" />
                            <span className="text-xs text-slate-400">Active Agents</span>
                        </div>
                        <div className="text-2xl font-bold text-white">
                            {agents?.length || 0}
                        </div>
                    </div>

                    <div className="bg-[rgba(20,23,25,0.4)] backdrop-blur-lg rounded-xl p-4 border border-slate-800">
                        <div className="flex items-center gap-2 mb-2">
                            <Zap className="w-4 h-4 text-green-400" />
                            <span className="text-xs text-slate-400">Avg. Rate</span>
                        </div>
                        <div className="text-2xl font-bold text-white">
                            ₦
                            {agents && agents.length > 0
                                ? Math.round(
                                    agents.reduce((sum, a) => sum + a.rate, 0) / agents.length
                                )
                                : 0}
                        </div>
                    </div>

                    <div className="bg-[rgba(20,23,25,0.4)] backdrop-blur-lg rounded-xl p-4 border border-slate-800">
                        <div className="flex items-center gap-2 mb-2">
                            <Shield className="w-4 h-4 text-blue-400" />
                            <span className="text-xs text-slate-400">Verified</span>
                        </div>
                        <div className="text-2xl font-bold text-white">
                            {agents?.filter((a) => a.is_verified).length || 0}
                        </div>
                    </div>

                    <div className="bg-[rgba(20,23,25,0.4)] backdrop-blur-lg rounded-xl p-4 border border-slate-800">
                        <div className="flex items-center gap-2 mb-2">
                            <BadgeCheck className="w-4 h-4 text-yellow-400" />
                            <span className="text-xs text-slate-400">Success Rate</span>
                        </div>
                        <div className="text-2xl font-bold text-white">
                            {agents && agents.length > 0
                                ? (
                                    agents.reduce((sum, a) => sum + a.success_rate, 0) /
                                    agents.length
                                ).toFixed(1)
                                : 0}
                            %
                        </div>
                    </div>
                </div>

                {/* Agents List */}
                <div>
                    <h2 className="text-2xl font-bold text-white mb-4">
                        Available Agents
                    </h2>

                    {agents && agents.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {agents.map((agent) => (
                                <P2PAgentCard
                                    key={agent.id}
                                    agent={agent as P2PAgentStats}
                                    userId={user.id}
                                />
                            ))}
                        </div>
                    ) : (
                        <div className="bg-[rgba(20,23,25,0.4)] backdrop-blur-lg rounded-2xl p-12 border border-slate-800 text-center">
                            <Users className="w-16 h-16 text-slate-600 mx-auto mb-4" />
                            <h3 className="text-xl font-semibold text-white mb-2">
                                No Agents Available
                            </h3>
                            <p className="text-slate-400">
                                Check back later for P2P agents
                            </p>
                        </div>
                    )}
                </div>

                {/* Safety Tips */}
                <div className="mt-8 bg-[rgba(20,23,25,0.4)] backdrop-blur-lg rounded-2xl p-6 border border-slate-800">
                    <h3 className="text-xl font-bold text-white mb-4">Safety Tips</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-slate-400">
                        <div className="flex items-start gap-2">
                            <span className="text-green-400">✓</span>
                            <span>Always check agent verification and ratings</span>
                        </div>
                        <div className="flex items-start gap-2">
                            <span className="text-green-400">✓</span>
                            <span>Keep payment receipts and transaction references</span>
                        </div>
                        <div className="flex items-start gap-2">
                            <span className="text-green-400">✓</span>
                            <span>Verify agent details before sending money</span>
                        </div>
                        <div className="flex items-start gap-2">
                            <span className="text-green-400">✓</span>
                            <span>Only transfer to the provided bank account</span>
                        </div>
                        <div className="flex items-start gap-2">
                            <span className="text-red-400">✗</span>
                            <span>Never share your PolyCap password with agents</span>
                        </div>
                        <div className="flex items-start gap-2">
                            <span className="text-red-400">✗</span>
                            <span>Don't send payment to different account details</span>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    )
}