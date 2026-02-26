import { createClient } from '@supabase/supabase-js'
import dotenv from 'dotenv'
dotenv.config()

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

async function check() {
  const { data, error } = await supabase.rpc('get_policies', { table_name: 'tradeable_markets' })
  console.log('Policies for tradeable_markets:', data || error)
  
  // Alternative: try to select as anon
  const anonSupabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
  const { data: anonData, error: anonError } = await anonSupabase.from('tradeable_markets').select('*').limit(1)
  console.log('Anon access to tradeable_markets:', anonData ? 'Success' : 'Failure', anonError)
}

check()
