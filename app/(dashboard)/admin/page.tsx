import { createServerSupabaseClient } from '@/lib/supabase/server'
import { Market, Profile } from '@/types'
import Navbar from '@/components/Navbar'
import CreateMarketForm from '@/components/CreateMarketForm'
import MarketsList from '@/components/MarketsList'
import { redirect } from 'next/navigation'
import { Users, TrendingUp, DollarSign, BarChart3 } from 'lucide-react'

export const dynamic = 'force-dynamic'

export default async function AdminPage() {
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

  if (!profile?.is_admin) {
    redirect('/markets')
  }

  // Fetch all markets
  const { data: markets } = await supabase
    .from('markets')
    .select('*')
    .order('created_at', { ascending: false })

  // Get stats
  const { count: totalMarkets } = await supabase
    .from('markets')
    .select('*', { count: 'exact', head: true })

  const { count: activeMarkets } = await supabase
    .from('markets')
    .select('*', { count: 'exact', head: true })
    .eq('status', 'active')

  const { count: totalUsers } = await supabase
    .from('profiles')
    .select('*', { count: 'exact', head: true })

  const { data: volumeData } = await supabase
    .from('markets')
    .select('total_volume')

  const totalVolume = volumeData?.reduce(
    (sum, m) => sum + (m.total_volume || 0),
    0
  )

  return (
    <div className="min-h-screen bg-slate-950">
      <Navbar profile={profile} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h2 className="text-4xl font-bold text-white mb-2">PolyPanel</h2>
          <p className="text-slate-400 text-lg">
            Manage markets and monitor platform activity
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-gradient-to-br from-purple-500/10 to-purple-600/5 border border-purple-500/30 rounded-2xl p-6">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-purple-500/20 rounded-xl flex items-center justify-center">
                <BarChart3 className="w-5 h-5 text-purple-400" />
              </div>
              <div className="text-sm text-purple-400 font-medium">
                Total Markets
              </div>
            </div>
            <div className="text-3xl font-bold text-white">
              {totalMarkets || 0}
            </div>
            <div className="text-xs text-slate-400 mt-1">
              {activeMarkets || 0} active
            </div>
          </div>

          <div className="bg-gradient-to-br from-blue-500/10 to-blue-600/5 border border-blue-500/30 rounded-2xl p-6">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-blue-500/20 rounded-xl flex items-center justify-center">
                <Users className="w-5 h-5 text-blue-400" />
              </div>
              <div className="text-sm text-blue-400 font-medium">
                Total Users
              </div>
            </div>
            <div className="text-3xl font-bold text-white">
              {totalUsers || 0}
            </div>
            <div className="text-xs text-slate-400 mt-1">Registered</div>
          </div>

          <div className="bg-gradient-to-br from-green-500/10 to-green-600/5 border border-green-500/30 rounded-2xl p-6">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-green-500/20 rounded-xl flex items-center justify-center">
                <DollarSign className="w-5 h-5 text-green-400" />
              </div>
              <div className="text-sm text-green-400 font-medium">
                Total Volume
              </div>
            </div>
            <div className="text-3xl font-bold text-white">
              ${totalVolume?.toLocaleString() || 0}
            </div>
            <div className="text-xs text-slate-400 mt-1">All time</div>
          </div>

          <div className="bg-gradient-to-br from-orange-500/10 to-orange-600/5 border border-orange-500/30 rounded-2xl p-6">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-orange-500/20 rounded-xl flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-orange-400" />
              </div>
              <div className="text-sm text-orange-400 font-medium">
                Avg. Volume
              </div>
            </div>
            <div className="text-3xl font-bold text-white">
              $
              {totalMarkets && totalVolume
                ? (totalVolume / totalMarkets).toLocaleString(undefined, {
                    maximumFractionDigits: 0,
                  })
                : 0}
            </div>
            <div className="text-xs text-slate-400 mt-1">Per market</div>
          </div>
        </div>

        {/* Create Market Form */}
        <div className="mb-8">
          <CreateMarketForm userId={user.id} />
        </div>

        {/* Markets List */}
        <MarketsList markets={(markets as Market[]) || []} />
      </main>
    </div>
  )
}