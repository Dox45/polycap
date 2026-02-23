'use client'

import { useState, useEffect } from 'react'
import {
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    BarChart,
    Bar,
    ComposedChart
} from 'recharts'

interface Candle {
    time: number;
    open: number;
    high: number;
    low: number;
    close: number;
    volume: number;
}

interface AmmTradingChartProps {
    marketId: string;
}

export default function AmmTradingChart({ marketId }: AmmTradingChartProps) {
    const [data, setData] = useState<Candle[]>([])
    const [loading, setLoading] = useState(true)
    const [interval, setChartInterval] = useState('1h')

    useEffect(() => {
        const fetchCandles = async () => {
            try {
                const res = await fetch(`/api/amm/${marketId}/candles?interval=${interval}`)
                const candles = await res.json()
                setData(candles)
            } catch (err) {
                console.error('Failed to fetch candles:', err)
            } finally {
                setLoading(false)
            }
        }

        fetchCandles()
        const timer = setInterval(() => fetchCandles(), 30000) // Refresh every 30s
        return () => clearInterval(timer)
    }, [marketId, interval])

    if (loading) {
        return (
            <div className="w-full h-[400px] bg-white/5 animate-pulse rounded-3xl flex items-center justify-center">
                <span className="text-white/20 font-black uppercase tracking-widest">Loading Chart...</span>
            </div>
        )
    }

    return (
        <div className="bg-slate-900/50 backdrop-blur-xl border border-white/10 rounded-3xl p-6 h-[400px] flex flex-col">
            <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-bold text-white">Price History (₦)</h3>
                <div className="flex bg-slate-800/50 p-1 rounded-xl">
                    {['1m', '5m', '15m', '1h', '1d'].map((i) => (
                        <button
                            key={i}
                            onClick={() => setChartInterval(i)}
                            className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase transition-all ${interval === i ? 'bg-white text-black' : 'text-white/40 hover:text-white'
                                }`}
                        >
                            {i}
                        </button>
                    ))}
                </div>
            </div>

            <div className="flex-1 min-h-0">
                <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={data}>
                        <defs>
                            <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3} />
                                <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
                        <XAxis
                            dataKey="time"
                            hide
                            domain={['auto', 'auto']}
                            type="number"
                        />
                        <YAxis
                            orientation="right"
                            stroke="#ffffff20"
                            fontSize={10}
                            fontWeight="bold"
                            tickFormatter={(v) => `₦${v}`}
                            domain={[0, 100]}
                        />
                        <Tooltip
                            contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #ffffff10', borderRadius: '12px' }}
                            labelStyle={{ display: 'none' }}
                            itemStyle={{ color: '#fff', fontSize: '12px', fontWeight: 'bold' }}
                            formatter={(value: any) => [`₦${Number(value).toFixed(2)}`, 'Price']}
                        />
                        <Area
                            type="monotone"
                            dataKey="close"
                            stroke="#8b5cf6"
                            strokeWidth={3}
                            fillOpacity={1}
                            fill="url(#colorPrice)"
                            animationDuration={1500}
                        />
                        <Bar
                            dataKey="volume"
                            fill="#ffffff10"
                            radius={[4, 4, 0, 0]}
                            yAxisId={0}
                        />
                    </ComposedChart>
                </ResponsiveContainer>
            </div>
        </div>
    )
}
