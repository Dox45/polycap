import { createServerSupabaseClient } from '@/lib/supabase/server'
import { Profile } from '@/types'
import Navbar from '@/components/Navbar'
import { redirect } from 'next/navigation'
import { Trophy, Medal, Award, TrendingUp, Users, Target } from 'lucide-react'
import { maskEmail, maskName } from '@/lib/utils'

export const dynamic = 'force-dynamic'

interface AggregatedUser {
  id: string
  full_name: string | null
  email: string
  avatar_url: string | null
  total_trades: number
  total_winnings: number
  rank: number
}

export default async function LeaderboardPage() {
  const supabase = await createServerSupabaseClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  // if (!user) {
  //   redirect('/login')
  // }

  // Fetch current user profile for Navbar
  let profile = null
  if (user) {
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single()
    profile = data
  }

  // 1. Fetch all profiles
  const { data: allProfiles } = await supabase
    .from('profiles')
    .select('id, full_name, email, avatar_url, total_trades')

  // 2. Fetch all completed sell transactions
  const { data: payoutTransactions } = await supabase
    .from('transactions')
    .select('user_id, amount')
    .in('type', ['payout', 'sell'])
    .eq('status', 'completed')

  // 3. Aggregate data
  const winningsMap = new Map<string, number>()
  payoutTransactions?.forEach(tx => {
    const current = winningsMap.get(tx.user_id) || 0
    winningsMap.set(tx.user_id, current + tx.amount)
  })

  let leaderboard: AggregatedUser[] = (allProfiles || []).map(p => ({
    id: p.id,
    full_name: p.full_name,
    email: p.email,
    avatar_url: p.avatar_url,
    total_trades: p.total_trades || 0,
    total_winnings: winningsMap.get(p.id) || 0,
    rank: 0
  }))

  // Sort and assign rank
  leaderboard.sort((a, b) => b.total_winnings - a.total_winnings)
  leaderboard = leaderboard.map((entry, index) => ({
    ...entry,
    rank: index + 1
  }))

  const getRankColor = (rank: number) => {
    switch (rank) {
      case 1: return 'text-yellow-400'
      case 2: return 'text-slate-300'
      case 3: return 'text-amber-600'
      default: return 'text-slate-500'
    }
  }

  const getRankBadge = (rank: number) => {
    switch (rank) {
      case 1: return 'from-yellow-400/20 to-yellow-600/20 border-yellow-500/50'
      case 2: return 'from-slate-300/20 to-slate-500/20 border-slate-400/50'
      case 3: return 'from-amber-600/20 to-amber-800/20 border-amber-700/50'
      default: return 'from-slate-800/20 to-slate-900/20 border-slate-700/50'
    }
  }

  return (
    <div className="min-h-screen bg-[#0a0a0b] text-white selection:bg-purple-500/30">
      <Navbar profile={profile} />

      <main className="max-w-4xl mx-auto px-4 pt-12 pb-24">
        {/* Header Section */}
        <div className="text-center mb-16 relative">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-purple-600/10 blur-[120px] rounded-full -z-10" />
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 text-purple-400 text-sm font-medium mb-6 backdrop-blur-sm">
            <Trophy className="w-4 h-4" />
            <span>Wall of Fame</span>
          </div>
          <h1 className="text-5xl font-black tracking-tight mb-4 bg-gradient-to-b from-white to-slate-500 bg-clip-text text-transparent">
            Top Traders
          </h1>
          <p className="text-slate-400 text-lg max-w-md mx-auto leading-relaxed">
            Unleashing the best traders in the Nigerian market ecosystem.
          </p>
        </div>

        {/* Podium Section - Redesigned for Mobile & Web */}
        {leaderboard.length >= 3 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16 items-end">
            {/* Rank 2 */}
            <div className="order-2 md:order-1 group">
              <div className="relative p-6 rounded-3xl bg-white/5 border border-white/10 backdrop-blur-xl hover:bg-white/10 transition-all duration-500 text-center">
                <div className="absolute -top-6 left-1/2 -translate-x-1/2 w-12 h-12 rounded-2xl bg-[#0a0a0b] border border-white/10 flex items-center justify-center shadow-2xl">
                  <Medal className="w-6 h-6 text-slate-300" />
                </div>
                <div className="mb-4 flex justify-center">
                  <div className="w-20 h-20 rounded-full border-2 border-slate-400/30 p-1 group-hover:scale-105 transition-transform duration-500">
                    {leaderboard[1].avatar_url ? (
                      <img src={leaderboard[1].avatar_url} className="w-full h-full rounded-full object-cover" alt="User" />
                    ) : (
                      <div className="w-full h-full rounded-full bg-gradient-to-br from-slate-700 to-slate-900 flex items-center justify-center text-2xl font-bold">
                        {leaderboard[1].email[0].toUpperCase()}
                      </div>
                    )}
                  </div>
                </div>
                <h3 className="font-bold text-lg mb-1 truncate">
                  {leaderboard[1].id === user?.id
                    ? (leaderboard[1].full_name || leaderboard[1].email.split('@')[0])
                    : (maskName(leaderboard[1].full_name) || maskEmail(leaderboard[1].email))}
                </h3>
                <p className="text-green-400 font-mono font-bold text-xl">${leaderboard[1].total_winnings.toLocaleString()}</p>
                <div className="mt-4 pt-4 border-t border-white/5 flex items-center justify-between text-xs text-slate-500 font-medium">
                  <span className="flex items-center gap-1"><Users className="w-3 h-3" /> {leaderboard[1].total_trades} trades</span>
                  <span className="px-2 py-1 rounded-lg bg-slate-400/10 text-slate-400">RANK 2</span>
                </div>
              </div>
            </div>

            {/* Rank 1 */}
            <div className="order-1 md:order-2 group">
              <div className="relative p-8 rounded-[2rem] bg-gradient-to-b from-purple-500/10 to-transparent border border-purple-500/30 backdrop-blur-xl hover:from-purple-500/20 transition-all duration-500 text-center scale-105 shadow-[0_0_50px_-12px_rgba(168,85,247,0.2)]">
                <div className="absolute -top-8 left-1/2 -translate-x-1/2 w-16 h-16 rounded-3xl bg-purple-500 border border-purple-400 flex items-center justify-center shadow-[0_0_30px_rgba(168,85,247,0.4)]">
                  <Trophy className="w-8 h-8 text-white animate-bounce" />
                </div>
                <div className="mb-6 flex justify-center">
                  <div className="w-28 h-28 rounded-full border-4 border-yellow-400/50 p-1.5 group-hover:scale-105 transition-transform duration-500">
                    {leaderboard[0].avatar_url ? (
                      <img src={leaderboard[0].avatar_url} className="w-full h-full rounded-full object-cover" alt="User" />
                    ) : (
                      <div className="w-full h-full rounded-full bg-gradient-to-br from-yellow-400/20 to-yellow-600/50 flex items-center justify-center text-3xl font-bold">
                        {leaderboard[0].email[0].toUpperCase()}
                      </div>
                    )}
                  </div>
                </div>
                <h3 className="font-black text-2xl mb-2 truncate bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
                  {leaderboard[0].id === user?.id
                    ? (leaderboard[0].full_name || leaderboard[0].email.split('@')[0])
                    : (maskName(leaderboard[0].full_name) || maskEmail(leaderboard[0].email))}
                </h3>
                <p className="text-yellow-400 font-mono font-black text-3xl drop-shadow-[0_0_15px_rgba(250,204,21,0.3)]">
                  ${leaderboard[0].total_winnings.toLocaleString()}
                </p>
                <div className="mt-6 pt-6 border-t border-white/10 flex items-center justify-between text-xs text-slate-400 font-bold uppercase tracking-widest">
                  <span className="flex items-center gap-1.5"><Target className="w-4 h-4 text-purple-400" /> {leaderboard[0].total_trades} Trades</span>
                  <span className="px-3 py-1 rounded-full bg-yellow-400/10 text-yellow-400 border border-yellow-400/20">KING</span>
                </div>
              </div>
            </div>

            {/* Rank 3 */}
            <div className="order-3 md:order-3 group">
              <div className="relative p-6 rounded-3xl bg-white/5 border border-white/10 backdrop-blur-xl hover:bg-white/10 transition-all duration-500 text-center">
                <div className="absolute -top-6 left-1/2 -translate-x-1/2 w-12 h-12 rounded-2xl bg-[#0a0a0b] border border-white/10 flex items-center justify-center shadow-2xl">
                  <Award className="w-6 h-6 text-amber-600" />
                </div>
                <div className="mb-4 flex justify-center">
                  <div className="w-20 h-20 rounded-full border-2 border-amber-800/30 p-1 group-hover:scale-105 transition-transform duration-500">
                    {leaderboard[2].avatar_url ? (
                      <img src={leaderboard[2].avatar_url} className="w-full h-full rounded-full object-cover" alt="User" />
                    ) : (
                      <div className="w-full h-full rounded-full bg-gradient-to-br from-amber-700 to-amber-900 flex items-center justify-center text-2xl font-bold">
                        {leaderboard[2].email[0].toUpperCase()}
                      </div>
                    )}
                  </div>
                </div>
                <h3 className="font-bold text-lg mb-1 truncate">
                  {leaderboard[2].id === user?.id
                    ? (leaderboard[2].full_name || leaderboard[2].email.split('@')[0])
                    : (maskName(leaderboard[2].full_name) || maskEmail(leaderboard[2].email))}
                </h3>
                <p className="text-green-400 font-mono font-bold text-xl">${leaderboard[2].total_winnings.toLocaleString()}</p>
                <div className="mt-4 pt-4 border-t border-white/5 flex items-center justify-between text-xs text-slate-500 font-medium">
                  <span className="flex items-center gap-1"><Users className="w-3 h-3" /> {leaderboard[2].total_trades} trades</span>
                  <span className="px-2 py-1 rounded-lg bg-amber-600/10 text-amber-600">RANK 3</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* List Section */}
        <div className="space-y-3">
          <div className="flex items-center justify-between px-6 mb-4 text-slate-500 text-xs font-bold uppercase tracking-widest">
            <div className="flex items-center gap-6">
              <span className="w-8">Pos</span>
              <span>Trader</span>
            </div>
            <span>Winnings</span>
          </div>

          {(leaderboard || []).map((entry) => (
            <div
              key={entry.id}
              className={`group relative overflow-hidden rounded-2xl border transition-all duration-300 ${entry.id === user?.id
                ? 'bg-purple-600/10 border-purple-500/50 ring-1 ring-purple-500/20'
                : 'bg-white/[0.02] border-white/5 hover:border-white/10 hover:bg-white/[0.04]'
                }`}
            >
              <div className="flex items-center justify-between p-4">
                <div className="flex items-center gap-4">
                  {/* Rank Badge */}
                  <div className={`w-10 h-10 rounded-xl border flex items-center justify-center font-black bg-gradient-to-br ${getRankBadge(entry.rank)}`}>
                    <span className={getRankColor(entry.rank)}>{entry.rank}</span>
                  </div>

                  {/* Profile Info */}
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-slate-800 to-slate-900 border border-white/10 flex items-center justify-center overflow-hidden">
                      {entry.avatar_url ? (
                        <img src={entry.avatar_url} className="w-full h-full object-cover" alt="User" />
                      ) : (
                        <span className="text-sm font-bold">{entry.email[0].toUpperCase()}</span>
                      )}
                    </div>
                    <div className="flex flex-col">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-white group-hover:text-purple-400 transition-colors">
                          {entry.id === user?.id
                            ? (entry.full_name || entry.email.split('@')[0])
                            : (maskName(entry.full_name) || maskEmail(entry.email))}
                        </span>
                        {entry.id === user?.id && (
                          <span className="px-1.5 py-0.5 rounded-md bg-purple-500/20 text-purple-400 text-[10px] font-black uppercase">YOU</span>
                        )}
                      </div>
                      <span className="text-[10px] text-slate-500 font-medium uppercase tracking-tighter">{entry.total_trades} Successful Trades</span>
                    </div>
                  </div>
                </div>

                {/* Amount */}
                <div className="text-right">
                  <div className="text-lg font-mono font-black text-white group-hover:text-green-400 transition-colors">
                    ${entry.total_winnings.toLocaleString()}
                  </div>
                  <div className="text-[9px] text-slate-500 font-bold uppercase tracking-wider">Total Returns</div>
                </div>
              </div>
            </div>
          ))}

          {(!leaderboard || leaderboard.length === 0) && (
            <div className="py-20 text-center rounded-[2rem] border border-dashed border-white/10">
              <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-4">
                <TrendingUp className="w-10 h-10 text-slate-700" />
              </div>
              <h3 className="text-xl font-bold text-slate-400">No trading activity yet</h3>
              <p className="text-slate-600 text-sm">Join a market to see your name on the board!</p>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}