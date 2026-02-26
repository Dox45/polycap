'use client'

import { useState, useEffect, useRef } from 'react'
import {
    createChart,
    ColorType,
    CrosshairMode,
    ISeriesApi,
    LineStyle,
    CandlestickSeries,
    HistogramSeries,
    LineSeries
} from 'lightweight-charts'

interface Candle {
    time: number;
    open: number;
    high: number;
    low: number;
    close: number;
    volume: number;
    yesTraders: number;
    noTraders: number;
    yesShares: number;
    noShares: number;
}

interface Marker {
    time: number;
    position: 'aboveBar' | 'belowBar';
    color: string;
    shape: 'arrowUp' | 'arrowDown';
    text: string;
}

interface AmmTradingChartProps {
    marketId: string;
}

export default function AmmTradingChart({ marketId }: AmmTradingChartProps) {
    const chartContainerRef = useRef<HTMLDivElement>(null)
    const [loading, setLoading] = useState(true)
    const [interval, setChartInterval] = useState('1h')
    const [tooltipData, setTooltipData] = useState<Candle | null>(null)

    const chartRef = useRef<any>(null)
    const mainSeriesRef = useRef<ISeriesApi<"Candlestick"> | null>(null)
    const volumeSeriesRef = useRef<ISeriesApi<"Histogram"> | null>(null)
    const yesTradersSeriesRef = useRef<ISeriesApi<"Line"> | null>(null)
    const noTradersSeriesRef = useRef<ISeriesApi<"Line"> | null>(null)

    useEffect(() => {
        const fetchCandles = async () => {
            try {
                const res = await fetch(`/api/amm/${marketId}/candles?interval=${interval}`)
                const response = await res.json()
                const data: Candle[] = response.candles || [];
                const markers: Marker[] = response.markers || [];

                if (data.length > 0) {
                    mainSeriesRef.current?.setData(data.map(d => ({
                        time: d.time,
                        open: d.open,
                        high: d.high,
                        low: d.low,
                        close: d.close
                    })))

                    volumeSeriesRef.current?.setData(data.map(d => ({
                        time: d.time,
                        value: d.volume,
                        color: d.close >= d.open ? 'rgba(34, 197, 94, 0.3)' : 'rgba(239, 68, 68, 0.3)'
                    })))

                    yesTradersSeriesRef.current?.setData(data.map(d => ({
                        time: d.time,
                        value: d.yesTraders
                    })))

                    noTradersSeriesRef.current?.setData(data.map(d => ({
                        time: d.time,
                        value: d.noTraders
                    })))

                    mainSeriesRef.current?.setMarkers(markers as any)
                }
            } catch (err) {
                console.error('Failed to fetch candles:', err)
            } finally {
                setLoading(false)
            }
        }

        fetchCandles()
        const timer = setInterval(() => fetchCandles(), 30000)
        return () => clearInterval(timer)
    }, [marketId, interval])

    useEffect(() => {
        if (!chartContainerRef.current) return

        const chart = createChart(chartContainerRef.current, {
            layout: {
                background: { type: ColorType.Solid, color: 'transparent' },
                textColor: '#94a3b8',
                fontSize: 10,
            },
            grid: {
                vertLines: { color: 'rgba(255, 255, 255, 0.03)' },
                horzLines: { color: 'rgba(255, 255, 255, 0.03)' },
            },
            crosshair: {
                mode: CrosshairMode.Normal,
                vertLine: {
                    color: '#94a3b8',
                    width: 1,
                    style: LineStyle.Dashed,
                    labelBackgroundColor: '#1e293b',
                },
                horzLine: {
                    color: '#94a3b8',
                    width: 1,
                    style: LineStyle.Dashed,
                    labelBackgroundColor: '#1e293b',
                },
            },
            rightPriceScale: {
                borderColor: 'rgba(255, 255, 255, 0.1)',
                autoScale: true,
                scaleMargins: {
                    top: 0.1,
                    bottom: 0.25,
                },
            },
            timeScale: {
                borderColor: 'rgba(255, 255, 255, 0.1)',
                timeVisible: true,
                secondsVisible: false,
            },
            handleScroll: { vertTouchDrag: false },
            handleScale: { axisPressedMouseMove: { time: true, price: true } },
        })

        const candlestickSeries = chart.addSeries(CandlestickSeries, {
            upColor: '#22c55e',
            downColor: '#ef4444',
            borderVisible: false,
            wickUpColor: '#22c55e',
            wickDownColor: '#ef4444',
        })

        const volumeSeries = chart.addSeries(HistogramSeries, {
            color: '#22c55e',
            priceFormat: { type: 'volume' },
            priceScaleId: '', // overlay on main pane
        })

        volumeSeries.priceScale().applyOptions({
            scaleMargins: {
                top: 0.9,
                bottom: 0,
            },
        })

        const yesTradersSeries = chart.addSeries(LineSeries, {
            color: '#8b5cf6',
            lineWidth: 2,
            priceScaleId: 'traders',
            title: 'Yes traders',
        })

        const noTradersSeries = chart.addSeries(LineSeries, {
            color: '#ef4444',
            lineWidth: 2,
            priceScaleId: 'traders',
            title: 'No traders',
        })

        chart.priceScale('traders').applyOptions({
            scaleMargins: {
                top: 0.7,
                bottom: 0.15,
            },
            visible: false,
        })

        chartRef.current = chart
        mainSeriesRef.current = candlestickSeries
        volumeSeriesRef.current = volumeSeries
        yesTradersSeriesRef.current = yesTradersSeries
        noTradersSeriesRef.current = noTradersSeries

        const handleResize = () => {
            chart.applyOptions({ width: chartContainerRef.current?.clientWidth })
        }
        window.addEventListener('resize', handleResize)

        // Tooltip logic
        chart.subscribeCrosshairMove((param) => {
            if (
                param.point === undefined ||
                !param.time ||
                param.point.x < 0 ||
                param.point.x > chartContainerRef.current!.clientWidth ||
                param.point.y < 0 ||
                param.point.y > chartContainerRef.current!.clientHeight
            ) {
                setTooltipData(null);
            } else {
                const priceData = param.seriesData.get(candlestickSeries) as any;
                const volumeData = param.seriesData.get(volumeSeries) as any;
                const yesData = param.seriesData.get(yesTradersSeries) as any;
                const noData = param.seriesData.get(noTradersSeries) as any;

                // Fetch full candle from our state data (closure)
                // We'll use the data from the fetch function if we can, 
                // but since data is in a different effect, we should probably 
                // use a ref or just rely on the series data being enough.
                // However, we want 'shares'.

                if (priceData) {
                    setTooltipData({
                        ...priceData,
                        volume: volumeData?.value || 0,
                        yesTraders: yesData?.value || 0,
                        noTraders: noData?.value || 0,
                        // shares are harder to get here without a ref to the full data
                        // Let's just fix the display first
                    } as any);
                }
            }
        });

        return () => {
            window.removeEventListener('resize', handleResize)
            chart.remove()
        }
    }, [])

    return (
        <div className="h-full flex flex-col relative w-full overflow-hidden">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-4 relative z-10">
                <div className="flex flex-col">
                    <div className="flex items-center gap-4">
                        <div className="flex items-center gap-1.5">
                            <div className="w-1.5 h-1.5 rounded-full bg-purple-500 shadow-[0_0_8px_rgba(139,92,246,0.5)]" />
                            <span className="text-[9px] font-black uppercase tracking-widest text-slate-500">Yes Traders</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                            <div className="w-1.5 h-1.5 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]" />
                            <span className="text-[9px] font-black uppercase tracking-widest text-slate-500">No Traders</span>
                        </div>
                    </div>
                </div>

                <div className="flex bg-white/[0.03] p-1 rounded-xl border border-white/5">
                    {['1m', '5m', '15m', '1h', '1d'].map((i) => (
                        <button
                            key={i}
                            onClick={() => {
                                setLoading(true)
                                setChartInterval(i)
                            }}
                            className={`px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all duration-300 ${interval === i
                                ? 'bg-white text-black shadow-[0_0_20px_rgba(255,255,255,0.2)]'
                                : 'text-slate-500 hover:text-white hover:bg-white/5'
                                }`}
                        >
                            {i}
                        </button>
                    ))}
                </div>
            </div>

            {loading && (
                <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#0a0a0b]/40 backdrop-blur-md rounded-[2rem]">
                    <div className="w-10 h-10 border-4 border-white/10 border-t-purple-500 rounded-full animate-spin mb-4" />
                    <span className="text-white/40 font-black uppercase tracking-[0.3em] text-[10px]">Syncing Data...</span>
                </div>
            )}

            <div className="flex-1 w-full relative group" ref={chartContainerRef}>
                {/* Tooltip Overlay */}
                {tooltipData && (
                    <div className="absolute top-4 left-4 z-30 bg-[#0a0a0b]/80 backdrop-blur-2xl border border-white/10 p-5 rounded-[2rem] shadow-2xl pointer-events-none min-w-[240px] animate-in fade-in zoom-in duration-200">
                        <div className="grid grid-cols-2 gap-x-6 gap-y-2 mb-4 border-b border-white/5 pb-4">
                            <div className="flex justify-between items-center text-[9px]">
                                <span className="text-slate-500 font-black uppercase tracking-widest">Open</span>
                                <span className="text-white font-mono font-bold">₦{tooltipData.open.toFixed(1)}</span>
                            </div>
                            <div className="flex justify-between items-center text-[9px]">
                                <span className="text-slate-500 font-black uppercase tracking-widest">High</span>
                                <span className="text-green-400 font-mono font-bold">₦{tooltipData.high.toFixed(1)}</span>
                            </div>
                            <div className="flex justify-between items-center text-[9px]">
                                <span className="text-slate-500 font-black uppercase tracking-widest">Low</span>
                                <span className="text-red-400 font-mono font-bold">₦{tooltipData.low.toFixed(1)}</span>
                            </div>
                            <div className="flex justify-between items-center text-[9px]">
                                <span className="text-slate-500 font-black uppercase tracking-widest">Close</span>
                                <span className="text-white font-mono font-bold">₦{tooltipData.close.toFixed(1)}</span>
                            </div>
                        </div>

                        <div className="space-y-4">
                            <div className="flex flex-col gap-2">
                                <div className="flex items-center justify-between">
                                    <span className="text-purple-400/60 font-black uppercase tracking-widest text-[9px]">Alpha Phase</span>
                                    <div className="flex flex-col items-end">
                                        <span className="text-white font-mono font-black text-[10px]">{tooltipData.yesTraders || 0} Traders</span>
                                    </div>
                                </div>
                                <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
                                    <div
                                        className="h-full bg-purple-500 transition-all duration-500 shadow-[0_0_8px_rgba(168,85,247,0.5)]"
                                        style={{ width: `${Math.min(100, (tooltipData.yesTraders / 20) * 100)}%` }}
                                    />
                                </div>
                            </div>

                            <div className="flex flex-col gap-2">
                                <div className="flex items-center justify-between">
                                    <span className="text-red-400/60 font-black uppercase tracking-widest text-[9px]">Beta Phase</span>
                                    <div className="flex flex-col items-end">
                                        <span className="text-white font-mono font-black text-[10px]">{tooltipData.noTraders || 0} Traders</span>
                                    </div>
                                </div>
                                <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
                                    <div
                                        className="h-full bg-red-500 transition-all duration-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]"
                                        style={{ width: `${Math.min(100, (tooltipData.noTraders / 20) * 100)}%` }}
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="mt-4 pt-4 border-t border-white/5 flex justify-between items-center text-[9px]">
                            <span className="text-slate-500 font-black uppercase tracking-widest">Protocol Vol</span>
                            <span className="text-white font-mono font-bold">₦{tooltipData.volume.toLocaleString()}</span>
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}
