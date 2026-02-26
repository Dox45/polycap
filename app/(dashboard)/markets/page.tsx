import { createServerSupabaseClient } from '@/lib/supabase/server'
import { Market, Profile } from '@/types'
import Navbar from '@/components/Navbar'
import MarketCard from '@/components/MarketCard'
import { redirect } from 'next/navigation'
// import { Analytics } from "@vercel/analytics/next"

export const dynamic = 'force-dynamic'

export default async function MarketsPage(props: {
  searchParams: Promise<{ category?: string }>
}) {
  const searchParams = await props.searchParams
  const supabase = await createServerSupabaseClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  let profile = null
  if (user) {
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single()
    profile = data
  }

  // Fetch normal markets
  let query = supabase
    .from('markets')
    .select('*')
    .eq('status', 'active')

  if (searchParams.category && searchParams.category !== 'All') {
    query = query.eq('category', searchParams.category)
  }

  const { data: normalMarkets } = await query

  // Fetch AMM markets
  let ammQuery = supabase
    .from('tradeable_markets')
    .select('*')
  // Remove strict active filter to allow pending verification markets to show
  // .eq('status', 'active')

  if (searchParams.category && searchParams.category !== 'All') {
    ammQuery = ammQuery.eq('category', searchParams.category)
  }

  const { data: ammMarkets } = await ammQuery

  // Combine and sort
  const allMarkets = [
    ...(normalMarkets || []).map(m => ({ ...m, isAmm: false })),
    ...(ammMarkets || []).map(m => ({ ...m, isAmm: true }))
  ].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())


  return (
    <div className="min-h-screen bg-black">
      <Navbar profile={profile} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">
            Explore Markets
          </h1>
          <p className="text-slate-400 text-lg">
            Trade on outcomes in school, politics, business, and sports
          </p>
        </div>

        {/* Category Filter */}
        <CategoryFilter currentCategory={searchParams.category} />


        {/* Markets Grid */}
        {allMarkets && allMarkets.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {allMarkets.map((market) => (
              <MarketCard key={market.id} market={market as any} isAmm={market.isAmm} />
            ))}
          </div>
        ) : (

          <div className="text-center py-16">
            <div className="text-slate-500 text-lg mb-4">No markets found</div>
            <p className="text-slate-600 text-sm">
              Check back later for new prediction markets
            </p>
          </div>
        )}
      </main>
    </div>
  )
}

function CategoryFilter({ currentCategory }: { currentCategory?: string }) {
  const categories = ['All', 'School', 'Politics', 'Business', 'Entertainment', 'Sports']

  const activeCategory = currentCategory

  return (
    <div className="flex gap-3 mb-8 overflow-x-auto pb-2">
      {categories.map((category) => (
        <a
          key={category}
          href={`/markets${category !== 'All' ? `?category=${category}` : ''}`}
          className={`px-5 py-2.5 rounded-xl font-medium whitespace-nowrap transition-all ${activeCategory === category
            ? 'bg-[rgba(20,23,25,0.4)] backdrop-blur-lg text-white shadow-lg shadow-purple-500/50'
            : 'bg-[rgba(20,23,25,0.4)] backdrop-blur-lg text-slate-300 hover:bg-slate-700 border border-slate-700'
            }`}
        >
          {category}
        </a>
      ))}
    </div>
  )
}