'use client'

import React, { useState } from 'react'

interface TooltipProps {
    content: string
    children: React.ReactNode
}

export default function Tooltip({ content, children }: TooltipProps) {
    const [isVisible, setIsVisible] = useState(false)

    return (
        <div
            className="relative inline-block"
            onMouseEnter={() => setIsVisible(true)}
            onMouseLeave={() => setIsVisible(false)}
            onFocus={() => setIsVisible(true)}
            onBlur={() => setIsVisible(false)}
        >
            {children}
            {isVisible && (
                <div className="absolute z-50 w-64 px-3 py-2 text-sm text-white bg-slate-900 border border-slate-700 rounded-lg shadow-xl -top-2 left-1/2 -translate-x-1/2 -translate-y-full mb-2 animate-in fade-in zoom-in-95 duration-200">
                    {content}
                    <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 rotate-45 w-2 h-2 bg-slate-900 border-r border-b border-slate-700"></div>
                </div>
            )}
        </div>
    )
}
