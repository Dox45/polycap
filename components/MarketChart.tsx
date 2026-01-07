'use client'

import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import { format } from 'date-fns'

interface Transaction {
  created_at: string
  outcome: 'yes' | 'no'
}

interface MarketChartProps {
  transactions: Transaction[]
  marketCreatedAt: string
}

export default function MarketChart({
  transactions,
  marketCreatedAt,
}: MarketChartProps) {
  // Build time series data showing cumulative trader counts
  const buildChartData = () => {
    if (transactions.length === 0) {
      // No transactions yet - show empty state
      return [
        {
          timestamp: new Date(marketCreatedAt).getTime(),
          displayTime: 'Start',
          yesCount: 0,
          noCount: 0,
        },
        {
          timestamp: Date.now(),
          displayTime: 'Now',
          yesCount: 0,
          noCount: 0,
        },
      ]
    }

    let yesCount = 0
    let noCount = 0
    const dataPoints = []

    // Add market start point
    dataPoints.push({
      timestamp: new Date(marketCreatedAt).getTime(),
      displayTime: format(new Date(marketCreatedAt), 'MMM dd HH:mm'),
      yesCount: 0,
      noCount: 0,
    })

    // Add a point for each transaction showing cumulative counts
    transactions.forEach((tx) => {
      if (tx.outcome === 'yes') {
        yesCount++
      } else {
        noCount++
      }

      dataPoints.push({
        timestamp: new Date(tx.created_at).getTime(),
        displayTime: format(new Date(tx.created_at), 'MMM dd HH:mm'),
        yesCount,
        noCount,
      })
    })

    return dataPoints
  }

  const chartData = buildChartData()
  const maxCount = Math.max(
    ...chartData.map((d) => Math.max(d.yesCount, d.noCount)),
    1
  )

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-slate-800 border border-slate-700 rounded-lg p-3 shadow-xl">
          <p className="text-slate-400 text-xs mb-2">{payload[0].payload.displayTime}</p>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-purple-500 rounded-full"></div>
              <span className="text-white text-sm font-medium">
                Yes: {payload[0].value} traders
              </span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-red-500 rounded-full"></div>
              <span className="text-white text-sm font-medium">
                No: {payload[1].value} traders
              </span>
            </div>
          </div>
        </div>
      )
    }
    return null
  }

  return (
    <div className="w-full">
      <ResponsiveContainer width="100%" height={400}>
        <LineChart data={chartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
          <defs>
            <linearGradient id="colorYes" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="colorNo" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#EF4444" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#EF4444" stopOpacity={0} />
            </linearGradient>
          </defs>
          <XAxis
            dataKey="displayTime"
            stroke="#64748B"
            style={{ fontSize: '10px' }}
            tickLine={false}
            minTickGap={20}
          />
          <YAxis
            stroke="#64748B"
            style={{ fontSize: '10px' }}
            tickLine={false}
            domain={[0, maxCount * 1.2]}
            allowDecimals={false}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend
            wrapperStyle={{
              paddingTop: '20px',
              fontSize: '10px',
            }}
            iconType="circle"
          />
          <Line
            type="monotone"
            dataKey="yesCount"
            stroke="#8B5CF6"
            strokeWidth={3}
            dot={false}
            name="Yes Traders"
            fillOpacity={1}
            fill="url(#colorYes)"
          />
          <Line
            type="monotone"
            dataKey="noCount"
            stroke="#EF4444"
            strokeWidth={3}
            dot={false}
            name="No Traders"
            fillOpacity={1}
            fill="url(#colorNo)"
          />
        </LineChart>
      </ResponsiveContainer>

    </div>
  )
}
