'use client'

import { useState, useEffect } from 'react'
import { formatDistanceToNow, isPast, differenceInSeconds, differenceInMinutes, differenceInHours, differenceInDays } from 'date-fns'

interface CountdownTimerProps {
    endDate: string
}

export default function CountdownTimer({ endDate }: CountdownTimerProps) {
    const [timeLeft, setTimeLeft] = useState<string>('')
    const [isExpired, setIsExpired] = useState(false)

    useEffect(() => {
        const calculateTimeLeft = () => {
            const now = new Date()
            const end = new Date(endDate)

            if (isPast(end)) {
                setIsExpired(true)
                setTimeLeft('Ended')
                return
            }

            const totalSeconds = differenceInSeconds(end, now)
            const days = Math.floor(totalSeconds / 86400)
            const hours = Math.floor((totalSeconds % 86400) / 3600)
            const minutes = Math.floor((totalSeconds % 3600) / 60)
            const seconds = totalSeconds % 60

            if (days > 0) {
                setTimeLeft(`${days}d ${hours}h`)
            } else if (hours > 0) {
                setTimeLeft(`${hours}h ${minutes}m`)
            } else if (minutes > 0) {
                setTimeLeft(`${minutes}m ${seconds}s`)
            } else {
                setTimeLeft(`${seconds}s`)
            }
        }

        // Calculate immediately
        calculateTimeLeft()

        // Update every second
        const interval = setInterval(calculateTimeLeft, 1000)

        return () => clearInterval(interval)
    }, [endDate])

    return (
        <div className={`text-2xl font-bold ${isExpired ? 'text-red-400' : 'text-white'}`}>
            {timeLeft}
        </div>
    )
}