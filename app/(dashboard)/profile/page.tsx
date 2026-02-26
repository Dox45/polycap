import { createServerSupabaseClient } from '@/lib/supabase/server'
import { Profile, Transaction, Deposit } from '@/types'
import Navbar from '@/components/Navbar'
import ProfileVault from '@/components/ProfileVault'
import { redirect } from 'next/navigation'
import { Wallet, Calendar, TrendingUp, History, User as UserIcon, Mail } from 'lucide-react'
import { format } from 'date-fns'

export const dynamic = 'force-dynamic'

export default async function ProfilePage() {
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

  // Fetch recent transactions
  const { data: transactions } = await supabase
    .from('transactions')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(10)

  // Fetch deposits
  const { data: deposits } = await supabase
    .from('deposits')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(5)

  const getTransactionIcon = (type: string) => {
    switch (type) {
      case 'deposit':
        return '↓'
      case 'withdraw':
        return '↑'
      case 'stake':
      case 'buy':
        return '📊'
      case 'payout':
      case 'sell':
        return '💰'
      default:
        return '•'
    }
  }

  const getTransactionColor = (type: string) => {
    switch (type) {
      case 'deposit':
      case 'payout':
      case 'sell':
        return 'text-green-400'
      case 'withdraw':
      case 'stake':
      case 'buy':
        return 'text-red-400'
      default:
        return 'text-slate-400'
    }
  }

  return (
    <div className="min-h-screen bg-[#0a0a0b] text-white selection:bg-purple-500/30 overflow-hidden relative">
      {/* Background Glows */}
      <div className="absolute top-0 right-1/4 w-[500px] h-[500px] bg-purple-600/10 blur-[120px] rounded-full -z-10 animate-pulse" />
      <div className="absolute bottom-0 left-1/4 w-[400px] h-[400px] bg-blue-600/5 blur-[100px] rounded-full -z-10" />

      <Navbar profile={profile} />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 relative">
        {/* Header */}
        <div className="mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-slate-400 text-[10px] font-black uppercase tracking-[0.2em] mb-4">
            <UserIcon className="w-3 h-3" />
            <span>Identity Protocol</span>
          </div>
          <h1 className="text-5xl font-black text-white tracking-tighter bg-gradient-to-b from-white to-slate-500 bg-clip-text text-transparent">
            Terminal Profile
          </h1>
          <p className="text-slate-500 text-lg mt-2 font-medium">Configure your presence and monitor liquidity.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Profile Info */}
          <div className="lg:col-span-4 space-y-8">
            {/* User Card */}
            <div className="bg-[#0d0d0f] rounded-[2.5rem] p-8 border border-white/[0.05] shadow-2xl relative group">
              <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-transparent via-purple-500/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700" />

              <div className="flex flex-col items-center text-center">
                <div className="relative mb-6">
                  {profile?.avatar_url ? (
                    <img
                      src={profile.avatar_url}
                      alt={profile.full_name || 'User'}
                      className="w-28 h-28 rounded-[2rem] object-cover ring-2 ring-white/5 shadow-2xl transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="w-28 h-28 rounded-[2rem] bg-gradient-to-br from-purple-600 to-indigo-600 flex items-center justify-center text-4xl font-black text-white shadow-2xl ring-2 ring-white/5 group-hover:scale-105 transition-transform duration-500">
                      {profile?.email?.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-green-500 border-4 border-[#0d0d0f] rounded-full shadow-lg" />
                </div>

                <h2 className="text-2xl font-black text-white mb-1 tracking-tight">
                  {(profile?.full_name || 'Anonymous Explorer').toUpperCase()}
                </h2>
                <div className="flex items-center gap-2 text-slate-500 text-sm font-bold mb-6">
                  <Mail className="w-3.5 h-3.5" />
                  <span>{profile?.email}</span>
                </div>

                {profile?.is_admin && (
                  <span className="px-4 py-1.5 bg-purple-500/10 text-purple-400 rounded-full text-[10px] font-black uppercase tracking-[0.2em] border border-purple-500/20 shadow-[0_0_15px_rgba(168,85,247,0.2)]">
                    Privileged Access
                  </span>
                )}
              </div>

              <div className="mt-10 pt-8 border-t border-white/5 space-y-5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Total Cycles</span>
                  <span className="text-xl font-mono font-black text-white">
                    {profile?.total_trades || 0}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Initialization</span>
                  <span className="text-sm font-black text-slate-300 uppercase tracking-tight">
                    {profile?.created_at
                      ? format(new Date(profile.created_at), 'MMM dd, yyyy')
                      : 'N/A'}
                  </span>
                </div>
              </div>
            </div>

            {/* Client-side Vault Interaction */}
            <ProfileVault profile={profile} />
          </div>

          {/* Activity */}
          <div className="lg:col-span-8 space-y-8">
            {/* Pending Deposits */}
            {deposits && deposits.some((d) => d.payment_status !== 'finished') && (
              <div className="bg-orange-500/[0.03] backdrop-blur-xl rounded-[2.5rem] border border-orange-500/20 overflow-hidden shadow-2xl">
                <div className="p-8 border-b border-orange-500/10 bg-orange-500/[0.02]">
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-2 rounded-full bg-orange-500 animate-pulse" />
                    <h3 className="text-lg font-black text-white uppercase tracking-widest">Active Inbound Streams</h3>
                  </div>
                </div>
                <div className="p-4 space-y-3">
                  {deposits
                    .filter((d) => d.payment_status !== 'finished')
                    .map((deposit) => (
                      <div key={deposit.id} className="p-6 rounded-3xl bg-black/40 border border-white/5">
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex items-center gap-3">
                            <div className="text-2xl font-mono font-black text-white">
                              ${deposit.price_amount.toFixed(2)}
                            </div>
                            <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest leading-none">USD Tether</span>
                          </div>
                          <span className="px-3 py-1 bg-orange-500/10 text-orange-400 rounded-full text-[10px] font-black uppercase tracking-widest border border-orange-500/20">
                            {deposit.payment_status}
                          </span>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[11px] font-bold uppercase tracking-wider">
                          <div className="p-3 bg-white/[0.02] rounded-xl border border-white/5">
                            <div className="text-slate-600 mb-1">Gateway Address</div>
                            <div className="text-slate-300 font-mono break-all">{deposit.pay_address}</div>
                          </div>
                          <div className="p-3 bg-white/[0.02] rounded-xl border border-white/5">
                            <div className="text-slate-600 mb-1">Required Amount</div>
                            <div className="text-slate-300 font-mono">
                              {deposit.pay_amount.toFixed(8)} {deposit.pay_currency}
                            </div>
                          </div>
                        </div>
                        <div className="mt-4 text-[9px] font-black text-slate-700 uppercase tracking-[0.2em]">
                          Detected {format(new Date(deposit.created_at), 'MMM dd, HH:mm')} • Awaiting Network Confirmations
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* Transaction History */}
            <div className="bg-[#0d0d0f]/40 backdrop-blur-xl rounded-[2.5rem] border border-white/5 overflow-hidden shadow-2xl">
              <div className="p-8 border-b border-white/5 bg-white/[0.02]">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <History className="w-5 h-5 text-purple-500" />
                    <h3 className="text-xl font-black text-white tracking-tight uppercase">History Log</h3>
                  </div>
                  <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Last 10 Events</span>
                </div>
              </div>

              <div className="p-4 space-y-3">
                {transactions && transactions.length > 0 ? (
                  transactions.map((tx) => (
                    <div
                      key={tx.id}
                      className="group relative overflow-hidden rounded-3xl border border-white/[0.03] bg-white/[0.01] hover:bg-white/[0.03] hover:border-white/10 transition-all duration-300 p-5"
                    >
                      <div className="flex items-center justify-between gap-6">
                        <div className="flex items-center gap-5">
                          <div
                            className={`w-14 h-14 rounded-2xl border flex items-center justify-center text-2xl bg-white/[0.02] ${getTransactionColor(tx.type).replace('text-', 'border-').replace('400', '500/20')} ${getTransactionColor(tx.type)} shadow-inner group-hover:scale-110 transition-transform duration-500`}
                          >
                            {getTransactionIcon(tx.type)}
                          </div>
                          <div>
                            <div className="flex items-center flex-wrap gap-2 mb-1">
                              <div className="text-lg font-black text-white uppercase tracking-tight">
                                {tx.type}
                              </div>
                              {tx.outcome && (
                                <span className="px-2 py-0.5 rounded-md bg-white/5 text-slate-500 text-[9px] font-black uppercase tracking-widest border border-white/5 truncate max-w-[150px]">
                                  {tx.outcome}
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] font-black text-slate-600 uppercase tracking-widest flex items-center gap-2">
                              <Calendar className="w-3 h-3" />
                              {format(new Date(tx.created_at), 'MMM dd, yyyy • HH:mm')}
                            </div>
                          </div>
                        </div>

                        <div className="text-right">
                          <div
                            className={`text-2xl font-mono font-black ${getTransactionColor(tx.type)} tracking-tighter`}
                          >
                            {['deposit', 'payout', 'sell'].includes(tx.type) ? '+' : '-'}
                            ${tx.amount.toFixed(2)}
                          </div>
                          <div
                            className={`text-[9px] font-black uppercase tracking-widest mt-1 ${tx.status === 'completed'
                              ? 'text-green-500/60'
                              : tx.status === 'pending'
                                ? 'text-orange-500/60'
                                : 'text-red-500/60'
                              }`}
                          >
                            {tx.status}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="py-20 text-center rounded-[2rem] border border-dashed border-white/5">
                    <TrendingUp className="w-12 h-12 text-slate-800 mx-auto mb-4" />
                    <h3 className="text-lg font-black text-slate-600 uppercase tracking-widest">Registry Clean</h3>
                    <p className="text-slate-700 text-sm mt-1">No transaction events detected on this account.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}