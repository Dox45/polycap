import { createClient } from '@supabase/supabase-js'
import dotenv from 'dotenv'
dotenv.config()

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

async function check() {
  const { data: normal, count: normalCount } = await supabase.from('markets').select('*', { count: 'exact' })
  const { data: amm, count: ammCount } = await supabase.from('tradeable_markets').select('*', { count: 'exact' })
  
  console.log('Normal markets count:', normalCount)
  if (normal) console.log('Normal statuses:', [...new Set(normal.map(m => m.status))])
  
  console.log('AMM markets count:', ammCount)
  if (amm) console.log('AMM statuses:', [...new Set(amm.map(m => m.status))])
}

check()
