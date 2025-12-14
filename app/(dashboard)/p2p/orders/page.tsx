import { createServerSupabaseClient } from '@/lib/supabase/server'
import { Profile } from '@/types'
import { P2POrder } from '@/types/p2p'
import Navbar from '@/components/Navbar'
import { redirect } from 'next/navigation'
import { format } from 'date-fns'
import { Clock, CheckCircle, XCircle, AlertCircle } from 'lucide-react'
import Link from 'next/link'

export const dynamic = 'force-dynamic'

export default async function P2POrdersPage() {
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

    // Fetch user's orders
    const { data: orders } = await supabase
        .from('p2p_orders')
        .select(`
      *,
      p2p_agents (
        agent_name,
        phone_number,
        bank_name,
        account_number
      )
    `)
        .eq('buyer_id', user.id)
        .order('created_at', { ascending: false })

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'pending':
                return (
                    <span className="px-3 py-1 bg-orange-500/20 text-orange-400 border border-orange-500/30 rounded-lg text-xs font-semibold flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        Pending
                    </span>
                )
            case 'paid':
                return (
                    <span className="px-3 py-1 bg-blue-500/20 text-blue-400 border border-blue-500/30 rounded-lg text-xs font-semibold flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" />
                        Verifying
                    </span>
                )
            case 'completed':
                return (
                    <span className="px-3 py-1 bg-green-500/20 text-green-400 border border-green-500/30 rounded-lg text-xs font-semibold flex items-center gap-1">
                        <CheckCircle className="w-3 h-3" />
                        Completed
                    </span>
                )
            case 'cancelled':
            case 'disputed':
                return (
                    <span className="px-3 py-1 bg-red-500/20 text-red-400 border border-red-500/30 rounded-lg text-xs font-semibold flex items-center gap-1">
                        <XCircle className="w-3 h-3" />
                        {status.charAt(0).toUpperCase() + status.slice(1)}
                    </span>
                )
            default:
                return null
        }
    }

    return (
        <div className="min-h-screen bg-slate-950">
            <Navbar profile={profile} />

            <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* Header */}
                <div className="mb-8">
                    <div className="flex items-center justify-between">
                        <div>
                            <h1 className="text-4xl font-bold text-white mb-2">My Orders</h1>
                            <p className="text-slate-400 text-lg">
                                Track your P2P exchange orders
                            </p>
                        </div>
                        <Link
                            href="/p2p"
                            className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-semibold px-6 py-3 rounded-xl transition"
                        >
                            New Order
                        </Link>
                    </div>
                </div>

                {/* Orders List */}
                {orders && orders.length > 0 ? (
                    <div className="space-y-4">
                        {orders.map((order: any) => (
                            <div
                                key={order.id}
                                className="bg-slate-900 rounded-2xl p-6 border border-slate-800"
                            >
                                <div className="flex items-start justify-between mb-4">
                                    <div>
                                        <div className="font-mono text-sm text-slate-400 mb-1">
                                            {order.order_number}
                                        </div>
                                        <div className="text-xs text-slate-500">
                                            {format(new Date(order.created_at), 'MMM dd, yyyy HH:mm')}
                                        </div>
                                    </div>
                                    {getStatusBadge(order.status)}
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {/* Order Details */}
                                    <div>
                                        <h3 className="text-sm font-semibold text-white mb-3">
                                            Order Details
                                        </h3>
                                        <div className="space-y-2">
                                            <div className="flex items-center justify-between text-sm">
                                                <span className="text-slate-400">Agent</span>
                                                <span className="text-white font-semibold">
                                                    {order.p2p_agents.agent_name}
                                                </span>
                                            </div>
                                            <div className="flex items-center justify-between text-sm">
                                                <span className="text-slate-400">Amount Paid</span>
                                                <span className="text-white font-semibold">
                                                    ₦{order.amount_ngn.toLocaleString()}
                                                </span>
                                            </div>
                                            <div className="flex items-center justify-between text-sm">
                                                <span className="text-slate-400">You Receive</span>
                                                <span className="text-green-400 font-bold">
                                                    ${order.amount_usd.toFixed(2)}
                                                </span>
                                            </div>
                                            <div className="flex items-center justify-between text-sm">
                                                <span className="text-slate-400">Rate</span>
                                                <span className="text-white">
                                                    ₦{order.rate.toFixed(0)}/$1
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Payment Details */}
                                    <div>
                                        <h3 className="text-sm font-semibold text-white mb-3">
                                            Payment Info
                                        </h3>
                                        <div className="space-y-2">
                                            {order.payment_reference && (
                                                <div className="flex items-center justify-between text-sm">
                                                    <span className="text-slate-400">Reference</span>
                                                    <span className="text-white font-mono text-xs">
                                                        {order.payment_reference}
                                                    </span>
                                                </div>
                                            )}
                                            <div className="flex items-center justify-between text-sm">
                                                <span className="text-slate-400">Bank</span>
                                                <span className="text-white">
                                                    {order.p2p_agents.bank_name}
                                                </span>
                                            </div>
                                            <div className="flex items-center justify-between text-sm">
                                                <span className="text-slate-400">Account</span>
                                                <span className="text-white font-mono">
                                                    {order.p2p_agents.account_number}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Notes */}
                                {order.notes && (
                                    <div className="mt-4 pt-4 border-t border-slate-800">
                                        <div className="text-xs text-slate-400 mb-1">Notes</div>
                                        <div className="text-sm text-slate-300">{order.notes}</div>
                                    </div>
                                )}

                                {/* Agent Notes */}
                                {order.agent_notes && (
                                    <div className="mt-4 pt-4 border-t border-slate-800">
                                        <div className="text-xs text-slate-400 mb-1">
                                            Agent Response
                                        </div>
                                        <div className="text-sm text-slate-300">
                                            {order.agent_notes}
                                        </div>
                                    </div>
                                )}

                                {/* Status Message */}
                                {order.status === 'paid' && (
                                    <div className="mt-4 bg-blue-500/10 border border-blue-500/30 rounded-lg p-3">
                                        <p className="text-sm text-blue-400">
                                            ⏳ Agent is verifying your payment. You'll be notified once
                                            confirmed.
                                        </p>
                                    </div>
                                )}

                                {order.status === 'completed' && (
                                    <div className="mt-4 bg-green-500/10 border border-green-500/30 rounded-lg p-3">
                                        <p className="text-sm text-green-400">
                                            ✅ Payment confirmed! ${order.amount_usd.toFixed(2)} has been
                                            credited to your balance.
                                        </p>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="bg-slate-900 rounded-2xl p-12 border border-slate-800 text-center">
                        <Clock className="w-16 h-16 text-slate-600 mx-auto mb-4" />
                        <h3 className="text-xl font-semibold text-white mb-2">
                            No Orders Yet
                        </h3>
                        <p className="text-slate-400 mb-6">
                            Start by creating your first P2P order
                        </p>
                        <Link
                            href="/p2p"
                            className="inline-block bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-semibold px-6 py-3 rounded-xl transition"
                        >
                            Browse Agents
                        </Link>
                    </div>
                )}
            </main>
        </div>
    )
}