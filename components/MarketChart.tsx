// 'use client'

// import { PriceHistory } from '@/types'
// import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts'
// import { format } from 'date-fns'

// interface MarketChartProps {
//   priceHistory: PriceHistory[]
//   currentYesPrice: number
//   currentNoPrice: number
// }

// export default function MarketChart({
//   priceHistory,
//   currentYesPrice,
//   currentNoPrice,
// }: MarketChartProps) {
//   // Add current price to history if we have history data
//   const chartData = priceHistory.length > 0 
//     ? [
//         ...priceHistory.map((item) => ({
//           timestamp: new Date(item.timestamp).getTime(),
//           displayTime: format(new Date(item.timestamp), 'MMM dd HH:mm'),
//           yes: item.yes_price * 100,
//           no: item.no_price * 100,
//         })),
//         {
//           timestamp: Date.now(),
//           displayTime: 'Now',
//           yes: currentYesPrice * 100,
//           no: currentNoPrice * 100,
//         },
//       ]
//     : [
//         {
//           timestamp: Date.now() - 3600000,
//           displayTime: '1h ago',
//           yes: currentYesPrice * 100,
//           no: currentNoPrice * 100,
//         },
//         {
//           timestamp: Date.now(),
//           displayTime: 'Now',
//           yes: currentYesPrice * 100,
//           no: currentNoPrice * 100,
//         },
//       ]

//   const CustomTooltip = ({ active, payload }: any) => {
//     if (active && payload && payload.length) {
//       return (
//         <div className="bg-slate-800 border border-slate-700 rounded-lg p-3 shadow-xl">
//           <p className="text-slate-400 text-xs mb-2">{payload[0].payload.displayTime}</p>
//           <div className="space-y-1">
//             <div className="flex items-center gap-2">
//               <div className="w-3 h-3 bg-purple-500 rounded-full"></div>
//               <span className="text-white text-sm font-medium">
//                 Yes: {payload[0].value.toFixed(1)}¢
//               </span>
//             </div>
//             <div className="flex items-center gap-2">
//               <div className="w-3 h-3 bg-red-500 rounded-full"></div>
//               <span className="text-white text-sm font-medium">
//                 No: {payload[1].value.toFixed(1)}¢
//               </span>
//             </div>
//           </div>
//         </div>
//       )
//     }
//     return null
//   }

//   return (
//     <div className="w-full">
//       <ResponsiveContainer width="100%" height={400}>
//         <LineChart data={chartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
//           <defs>
//             <linearGradient id="colorYes" x1="0" y1="0" x2="0" y2="1">
//               <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.3} />
//               <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0} />
//             </linearGradient>
//             <linearGradient id="colorNo" x1="0" y1="0" x2="0" y2="1">
//               <stop offset="5%" stopColor="#EF4444" stopOpacity={0.3} />
//               <stop offset="95%" stopColor="#EF4444" stopOpacity={0} />
//             </linearGradient>
//           </defs>
//           <XAxis
//             dataKey="displayTime"
//             stroke="#64748B"
//             style={{ fontSize: '12px' }}
//             tickLine={false}
//           />
//           <YAxis
//             stroke="#64748B"
//             style={{ fontSize: '12px' }}
//             tickLine={false}
//             domain={[0, 100]}
//             tickFormatter={(value) => `${value}¢`}
//           />
//           <Tooltip content={<CustomTooltip />} />
//           <Legend
//             wrapperStyle={{
//               paddingTop: '20px',
//               fontSize: '14px',
//             }}
//             iconType="circle"
//           />
//           <Line
//             type="monotone"
//             dataKey="yes"
//             stroke="#8B5CF6"
//             strokeWidth={3}
//             dot={false}
//             name="Yes"
//             fillOpacity={1}
//             fill="url(#colorYes)"
//           />
//           <Line
//             type="monotone"
//             dataKey="no"
//             stroke="#EF4444"
//             strokeWidth={3}
//             dot={false}
//             name="No"
//             fillOpacity={1}
//             fill="url(#colorNo)"
//           />
//         </LineChart>
//       </ResponsiveContainer>

//       <div className="mt-6 grid grid-cols-2 gap-4">
//         <div className="bg-purple-500/10 border border-purple-500/30 rounded-xl p-4">
//           <div className="text-sm text-purple-400 mb-1">Current Yes Price</div>
//           <div className="text-3xl font-bold text-white">
//             {Math.round(currentYesPrice * 100)}¢
//           </div>
//           <div className="text-xs text-purple-300 mt-1">
//             {Math.round(currentYesPrice * 100)}% probability
//           </div>
//         </div>

//         <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4">
//           <div className="text-sm text-red-400 mb-1">Current No Price</div>
//           <div className="text-3xl font-bold text-white">
//             {Math.round(currentNoPrice * 100)}¢
//           </div>
//           <div className="text-xs text-red-300 mt-1">
//             {Math.round(currentNoPrice * 100)}% probability
//           </div>
//         </div>
//       </div>
//     </div>
//   )
// }

'use client'

import { PriceHistory } from '@/types'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import { format } from 'date-fns'

interface MarketChartProps {
  priceHistory: PriceHistory[]
  totalYes: number
  totalNo: number
}

export default function MarketChart({
  priceHistory,
  totalYes,
  totalNo,
}: MarketChartProps) {
  // Prepare chart data based on cumulative yes/no staked
  const chartData = priceHistory.length > 0
    ? [
      ...priceHistory.map((item) => ({
        timestamp: new Date(item.timestamp).getTime(),
        displayTime: format(new Date(item.timestamp), 'MMM dd HH:mm'),
        yes: item.total_yes,
        no: item.total_no,
      })),
      {
        timestamp: Date.now(),
        displayTime: 'Now',
        yes: totalYes,
        no: totalNo,
      },
    ]
    : [
      {
        timestamp: Date.now() - 3600000,
        displayTime: '1h ago',
        yes: totalYes,
        no: totalNo,
      },
      {
        timestamp: Date.now(),
        displayTime: 'Now',
        yes: totalYes,
        no: totalNo,
      },
    ]

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-slate-800 border border-slate-700 rounded-lg p-3 shadow-xl">
          <p className="text-slate-400 text-xs mb-2">{payload[0].payload.displayTime}</p>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-purple-500 rounded-full"></div>
              <span className="text-white text-sm font-medium">
                Yes: {payload[0].value} staked
              </span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-red-500 rounded-full"></div>
              <span className="text-white text-sm font-medium">
                No: {payload[1].value} staked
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
            style={{ fontSize: '12px' }}
            tickLine={false}
          />
          <YAxis
            stroke="#64748B"
            style={{ fontSize: '12px' }}
            tickLine={false}
            domain={[0, Math.max(totalYes, totalNo) * 1.2]}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend
            wrapperStyle={{
              paddingTop: '20px',
              fontSize: '14px',
            }}
            iconType="circle"
          />
          <Line
            type="monotone"
            dataKey="yes"
            stroke="#8B5CF6"
            strokeWidth={3}
            dot={false}
            name="Yes Staked"
            fillOpacity={1}
            fill="url(#colorYes)"
          />
          <Line
            type="monotone"
            dataKey="no"
            stroke="#EF4444"
            strokeWidth={3}
            dot={false}
            name="No Staked"
            fillOpacity={1}
            fill="url(#colorNo)"
          />
        </LineChart>
      </ResponsiveContainer>

      {/* Summary Cards */}
      <div className="mt-6 grid grid-cols-2 gap-4">
        <div className="bg-purple-500/10 border border-purple-500/30 rounded-xl p-4">
          <div className="text-sm text-purple-400 mb-1">Total Yes Staked</div>
          <div className="text-3xl font-bold text-white">{totalYes}</div>
        </div>

        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4">
          <div className="text-sm text-red-400 mb-1">Total No Staked</div>
          <div className="text-3xl font-bold text-white">{totalNo}</div>
        </div>
      </div>
    </div>
  )
}
