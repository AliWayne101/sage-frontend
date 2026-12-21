import { formatCompactTradeWindow } from '@/utils';
import { Clock } from 'lucide-react';
import React from 'react'


interface TradeTimeWindowProps {
    openTime?: string | Date | null;
    closeTime?: string | Date | null;
}

const TradeTimeWindow: React.FC<TradeTimeWindowProps> = ({ openTime, closeTime }) => {
    const win = formatCompactTradeWindow(openTime, closeTime);

    return (
        <div
            className="inline-flex flex-col gap-0.5 min-w-[112px] font-mono leading-tight cursor-default"
            title={win.tooltip}
        >
            {/* Top quiet row: compact date + duration */}
            <div className="flex items-center justify-between gap-2 text-[10px]">
                <span className="text-zinc-500 whitespace-nowrap">{win.dateLabel}</span>
                <span
                    className={`inline-flex items-center gap-0.5 whitespace-nowrap tabular-nums ${win.isOpen ? 'text-emerald-400' : 'text-blue-400'
                        }`}
                >
                    <Clock className="w-2.5 h-2.5 shrink-0 opacity-80" />
                    <span>{win.duration}</span>
                </span>
            </div>

            {/* Bottom compact timeline: open clock -> close clock */}
            <div className="flex items-center gap-1.5 text-[11px] tabular-nums whitespace-nowrap">
                <span className="text-zinc-300">{win.openClock}</span>
                <span className="flex-1 flex items-center min-w-[16px]" aria-hidden="true">
                    <span className="h-px flex-1 bg-zinc-700" />
                    <span className="w-1 h-1 border-t border-r border-zinc-500 rotate-45 -ml-1" />
                </span>
                <span className={win.isOpen ? 'text-emerald-400 font-medium' : 'text-zinc-200'}>
                    {win.closeClock}
                </span>
            </div>
        </div>
    );
}

export default TradeTimeWindow