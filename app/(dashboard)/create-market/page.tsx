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
    <div className="min-h-screen bg-black">
      <Navbar profile={profile} />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 relative isolate">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex justify-center mb-4">
            <div className="w-16 h-16 bg-black rounded-2xl flex items-center justify-center">
              <Signal className="w-8 h-8 text-white" />
            </div>
          </div>
          <h1 className="text-4xl font-bold text-white mb-3">
            Create a Market
          </h1>
          <p className="text-slate-400 text-lg max-w-2xl mx-auto">
            Propose a new prediction market for the PolyCap community. Set the
            topic, category, and resolution criteria. Help the community explore
            new trading opportunities.
          </p>
        </div>

        {/* Features */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12 ">
          <div className="bg-[rgba(20,23,25,0.4)] backdrop-blur-lg rounded-2xl p-6 border border-slate-800">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-purple-500/20 rounded-xl flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-purple-400" />
              </div>
              <h3 className="font-semibold text-white">Set Your Terms</h3>
            </div>
            <p className="text-sm text-slate-400">
              Define clear resolution criteria so traders know exactly what they're predicting on.
            </p>
          </div>

          <div className="bg-[rgba(20,23,25,0.4)] backdrop-blur-lg rounded-2xl p-6 border border-slate-800">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-blue-500/20 rounded-xl flex items-center justify-center">
                <Users className="w-5 h-5 text-blue-400" />
              </div>
              <h3 className="font-semibold text-white">Trade Instantly</h3>
            </div>
            <p className="text-sm text-slate-400">
              Once approved, traders immediately start predicting on your market and price discovery begins.
            </p>
          </div>

          <div className="bg-[rgba(20,23,25,0.4)] backdrop-blur-lg rounded-2xl p-6 border border-slate-800">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-green-500/20 rounded-xl flex items-center justify-center">
                <Shield className="w-5 h-5 text-green-400" />
              </div>
              <h3 className="font-semibold text-white">Quality Assured</h3>
            </div>
            <p className="text-sm text-slate-400">
              A small fee ensures quality proposals and helps maintain market integrity.
            </p>
          </div>
        </div>

        {/* Main CTA */}
        {/* <div className="bg-[rgba(20,23,25,0.4)] backdrop-blur-lg border border-black rounded-2xl p-8 mb-12"> */}
        <div className="relative z-10 bg-[rgba(20,23,25,0.4)] backdrop-blur-lg border border-black rounded-2xl p-8 mb-12">

          <div className="text-center">
            <h2 className="text-2xl font-bold text-white mb-4">Ready to create?</h2>
            <p className="text-slate-400 mb-6 max-w-xl mx-auto">
              Your market creation fee is ${profile?.balance! >= 1 ? '1 (you have enough balance)' : `1 (you need $${(1 - profile?.balance!).toFixed(2)} more)`}
            </p>
            <UserCreateMarketModal userId={user.id} userBalance={profile?.balance || 0} />
          </div>
        </div>

        {/* Guidelines */}
        <div className="bg-black rounded-2xl p-8 border border-slate-800">
          {/* <div className="relative z-10 bg-black border border-black rounded-2xl p-8 mb-12"> */}

          <h2 className="text-2xl font-bold text-white mb-6">Market Guidelines</h2>

          <div className="space-y-6">
            <div>
              <h3 className="font-semibold text-white mb-2">What makes a good market?</h3>
              <ul className="space-y-2 text-slate-400 text-sm">
                <li className="flex items-start gap-2">
                  <span className="text-purple-400 mt-1">✓</span>
                  <span>Clear and specific question - avoid ambiguity</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-purple-400 mt-1">✓</span>
                  <span>Well-defined resolution criteria - explain how you'll determine YES/NO</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-purple-400 mt-1">✓</span>
                  <span>Reasonable timeframe - minimum 7 days for trading</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-purple-400 mt-1">✓</span>
                  <span>Relevant to traders - meaningful prediction opportunities</span>
                </li>
              </ul>
            </div>

            <div className="border-t border-slate-700 pt-6">
              <h3 className="font-semibold text-white mb-2">What will get your market rejected?</h3>
              <ul className="space-y-2 text-slate-400 text-sm">
                <li className="flex items-start gap-2">
                  <span className="text-red-400 mt-1">✗</span>
                  <span>Duplicate of existing markets</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-red-400 mt-1">✗</span>
                  <span>Impossible to verify or resolve</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-red-400 mt-1">✗</span>
                  <span>Offensive or harmful content</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-red-400 mt-1">✗</span>
                  <span>Vague or overly ambiguous wording</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-red-400 mt-1">✗</span>
                  <span>Too short timeframe (less than 7 days)</span>
                </li>
              </ul>
            </div>

            <div className="border-t border-slate-700 pt-6">
              <h3 className="font-semibold text-white mb-2">About the $1 fee</h3>
              <p className="text-slate-400 text-sm">
                The market creation fee ensures quality submissions and maintains the integrity of our platform.
                It helps us moderate markets and prevent spam. If your market meets our guidelines, it will be live within a few minutes.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}