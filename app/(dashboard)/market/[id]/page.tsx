import { createServerSupabaseClient } from '@/lib/supabase/server'
import { Market, Profile, PriceHistory } from '@/types'
import Navbar from '@/components/Navbar'
import MarketChart from '@/components/MarketChart'
import TradingPanel from '@/components/TradingPanel'
import { redirect } from 'next/navigation'
import { ArrowLeft, Calendar, DollarSign, Users } from 'lucide-react'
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
    <div className="min-h-screen bg-black">
      <Navbar profile={profile} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Link
          href="/markets"
          className="inline-flex items-center gap-2 text-slate-400 hover:text-white transition mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Markets</span>
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {/* Market Header */}
            <div className="bg-[rgba(20,23,25,0.4)] backdrop-blur-lg rounded-2xl p-6 border border-slate-800">
              <div className="flex items-start justify-between mb-4">
                <span
                  className={`px-3 py-1 rounded-lg text-xs font-semibold border ${getCategoryBadgeColor(
                    market.category
                  )}`}
                >
                  {market.category}
                </span>
                <div className="flex items-center gap-2">
                  {market.status === 'resolved' && market.resolution && (
                    <span
                      className={`px-3 py-1 rounded-lg text-xs font-semibold ${market.resolution === 'yes'
                        ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                        : market.resolution === 'no'
                          ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                          : 'bg-slate-500/20 text-slate-400 border border-slate-500/30'
                        }`}
                    >
                      Resolved: {market.resolution.toUpperCase()}
                    </span>
                  )}
                  {new Date(market.end_date) < new Date() && market.status !== 'resolved' && (
                    <span className="px-3 py-1 bg-orange-500/20 text-orange-400 border border-orange-500/30 rounded-lg text-xs font-semibold">
                      ENDED - Awaiting Resolution
                    </span>
                  )}
                  <div className="flex items-center gap-2 text-slate-400 text-sm">
                    <Calendar className="w-4 h-4" />
                    <span>
                      {new Date(market.end_date) < new Date() ? 'Ended' : 'Ends'}{' '}
                      {format(new Date(market.end_date), 'MMM dd, yyyy')}
                    </span>
                  </div>
                </div>
              </div>

              <h1 className="text-3xl font-bold text-white mb-4">
                {market.title}
              </h1>

              {market.description && (
                <p className="text-slate-300 text-lg leading-relaxed">
                  {market.description}
                </p>
              )}

              {/* Stats */}
              <div className="grid grid-cols-2 gap-4 mt-6">
                <div className="bg-slate-800/50 rounded-xl p-4">
                  <div className="flex items-center gap-2 text-slate-400 text-xs mb-1">
                    <Users className="w-4 h-4" />
                    <span>Traders</span>
                  </div>
                  <div className="text-2xl font-bold text-white">
                    {totalTraders || 0}
                  </div>
                </div>

                <div className="bg-slate-800/50 rounded-xl p-4">
                  <div className="text-slate-400 text-xs mb-1">
                    {new Date(market.end_date) < new Date() ? 'Ended' : 'Time Left'}
                  </div>
                  {new Date(market.end_date) < new Date() ? (
                    <div className="text-2xl font-bold text-red-400">
                      Market Closed
                    </div>
                  ) : (
                    <div className="text-2xl font-bold text-white">
                      {formatDistanceToNow(new Date(market.end_date))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Price / Participant Chart */}
            <div className="bg-[rgba(20,23,25,0.4)] backdrop-blur-lg rounded-2xl p-6 border border-slate-800">
              <h2 className="text-xl font-bold text-white mb-4">
                Market Activity
              </h2>
              <MarketChart
                transactions={transactions || []}
                marketCreatedAt={market.created_at}
              />
            </div>

            {/* Your Positions */}
            {userPositions && userPositions.length > 0 && (
              <div className="bg-[rgba(20,23,25,0.4)] backdrop-blur-lg rounded-2xl p-6 border border-slate-800">
                <h2 className="text-xl font-bold text-white mb-4">
                  Your Positions
                </h2>
                <div className="space-y-3">
                  {userPositions.map((position) => (
                    <div
                      key={position.id}
                      className={`p-4 rounded-xl border ${position.outcome === 'yes'
                        ? 'bg-purple-500/10 border-purple-500/30'
                        : 'bg-red-500/10 border-red-500/30'
                        }`}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div
                            className={`text-sm font-semibold ${position.outcome === 'yes'
                              ? 'text-purple-400'
                              : 'text-red-400'
                              }`}
                          >
                            {position.outcome.toUpperCase()}
                          </div>
                          <div className="text-slate-400 text-xs mt-1">
                            Amount: ${position.amount.toFixed(2)}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Trading Panel */}
          <div className="lg:col-span-1">
            <div className="sticky top-20">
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
