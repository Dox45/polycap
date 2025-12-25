import { createServerSupabaseClient } from '@/lib/supabase/server'
import { Profile } from '@/types'
import Navbar from '@/components/Navbar'
import UserCreateMarketModal from '@/components/UserCreateMarketModal'
import { redirect } from 'next/navigation'
import { Signal, TrendingUp, Users, Shield } from 'lucide-react'

export const dynamic = 'force-dynamic'

export default async function CreateMarketPage() {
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

  return (
    <div className="min-h-screen bg-[#0a0a0b] text-white selection:bg-purple-500/30 relative">


      <Navbar profile={profile} />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 relative">
        {/* Header */}
        <div className="text-center mb-16 relative">

          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-slate-400 text-[10px] font-black uppercase tracking-[0.2em] mb-6">
            <Signal className="w-3 h-3 text-purple-400" />
            <span>Market Protocol</span>
          </div>
          <h1 className="text-6xl font-black text-white tracking-tighter mb-4 bg-gradient-to-b from-white to-slate-500 bg-clip-text text-transparent">
            Initialize Universe
          </h1>
          <p className="text-slate-400 text-lg max-w-2xl mx-auto font-medium leading-relaxed">
            Architect a new prediction ecosystem. Define the boundaries, categories, and resolution protocols for the community.
          </p>
        </div>

        {/* Features / Benefits */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
          <div className="group relative p-8 rounded-[2rem] bg-[#0d0d0f] border border-white/5 hover:border-purple-500/20 transition-all duration-500 shadow-2xl overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-purple-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className="flex items-center gap-4 mb-6">
              <div className="w-12 h-12 bg-purple-600/10 border border-purple-500/20 rounded-2xl flex items-center justify-center shadow-inner group-hover:scale-110 transition-transform">
                <TrendingUp className="w-6 h-6 text-purple-400" />
              </div>
              <h3 className="text-lg font-black text-white uppercase tracking-tight">Set Terms</h3>
            </div>
            <p className="text-sm text-slate-500 font-bold leading-relaxed uppercase tracking-wide opacity-80">
              Precise resolution criteria ensure immutable market outcomes and trader confidence.
            </p>
          </div>

          <div className="group relative p-8 rounded-[2rem] bg-[#0d0d0f] border border-white/5 hover:border-blue-500/20 transition-all duration-500 shadow-2xl overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className="flex items-center gap-4 mb-6">
              <div className="w-12 h-12 bg-blue-600/10 border border-blue-500/20 rounded-2xl flex items-center justify-center shadow-inner group-hover:scale-110 transition-transform">
                <Users className="w-6 h-6 text-blue-400" />
              </div>
              <h3 className="text-lg font-black text-white uppercase tracking-tight">Hot Swap</h3>
            </div>
            <p className="text-sm text-slate-500 font-bold leading-relaxed uppercase tracking-wide opacity-80">
              Approved markets trigger immediate liquidity pooling and real-time status tracking.
            </p>
          </div>

          <div className="group relative p-8 rounded-[2rem] bg-[#0d0d0f] border border-white/5 hover:border-green-500/20 transition-all duration-500 shadow-2xl overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-green-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className="flex items-center gap-4 mb-6">
              <div className="w-12 h-12 bg-green-600/10 border border-green-500/20 rounded-2xl flex items-center justify-center shadow-inner group-hover:scale-110 transition-transform">
                <Shield className="w-6 h-6 text-green-400" />
              </div>
              <h3 className="text-lg font-black text-white uppercase tracking-tight">Integrity</h3>
            </div>
            <p className="text-sm text-slate-500 font-bold leading-relaxed uppercase tracking-wide opacity-80">
              Low-barrier entry fees maintain high-signal proposals and system-wide security.
            </p>
          </div>
        </div>

        {/* Main CTA Section */}
        <div className="relative group bg-[#0d0d0f] border border-white/10 rounded-[2.5rem] p-12 mb-16 shadow-2xl text-center">


          <h2 className="text-3xl font-black text-white mb-4 uppercase tracking-tighter">Ready to Deploy?</h2>
          <div className="mb-8 font-mono text-sm text-slate-400 bg-[#111114] border border-white/5 rounded-2xl px-6 py-3 inline-flex items-center gap-3">
            <span className="text-blue-500 font-black tracking-widest uppercase text-[10px]">Protocol Fee:</span>
            {/* <span className="text-white font-black">$1.00 USDT</span> */}
            <div className="w-px h-4 bg-white/10 mx-1" />
            <span className={`font-black ${profile?.balance! >= 1 ? 'text-green-500' : 'text-red-500'}`}>
              {profile?.balance! >= 1 ? 'LIQUIDITY SUFFICIENT' : `INSUFFICIENT ($${(1 - profile?.balance!).toFixed(2)} REQUIRED)`}
            </span>
          </div>

          <div className="max-w-xs mx-auto">
            <UserCreateMarketModal userId={user.id} userBalance={profile?.balance || 0} />
          </div>
        </div>

        {/* Guidelines & Ethics */}
        <div className="bg-[#0d0d0f]/40 rounded-[2.5rem] border border-white/5 p-12 shadow-2xl">
          <h2 className="text-2xl font-black text-white mb-10 tracking-tight uppercase border-b border-white/5 pb-6">Directives & Logic</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
            <div>
              <h3 className="text-[10px] font-black text-purple-400 uppercase tracking-[0.3em] mb-6">Validation Criteria</h3>
              <ul className="space-y-4">
                {[
                  'Atomic Precision: Clear "True/False" binary logic',
                  'Factual Anchors: Verifiable resolution sources',
                  'Minimum Lifespan: >168 hours (7 active cycles)',
                  'High Fidelity: Meaningful signal for prediction'
                ].map((item, idx) => (
                  <li key={idx} className="flex items-center gap-4 text-slate-400 font-bold text-sm uppercase tracking-tight">
                    <div className="w-5 h-5 rounded-lg bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400 text-xs">✓</div>
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-[10px] font-black text-red-400 uppercase tracking-[0.3em] mb-6">Terminal Faults</h3>
              <ul className="space-y-4">
                {[
                  'Protocol Duplication: Overlapping market logic',
                  'Incalculable States: Subjective outcomes',
                  'Security Violations: Harmful or toxic content',
                  'Logical Drift: Vague or ambiguous definitions'
                ].map((item, idx) => (
                  <li key={idx} className="flex items-center gap-4 text-slate-400 font-bold text-sm uppercase tracking-tight opacity-80">
                    <div className="w-5 h-5 rounded-lg bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400 text-xs">✗</div>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="mt-12 pt-8 border-t border-white/5">
            <div className="bg-[#111114] border border-white/5 rounded-2xl p-6 flex flex-col md:flex-row items-center gap-6">
              <div className="w-12 h-12 bg-white/5 rounded-2xl flex items-center justify-center text-slate-400 border border-white/10">
                <Shield className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-xs font-black text-white mb-1 uppercase tracking-widest">Protocol Integrity Fee</h4>
                <p className="text-[11px] text-slate-500 font-bold uppercase tracking-wider leading-relaxed">
                  The $1 allocation ensures system-wide signal quality. Approved universes typically resolve to active status within 60-120 minutes of archival review.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}