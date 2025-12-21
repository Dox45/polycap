import { createServerSupabaseClient } from '@/lib/supabase/server'
import { Profile, Transaction, Deposit } from '@/types'
import Navbar from '@/components/Navbar'
import DepositModal from '@/components/DepositModal'
import WithdrawModal from '@/components/WithdrawModal'
import { redirect } from 'next/navigation'
import { Wallet, TrendingUp, History, User as UserIcon, Mail } from 'lucide-react'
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
        return '📊'
      case 'payout':
        return '💰'
      default:
        return '•'
    }
  }

  const getTransactionColor = (type: string) => {
    switch (type) {
      case 'deposit':
      case 'payout':
        return 'text-green-400'
      case 'withdraw':
      case 'stake':
        return 'text-red-400'
      default:
        return 'text-slate-400'
    }
  }

  return (
    <div className="min-h-screen bg-black">
      <Navbar profile={profile} />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">Profile</h1>
          <p className="text-slate-400 text-lg">Manage your account and view activity</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Profile Info */}
          <div className="lg:col-span-1 space-y-6">
            {/* User Card */}
            <div className="bg-[rgba(20,23,25,0.4)] backdrop-blur-lg rounded-2xl p-6 border border-slate-800">
              <div className="flex flex-col items-center text-center">
                {profile?.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt={profile.full_name || 'User'}
                    className="w-24 h-24 rounded-full mb-4"
                  />
                ) : (
                  <div className="w-24 h-24 rounded-full bg-gradient-to-br from-blue-500 to-blue-500 flex items-center justify-center text-3xl font-bold text-white mb-4">
                    {profile?.email?.charAt(0).toUpperCase()}
                  </div>
                )}

                <h2 className="text-xl font-bold text-white mb-1">
                  {profile?.full_name || 'Anonymous Trader'}
                </h2>
                <p className="text-slate-400 text-sm mb-4">{profile?.email}</p>

                {profile?.is_admin && (
                  <span className="px-3 py-1 bg-purple-500/20 text-purple-400 rounded-lg text-xs font-semibold border border-purple-500/30">
                    Admin
                  </span>
                )}
              </div>

              <div className="mt-6 pt-6 border-t border-slate-800 space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-400">Total Trades</span>
                  <span className="text-white font-semibold">
                    {profile?.total_trades || 0}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-400">Total Winnings</span>
                  <span className="text-green-400 font-semibold">
                    ${profile?.total_winnings?.toFixed(2) || '0.00'}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-400">Member Since</span>
                  <span className="text-white font-semibold">
                    {profile?.created_at
                      ? format(new Date(profile.created_at), 'MMM yyyy')
                      : 'N/A'}
                  </span>
                </div>
              </div>
            </div>

            {/* Balance Card */}
            <div className="bg-[rgba(20,23,25,0.4)] backdrop-blur-lg border border-purple-500/30 rounded-2xl p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 bg-blue-500/20 rounded-xl flex items-center justify-center">
                  <Wallet className="w-6 h-6 text-blue-400" />
                </div>
                <div>
                  <div className="text-sm text-white-300">Balance</div>
                  <div className="text-3xl font-bold text-white">
                    ${profile?.balance?.toFixed(2) || '0.00'}
                  </div>
                </div>
              </div>
              <div className="flex flex-col gap-4 mt-4">
                <DepositModal userId={user.id} />
                <WithdrawModal userId={user.id} balance={profile?.balance || 0} />
              </div>
            </div>
          </div>

          {/* Activity */}
          <div className="lg:col-span-2 space-y-6">
            {/* Pending Deposits */}
            {deposits && deposits.some((d) => d.payment_status !== 'finished') && (
              <div className="bg-[rgba(20,23,25,0.4)] backdrop-blur-lg rounded-2xl border border-slate-800 overflow-hidden">
                <div className="p-6 border-b border-slate-800">
                  <h3 className="text-lg font-bold text-white">Pending Deposits</h3>
                </div>
                <div className="divide-y divide-slate-800">
                  {deposits
                    .filter((d) => d.payment_status !== 'finished')
                    .map((deposit) => (
                      <div key={deposit.id} className="p-4">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-white font-semibold">
                            ${deposit.price_amount.toFixed(2)}
                          </span>
                          <span className="px-3 py-1 bg-orange-500/20 text-orange-400 rounded-lg text-xs font-semibold border border-orange-500/30">
                            {deposit.payment_status}
                          </span>
                        </div>
                        <div className="text-sm text-slate-400 space-y-1">
                          <div>Pay to: {deposit.pay_address}</div>
                          <div>
                            Amount: {deposit.pay_amount.toFixed(8)} {deposit.pay_currency}
                          </div>
                          <div className="text-xs">
                            Created {format(new Date(deposit.created_at), 'MMM dd, HH:mm')}
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* Transaction History */}
            <div className="bg-[rgba(20,23,25,0.4)] backdrop-blur-lg rounded-2xl border border-slate-800 overflow-hidden">
              <div className="p-6 border-b border-slate-800">
                <div className="flex items-center gap-3">
                  <History className="w-5 h-5 text-purple-400" />
                  <h3 className="text-lg font-bold text-white">
                    Recent Transactions
                  </h3>
                </div>
              </div>

              <div className="divide-y divide-slate-800">
                {transactions && transactions.length > 0 ? (
                  transactions.map((tx) => (
                    <div
                      key={tx.id}
                      className="p-4 hover:bg-slate-800/50 transition"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div
                            className={`text-2xl ${getTransactionColor(tx.type)}`}
                          >
                            {getTransactionIcon(tx.type)}
                          </div>
                          <div>
                            <div className="text-white font-medium capitalize">
                              {tx.type}
                              {tx.outcome && (
                                <span className="text-slate-400 ml-2">
                                  ({tx.outcome})
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-slate-500">
                              {format(new Date(tx.created_at), 'MMM dd, HH:mm')}
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div
                            className={`font-bold ${getTransactionColor(tx.type)}`}
                          >
                            {['deposit', 'payout'].includes(tx.type) ? '+' : '-'}
                            ${tx.amount.toFixed(2)}
                          </div>
                          <div
                            className={`text-xs ${tx.status === 'completed'
                              ? 'text-green-400'
                              : tx.status === 'pending'
                                ? 'text-orange-400'
                                : 'text-red-400'
                              }`}
                          >
                            {tx.status}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-8 text-center text-slate-500">
                    No transactions yet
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