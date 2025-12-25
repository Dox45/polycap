import { createServerSupabaseClient } from '@/lib/supabase/server'
import { Market, Profile, PriceHistory } from '@/types'
import Navbar from '@/components/Navbar'
import MarketChart from '@/components/MarketChart'
import TradingPanel from '@/components/TradingPanel'
import { redirect } from 'next/navigation'
import { ArrowLeft, Calendar, DollarSign, Users, TrendingUp } from 'lucide-react'
import Link from 'next/link'
import { formatDistanceToNow, format } from 'date-fns'

export const dynamic = 'force-dynamic'

export default async function MarketDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createServerSupabaseClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  // Fetch market
  const { data: market } = await supabase
    .from('markets')
    .select('*')
    .eq('id', id)
    .single()

  if (!market) redirect('/markets')

  // Fetch all transactions for this market to build time series
  const { data: transactions } = await supabase
    .from('transactions')
    .select('created_at, outcome')
    .eq('market_id', id)
    .eq('type', 'stake')
    .eq('status', 'completed')
    .order('created_at', { ascending: true })

  // Fetch user's positions
  const { data: userPositions } = await supabase
    .from('positions')
    .select('*')
    .eq('market_id', id)
    .eq('user_id', user.id)
    .eq('is_active', true)

  // Count total traders
  // const { count: totalTraders } = await supabase
  //   .from('positions')
  //   .select('user_id', { count: 'exact', head: true })
  //   .eq('market_id', id)
  //   .eq('is_active', true)
  const { count: totalTraders } = await supabase
    .from('transactions')
    .select('user_id', { count: 'exact', head: true })
    .eq('market_id', id)
    .eq('type', 'stake')
    .eq('status', 'completed')


  const getCategoryBadgeColor = (category: string) => {
    switch (category) {
      case 'School':
        return 'bg-blue-500/20 text-blue-400 border-blue-500/30'
      case 'Politics':
        return 'bg-red-500/20 text-red-400 border-red-500/30'
      case 'Business':
        return 'bg-green-500/20 text-green-400 border-green-500/30'
      default:
        return 'bg-purple-500/20 text-purple-400 border-purple-500/30'
    }
  }

  return (
    <div className="min-h-screen bg-[#0a0a0b] text-white selection:bg-purple-500/30 overflow-hidden relative">
      {/* Background Glows */}
      <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-purple-600/10 blur-[120px] rounded-full -z-10 animate-pulse" />
      <div className="absolute bottom-0 right-1/4 w-[400px] h-[400px] bg-blue-600/5 blur-[100px] rounded-full -z-10" />

      <Navbar profile={profile} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 relative">
        <Link
          href="/markets"
          className="group inline-flex items-center gap-2 text-slate-500 hover:text-white transition-all mb-10 text-sm font-black uppercase tracking-widest"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          <span>Exit Terminal</span>
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            {/* Market Header */}
            <div className="bg-white/[0.02] backdrop-blur-2xl rounded-[2.5rem] p-8 md:p-10 border border-white/5 shadow-2xl">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
                <div className="flex gap-3">
                  <span
                    className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border ${getCategoryBadgeColor(
                      market.category
                    )} shadow-sm`}
                  >
                    {market.category}
                  </span>
                  <span className="px-4 py-1.5 rounded-full bg-white/5 text-slate-400 border border-white/10 text-[10px] font-black uppercase tracking-widest">
                    {market.school}
                  </span>
                </div>

                <div className="flex items-center gap-4">
                  {market.status === 'resolved' && market.resolution && (
                    <div
                      className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest ${market.resolution === 'yes'
                        ? 'bg-green-500/10 text-green-400 border border-green-500/20'
                        : market.resolution === 'no'
                          ? 'bg-red-500/10 text-red-400 border border-red-500/20'
                          : 'bg-slate-500/10 text-slate-400 border border-white/10'
                        }`}
                    >
                      FINALIZED: {market.resolution.toUpperCase()}
                    </div>
                  )}
                  {new Date(market.end_date) < new Date() && market.status !== 'resolved' && (
                    <div className="px-4 py-1.5 bg-orange-500/10 text-orange-400 border border-orange-500/20 rounded-full text-[10px] font-black uppercase tracking-widest animate-pulse">
                      AWAITING ORACLE
                    </div>
                  )}
                  <div className="flex items-center gap-2 text-slate-500 text-[10px] font-bold uppercase tracking-widest">
                    <Calendar className="w-4 h-4 text-purple-500/50" />
                    <span>
                      {new Date(market.end_date) < new Date() ? 'CLOSED' : 'EXPIRY'}{' '}
                      {format(new Date(market.end_date), 'MMM dd, yyyy')}
                    </span>
                  </div>
                </div>
              </div>

              <h1 className="text-4xl md:text-5xl font-black text-white mb-6 leading-tight tracking-tighter bg-gradient-to-b from-white to-slate-400 bg-clip-text text-transparent">
                {market.title}
              </h1>

              {market.description && (
                <p className="text-slate-400 text-lg leading-relaxed font-medium max-w-3xl">
                  {market.description}
                </p>
              )}

              {/* Stats */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-10">
                <div className="bg-white/[0.03] border border-white/5 rounded-3xl p-6 transition-colors hover:bg-white/[0.05]">
                  <div className="flex items-center gap-3 text-slate-500 text-[10px] font-black uppercase tracking-[0.2em] mb-3">
                    <Users className="w-4 h-4 text-blue-500/50" />
                    <span>Active Liquidity</span>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <div className="text-3xl font-mono font-black text-white">
                      {totalTraders || 0}
                    </div>
                    <span className="text-xs font-bold text-slate-600 uppercase">Participants</span>
                  </div>
                </div>

                <div className="bg-white/[0.03] border border-white/5 rounded-3xl p-6 transition-colors hover:bg-white/[0.05]">
                  <div className="text-[10px] text-slate-500 font-black uppercase tracking-[0.2em] mb-3">
                    {new Date(market.end_date) < new Date() ? 'Closure Event' : 'Time Remaining'}
                  </div>
                  {new Date(market.end_date) < new Date() ? (
                    <div className="text-2xl font-black text-red-500 uppercase tracking-tighter">
                      Market Concluded
                    </div>
                  ) : (
                    <div className="text-3xl font-mono font-black text-white">
                      {formatDistanceToNow(new Date(market.end_date))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Price / Participant Chart */}
            <div className="bg-white/[0.02] backdrop-blur-2xl rounded-[2.5rem] p-8 border border-white/5 shadow-2xl">
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-xl font-black text-white uppercase tracking-widest">
                  Live Analytics
                </h2>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                  <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Real-time Feed</span>
                </div>
              </div>
              <div className="h-[400px]">
                <MarketChart
                  transactions={transactions || []}
                  marketCreatedAt={market.created_at}
                />
              </div>
            </div>

            {/* Your Positions */}
            {userPositions && userPositions.length > 0 && (
              <div className="bg-white/[0.02] backdrop-blur-2xl rounded-[2.5rem] p-8 border border-white/5 shadow-2xl">
                <h2 className="text-xl font-black text-white uppercase tracking-widest mb-8">
                  Your Portofolio
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {userPositions.map((position) => (
                    <div
                      key={position.id}
                      className={`relative overflow-hidden p-6 rounded-3xl border transition-all duration-300 ${position.outcome === 'yes'
                        ? 'bg-purple-500/10 border-purple-500/20 hover:bg-purple-500/20'
                        : 'bg-red-500/10 border-red-500/20 hover:bg-red-500/20'
                        }`}
                    >
                      <div className="relative z-10 flex items-center justify-between">
                        <div>
                          <div
                            className={`text-[10px] font-black uppercase tracking-[0.2em] mb-2 ${position.outcome === 'yes'
                              ? 'text-purple-400'
                              : 'text-red-400'
                              }`}
                          >
                            {position.outcome.toUpperCase()} Position
                          </div>
                          <div className="text-2xl font-mono font-black text-white mt-1">
                            ${position.amount.toFixed(2)}
                          </div>
                        </div>
                        <div className={`p-3 rounded-2xl bg-white/5 ${position.outcome === 'yes' ? 'text-purple-400' : 'text-red-400'}`}>
                          <TrendingUp className="w-6 h-6" />
                        </div>
                      </div>
                      <div className={`absolute bottom-0 left-0 h-1 w-full bg-gradient-to-r ${position.outcome === 'yes' ? 'from-purple-500/0 via-purple-500 to-purple-500/0' : 'from-red-500/0 via-red-500 to-red-500/0'}`} />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Trading Panel */}
          <div className="lg:col-span-1">
            <div className="sticky top-28 transition-all duration-500">
              <TradingPanel
                market={market as Market}
                userBalance={profile?.balance || 0}
                userId={user.id}
              />
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
