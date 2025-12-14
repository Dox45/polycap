import { createServerSupabaseClient } from '@/lib/supabase/server'
import { LeaderboardEntry, Profile } from '@/types'
import Navbar from '@/components/Navbar'
import { redirect } from 'next/navigation'
import { Trophy, Medal, Award, TrendingUp } from 'lucide-react'

export const dynamic = 'force-dynamic'

export default async function LeaderboardPage() {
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

  // Fetch leaderboard
  const { data: leaderboard } = await supabase
    .from('leaderboard')
    .select('*')
    .limit(100)

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return <Trophy className="w-6 h-6 text-yellow-400" />
      case 2:
        return <Medal className="w-6 h-6 text-slate-300" />
      case 3:
        return <Award className="w-6 h-6 text-orange-400" />
      default:
        return null
    }
  }

  const getRankBadge = (rank: number) => {
    switch (rank) {
      case 1:
        return 'bg-gradient-to-r from-yellow-500 to-orange-500 text-white'
      case 2:
        return 'bg-gradient-to-r from-slate-400 to-slate-500 text-white'
      case 3:
        return 'bg-gradient-to-r from-orange-500 to-red-500 text-white'
      default:
        return 'bg-slate-800 text-slate-300'
    }
  }

  return (
    <div className="min-h-screen bg-slate-950">
      <Navbar profile={profile} />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8 text-center">
          <div className="flex justify-center mb-4">
            <div className="w-16 h-16 bg-gradient-to-br from-yellow-500 to-orange-500 rounded-2xl flex items-center justify-center">
              <Trophy className="w-8 h-8 text-white" />
            </div>
          </div>
          <h1 className="text-4xl font-bold text-white mb-2">Leaderboard</h1>
          <p className="text-slate-400 text-lg">
            Top traders ranked by total winnings
          </p>
        </div>

        {/* Top 3 Podium */}
        {leaderboard && leaderboard.length >= 3 && (
          <div className="grid grid-cols-3 gap-4 mb-8">
            {/* 2nd Place */}
            <div className="flex flex-col items-center pt-8">
              <div className="relative">
                {leaderboard[1].avatar_url ? (
                  <img
                    src={leaderboard[1].avatar_url}
                    alt={leaderboard[1].full_name || 'User'}
                    className="w-20 h-20 rounded-full border-4 border-slate-400 shadow-lg"
                  />
                ) : (
                  <div className="w-20 h-20 rounded-full border-4 border-slate-400 bg-slate-700 flex items-center justify-center text-2xl font-bold text-white shadow-lg">
                    {leaderboard[1].email?.charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-slate-400 text-white rounded-full w-8 h-8 flex items-center justify-center font-bold shadow-lg">
                  2
                </div>
              </div>
              <div className="text-center mt-3">
                <div className="text-white font-semibold truncate max-w-[120px]">
                  {leaderboard[1].full_name || leaderboard[1].email?.split('@')[0]}
                </div>
                <div className="text-green-400 font-bold text-lg">
                  ${leaderboard[1].total_winnings.toLocaleString()}
                </div>
              </div>
              <div className="bg-slate-800 rounded-t-2xl h-24 w-full mt-4 border-t-4 border-slate-400"></div>
            </div>

            {/* 1st Place */}
            <div className="flex flex-col items-center">
              <div className="relative">
                {leaderboard[0].avatar_url ? (
                  <img
                    src={leaderboard[0].avatar_url}
                    alt={leaderboard[0].full_name || 'User'}
                    className="w-24 h-24 rounded-full border-4 border-yellow-400 shadow-xl"
                  />
                ) : (
                  <div className="w-24 h-24 rounded-full border-4 border-yellow-400 bg-yellow-600 flex items-center justify-center text-2xl font-bold text-white shadow-xl">
                    {leaderboard[0].email?.charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <Trophy className="w-8 h-8 text-yellow-400 drop-shadow-lg" />
                </div>
                <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-yellow-400 text-slate-900 rounded-full w-10 h-10 flex items-center justify-center font-bold shadow-lg text-lg">
                  1
                </div>
              </div>
              <div className="text-center mt-3">
                <div className="text-white font-bold truncate max-w-[120px]">
                  {leaderboard[0].full_name || leaderboard[0].email?.split('@')[0]}
                </div>
                <div className="text-yellow-400 font-bold text-xl">
                  ${leaderboard[0].total_winnings.toLocaleString()}
                </div>
              </div>
              <div className="bg-gradient-to-b from-yellow-500/20 to-yellow-600/10 border-t-4 border-yellow-400 rounded-t-2xl h-32 w-full mt-4"></div>
            </div>

            {/* 3rd Place */}
            <div className="flex flex-col items-center pt-12">
              <div className="relative">
                {leaderboard[2].avatar_url ? (
                  <img
                    src={leaderboard[2].avatar_url}
                    alt={leaderboard[2].full_name || 'User'}
                    className="w-18 h-18 rounded-full border-4 border-orange-400 shadow-lg"
                  />
                ) : (
                  <div className="w-18 h-18 rounded-full border-4 border-orange-400 bg-orange-600 flex items-center justify-center text-xl font-bold text-white shadow-lg">
                    {leaderboard[2].email?.charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-orange-400 text-white rounded-full w-8 h-8 flex items-center justify-center font-bold shadow-lg">
                  3
                </div>
              </div>
              <div className="text-center mt-3">
                <div className="text-white font-semibold truncate max-w-[120px]">
                  {leaderboard[2].full_name || leaderboard[2].email?.split('@')[0]}
                </div>
                <div className="text-green-400 font-bold text-lg">
                  ${leaderboard[2].total_winnings.toLocaleString()}
                </div>
              </div>
              <div className="bg-slate-800 rounded-t-2xl h-20 w-full mt-4 border-t-4 border-orange-400"></div>
            </div>
          </div>
        )}

        {/* Full Leaderboard */}
        <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden">
          <div className="p-6 border-b border-slate-800">
            <h2 className="text-xl font-bold text-white">All Traders</h2>
          </div>

          <div className="divide-y divide-slate-800">
            {leaderboard && leaderboard.length > 0 ? (
              leaderboard.map((entry) => (
                <div
                  key={entry.id}
                  className={`p-4 hover:bg-slate-800/50 transition ${
                    entry.id === user.id ? 'bg-purple-500/10' : ''
                  }`}
                >
                  <div className="flex items-center gap-4">
                    {/* Rank */}
                    <div
                      className={`w-12 h-12 rounded-xl ${getRankBadge(
                        entry.rank
                      )} flex items-center justify-center font-bold text-lg flex-shrink-0`}
                    >
                      {getRankIcon(entry.rank) || entry.rank}
                    </div>

                    {/* Avatar */}
                    <div className="flex-shrink-0">
                      {entry.avatar_url ? (
                        <img
                          src={entry.avatar_url}
                          alt={entry.full_name || 'User'}
                          className="w-12 h-12 rounded-full"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-full bg-purple-600 flex items-center justify-center text-white font-bold">
                          {entry.email?.charAt(0).toUpperCase()}
                        </div>
                      )}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <div className="text-white font-semibold truncate">
                          {entry.full_name || entry.email?.split('@')[0]}
                        </div>
                        {entry.id === user.id && (
                          <span className="px-2 py-0.5 bg-purple-500/20 text-purple-400 text-xs rounded">
                            You
                          </span>
                        )}
                      </div>
                      <div className="text-sm text-slate-400">
                        {entry.total_trades} trades
                      </div>
                    </div>

                    {/* Winnings */}
                    <div className="text-right flex-shrink-0">
                      <div className="text-green-400 font-bold text-lg">
                        ${entry.total_winnings.toLocaleString()}
                      </div>
                      <div className="text-xs text-slate-500">Total Winnings</div>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-8 text-center text-slate-500">
                No traders yet. Be the first to start trading!
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}