"use client"
import React, { Activity, useState } from 'react'
import { AlertTriangle, ArrowLeft, Bot, Calendar, Check, ChevronDown, ChevronUp, Clock, DollarSign, Filter, Layers, PieChartIcon, Radio, RefreshCw, ShieldCheck, TrendingDown, TrendingUp, Users } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { getIsoDateOffset } from '@/section/UserProfile';
import { formatCurrency } from '@/utils';
import CustomLineChart from '@/components/CustomLineChart';
import CustomBarChart from '@/components/CustomBarChart';
import CustomPieChart from '@/components/CustomPieChart';

type DatePreset = 'today' | 'yesterday' | 'weekly' | '30d' | 'all' | 'custom';

const PerformancePage = () => {
    const [loading, setLoading] = useState(false);
    const [botPickerOpen, setBotPickerOpen] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [selectedBotIDs, setSelectedBotIDs] = useState<string[]>([]);
    const [targetDates, setTargetDates] = useState({
        from: getIsoDateOffset(0),
        to: getIsoDateOffset(0)
    });
    const router = useRouter();

    const selectedBotsLabel =
        selectedBotIDs.length === 0
            ? `All Fleet Bots (${data?.availableBots.length || 6})`
            : selectedBotIDs.length === 1
                ? selectedBotIDs[0]
                : `${selectedBotIDs.length} Bots Selected`;

    return (
        <div className="min-h-screen bg-[#09090b] text-zinc-100 flex flex-col font-sans">
            {/* Header Bar */}
            <header className="sticky top-0 z-30 bg-[#0c0c0e]/95 backdrop-blur border-b border-[#27272a] px-3 sm:px-4 lg:px-8 py-2.5 sm:py-3.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                    <button
                        onClick={() => router.push('/dashboard')}
                        className="p-1.5 sm:px-2.5 sm:py-1.5 rounded bg-zinc-900 border border-[#27272a] hover:bg-zinc-800 text-zinc-300 transition-colors flex items-center gap-1.5 text-xs font-mono shrink-0 cursor-pointer"
                    >
                        <ArrowLeft className="w-4 h-4 shrink-0" />
                        <span className="hidden sm:inline">Back to Dashboard</span>
                        <span className="sm:hidden">Back</span>
                    </button>
                    <div className="h-4 w-px bg-zinc-800 hidden sm:block" />
                    <div className="min-w-0">
                        <div className="flex items-center gap-2">
                            <h1 className="text-xs sm:text-sm font-semibold tracking-tight text-white font-mono truncate">
                                Fleet Performance Analytics
                            </h1>
                            <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider bg-purple-950/80 text-purple-300 border border-purple-800/80">
                                <ShieldCheck className="w-3 h-3 text-purple-400" />
                                Super User
                            </span>
                        </div>
                        <p className="text-[11px] text-zinc-400 font-mono hidden md:block">
                            Trade-derived reinvestment, cumulative profit, Sage revenue share & live heartbeat exposure
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                    <button
                        onClick={() => router.push('/fleet')}
                        className="px-2.5 py-1.5 rounded bg-zinc-900 hover:bg-zinc-800 border border-[#27272a] text-zinc-300 text-xs font-mono hidden sm:flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                        <Bot className="w-3.5 h-3.5 text-purple-400" />
                        <span>Fleet Manager</span>
                    </button>
                    {/* <button
                        onClick={handleExportCsv}
                        disabled={!data || data.trades.length === 0}
                        className="px-2.5 py-1.5 rounded bg-zinc-900 hover:bg-zinc-800 border border-[#27272a] text-zinc-300 text-xs font-mono flex items-center gap-1.5 transition-colors disabled:opacity-40 cursor-pointer"
                    >
                        <Download className="w-3.5 h-3.5 text-blue-400" />
                        <span className="hidden sm:inline">Export CSV</span>
                    </button> */}
                    <button
                        onClick={fetchAnalytics}
                        disabled={loading}
                        className="px-2.5 py-1.5 rounded bg-zinc-900 hover:bg-zinc-800 border border-[#27272a] text-zinc-300 text-xs font-mono flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                        <RefreshCw className={`w-3.5 h-3.5 text-emerald-400 ${loading ? 'animate-spin' : ''}`} />
                        <span className="hidden sm:inline">Sync</span>
                    </button>
                </div>
            </header>

            <main className="flex-1 p-3.5 sm:p-6 lg:p-8 max-w-[1720px] w-full mx-auto space-y-4 sm:space-y-6">
                {error && (
                    <div className="p-3 rounded-lg bg-rose-950/40 border border-rose-800/70 text-rose-300 text-xs font-mono flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>{error}</span>
                    </div>
                )}

                {/* Filter & Parameter Control Panel */}
                <section className="bg-[#121214] border border-[#27272a] rounded-lg p-3.5 sm:p-4 space-y-3.5">
                    <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
                        {/* Date Presets */}
                        <div className="flex flex-wrap items-center gap-1.5 font-mono text-xs">
                            <div className="flex items-center gap-1.5 text-zinc-400 mr-1.5">
                                <Calendar className="w-3.5 h-3.5 text-purple-400" />
                                <span className="uppercase text-[10.5px] font-semibold">Period:</span>
                            </div>
                            {(
                                [
                                    { id: 'today', label: 'Today' },
                                    { id: 'yesterday', label: 'Yesterday' },
                                    { id: 'weekly', label: 'Weekly (7D)' },
                                    { id: '30d', label: '30 Days' },
                                    { id: 'all', label: 'All Time' },
                                ] as Array<{ id: DatePreset; label: string }>
                            ).map((preset) => (
                                <button
                                    key={preset.id}
                                    type="button"
                                    onClick={() => handleSelectPreset(preset.id)}
                                    className={`px-2.5 py-1.5 rounded border transition-colors cursor-pointer ${activePreset === preset.id
                                        ? 'bg-purple-600 border-purple-500 text-white font-semibold shadow-sm shadow-purple-900/40'
                                        : 'bg-[#09090b] border-[#27272a] text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/60'
                                        }`}
                                >
                                    {preset.label}
                                </button>
                            ))}
                        </div>

                        {/* Custom From -> To Form */}
                        <form onSubmit={handleApplyCustomRange} className="flex flex-wrap items-center gap-2 font-mono text-xs">
                            <div className="flex items-center gap-1.5 bg-[#09090b] border border-[#27272a] rounded px-2 py-1">
                                <span className="text-[10px] text-zinc-500 uppercase">From</span>
                                <input
                                    type="date"
                                    value={targetDates.from}
                                    onChange={(e) => setTargetDates({ ...targetDates, from: e.target.value })}
                                    className="bg-transparent text-zinc-200 text-xs outline-none [color-scheme:dark]"
                                />
                            </div>
                            <span className="text-zinc-600">→</span>
                            <div className="flex items-center gap-1.5 bg-[#09090b] border border-[#27272a] rounded px-2 py-1">
                                <span className="text-[10px] text-zinc-500 uppercase">To</span>
                                <input
                                    type="date"
                                    value={targetDates.to}
                                    onChange={(e) => setTargetDates({ ...targetDates, to: e.target.value })}
                                    className="bg-transparent text-zinc-200 text-xs outline-none [color-scheme:dark]"
                                />
                            </div>
                            <button
                                type="submit"
                                className="px-3 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-100 font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                            >
                                <Filter className="w-3 h-3 text-purple-400" />
                                <span>Apply</span>
                            </button>
                        </form>
                    </div>

                    {/* Bot / User Multi-Select + Sage Fee Rate */}
                    <div className="pt-3 border-t border-[#27272a]/80 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                        {/* Multi-Bot Selector */}
                        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                            <div className="flex items-center gap-1.5 text-zinc-400 mr-1">
                                <Users className="w-3.5 h-3.5 text-blue-400" />
                                <span className="uppercase text-[10.5px] font-semibold">Scope:</span>
                            </div>

                            {/* Dropdown Trigger */}
                            <div className="relative">
                                <button
                                    type="button"
                                    onClick={() => setBotPickerOpen((v) => !v)}
                                    className="px-2.5 py-1.5 rounded bg-[#09090b] border border-[#27272a] hover:border-purple-500/70 text-zinc-200 flex items-center gap-2 transition-colors cursor-pointer"
                                >
                                    <span className="font-semibold text-purple-300">{selectedBotsLabel}</span>
                                    {botPickerOpen ? (
                                        <ChevronUp className="w-3.5 h-3.5 text-zinc-400" />
                                    ) : (
                                        <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
                                    )}
                                </button>

                                {botPickerOpen && (
                                    <div className="absolute left-0 mt-1.5 w-72 bg-[#121214] border border-[#27272a] rounded-lg shadow-2xl z-40 p-2 space-y-1">
                                        <button
                                            type="button"
                                            onClick={handleSelectAllBots}
                                            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded text-xs transition-colors cursor-pointer ${selectedBotIDs.length === 0
                                                ? 'bg-purple-950/70 text-purple-200 border border-purple-700/70'
                                                : 'hover:bg-zinc-800/70 text-zinc-300'
                                                }`}
                                        >
                                            <span className="font-semibold">All Bots / Users</span>
                                            {selectedBotIDs.length === 0 && <Check className="w-3.5 h-3.5 text-purple-400" />}
                                        </button>
                                        <div className="h-px bg-zinc-800 my-1" />
                                        <div className="max-h-56 overflow-y-auto space-y-0.5">
                                            {(data?.availableBots || []).map((bot) => {
                                                const checked =
                                                    selectedBotIDs.length === 0 || selectedBotIDs.includes(bot.botID);
                                                return (
                                                    <button
                                                        key={bot.botID}
                                                        type="button"
                                                        onClick={() => toggleBotSelection(bot.botID)}
                                                        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded text-left text-[11px] transition-colors cursor-pointer ${selectedBotIDs.includes(bot.botID)
                                                            ? 'bg-purple-950/50 text-zinc-100 border border-purple-800/60'
                                                            : 'hover:bg-zinc-800/60 text-zinc-300 border border-transparent'
                                                            }`}
                                                    >
                                                        <div className="min-w-0">
                                                            <div className="flex items-center gap-1.5">
                                                                <span className="font-bold text-zinc-100">{bot.botID}</span>
                                                                <span className="text-zinc-400 truncate">{bot.name}</span>
                                                            </div>
                                                            <div className="text-[10px] text-zinc-500 flex items-center gap-1.5">
                                                                <span>{bot.symbol}</span>
                                                                <span>•</span>
                                                                <span className={bot.demo ? 'text-amber-400' : 'text-emerald-400'}>
                                                                    {bot.demo ? 'DEMO' : 'LIVE'}
                                                                </span>
                                                                {bot.activeTradesCount > 0 && (
                                                                    <>
                                                                        <span>•</span>
                                                                        <span className="text-blue-400">{bot.activeTradesCount} open</span>
                                                                    </>
                                                                )}
                                                            </div>
                                                        </div>
                                                        <span
                                                            className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${checked
                                                                ? 'bg-purple-600 border-purple-500 text-white'
                                                                : 'bg-[#09090b] border-zinc-700'
                                                                }`}
                                                        >
                                                            {checked && <Check className="w-3 h-3" />}
                                                        </span>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                        <div className="pt-1 border-t border-zinc-800 flex justify-end">
                                            <button
                                                type="button"
                                                onClick={() => setBotPickerOpen(false)}
                                                className="px-2.5 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-[10.5px] cursor-pointer"
                                            >
                                                Done
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Quick Toggle Chips */}
                            <button
                                type="button"
                                onClick={handleSelectAllBots}
                                className={`px-2 py-1 rounded text-[11px] border transition-colors cursor-pointer ${selectedBotIDs.length === 0
                                    ? 'bg-purple-950/70 border-purple-700 text-purple-200 font-semibold'
                                    : 'bg-[#09090b] border-[#27272a] text-zinc-400 hover:text-zinc-200'
                                    }`}
                            >
                                ALL
                            </button>
                            {(data?.availableBots || []).map((bot) => {
                                const isExplicit = selectedBotIDs.includes(bot.botID);
                                return (
                                    <button
                                        key={bot.botID}
                                        type="button"
                                        onClick={() => toggleBotSelection(bot.botID)}
                                        className={`px-2 py-1 rounded text-[11px] border transition-colors flex items-center gap-1 cursor-pointer ${isExplicit
                                            ? 'bg-blue-950/70 border-blue-600 text-blue-200 font-semibold'
                                            : 'bg-[#09090b] border-[#27272a] text-zinc-400 hover:text-zinc-200'
                                            }`}
                                        title={`${bot.name} (${bot.role}) — Click to toggle`}
                                    >
                                        <span>{bot.botID}</span>
                                        {bot.activeTradesCount > 0 && (
                                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                                        )}
                                    </button>
                                );
                            })}
                        </div>

                    </div>
                </section>

                {/* Primary KPI Metrics Grid */}
                <section className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-2.5 sm:gap-4 font-mono">
                    {/* 1. Invested / Reinvested */}
                    <div className="bg-[#121214] border border-[#27272a] rounded-lg p-3.5 space-y-1.5">
                        <div className="flex items-center justify-between text-[10.5px] uppercase text-zinc-400">
                            <span>Invested / Reinvested</span>
                            <Layers className="w-3.5 h-3.5 text-sky-400" />
                        </div>
                        <div className="text-lg sm:text-xl font-bold text-sky-400 tabular-nums">
                            {formatCurrency(summary?.totalInvestedMargin ?? 0, 2)}<small> USDT</small>
                        </div>
                        {/* <div className="text-[10px] text-zinc-500 flex items-center justify-between gap-1">
                            <span>Vol: ${formatCurrency((summary?.totalNotionalVolume ?? 0) / 1000, 1)}k</span>
                            <span className="text-sky-300/90 font-semibold">
                                {(summary?.reinvestmentMultiple ?? 0).toFixed(2)}x cap
                            </span>
                        </div> */}
                    </div>

                    {/* 2. Cumulative Net Profit */}
                    <div className="bg-[#121214] border border-[#27272a] rounded-lg p-3.5 space-y-1.5">
                        <div className="flex items-center justify-between text-[10.5px] uppercase text-zinc-400">
                            <span>Cumulative Profit</span>
                            {(summary?.totalNetProfit ?? 0) >= 0 ? (
                                <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                                <TrendingDown className="w-3.5 h-3.5 text-rose-400" />
                            )}
                        </div>
                        <div
                            className={`text-lg sm:text-xl font-bold tabular-nums ${(summary?.totalNetProfit ?? 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'
                                }`}
                        >
                            {(summary?.totalNetProfit ?? 0) >= 0 ? '+' : ''}${formatCurrency(summary?.totalNetProfit ?? 0, 2)}
                        </div>
                        <div className="text-[10px] text-zinc-500 flex items-center justify-between gap-1">
                            <span>Gross: ${formatCurrency(summary?.totalGrossProfit ?? 0, 0)}</span>
                            <span>Comm: -${formatCurrency(summary?.totalCommission ?? 0, 2)}</span>
                        </div>
                    </div>

                    {/* 3. Sage Fee Gathered (40% default) */}
                    <div className="bg-[#121214] border border-purple-800/60 rounded-lg p-3.5 space-y-1.5 shadow-sm shadow-purple-950/30">
                        <div className="flex items-center justify-between text-[10.5px] uppercase text-purple-300">
                            <span>Sage Fee ({feeRatePercent}%)</span>
                            <DollarSign className="w-3.5 h-3.5 text-purple-400" />
                        </div>
                        <div className="text-lg sm:text-xl font-bold text-purple-300 tabular-nums">
                            ${formatCurrency(summary?.totalSageFee ?? 0, 2)}
                        </div>
                        {/* <div className="text-[10px] text-zinc-500 flex items-center justify-between gap-1">
                            <span>Users Keep: ${formatCurrency(summary?.operatorNetAfterFee ?? 0, 0)}</span>
                            <span className="text-purple-400/90" title="Sum of serviceFee stored on trades">
                                DB: ${formatCurrency(summary?.totalRecordedServiceFee ?? 0, 0)}
                            </span>
                        </div> */}
                    </div>

                    {/* 4. Active Trade Invested (Heartbeat) */}
                    <div className="bg-[#121214] border border-[#27272a] rounded-lg p-3.5 space-y-1.5">
                        <div className="flex items-center justify-between text-[10.5px] uppercase text-zinc-400">
                            <span>Active Invested Now</span>
                            <Radio className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
                        </div>
                        <div className="text-lg sm:text-xl font-bold text-amber-300 tabular-nums">
                            {formatCurrency(summary?.activeInvestedMargin ?? 0, 2)}<small> USDT</small>
                        </div>
                        <div className="text-[10px] text-zinc-500 flex items-center justify-between gap-1">
                            <span>{summary?.activeTradesCount ?? 0} open trades</span>
                            <span>{summary?.activeBotsInTrade ?? 0} bots live</span>
                        </div>
                    </div>

                    {/* 5. Cumulative Active Trade PnL */}
                    <div className="bg-[#121214] border border-[#27272a] rounded-lg p-3.5 space-y-1.5">
                        <div className="flex items-center justify-between text-[10.5px] uppercase text-zinc-400">
                            <span>Active Trade PnL</span>
                            <Activity className="w-3.5 h-3.5 text-emerald-400" />
                        </div>
                        <div
                            className={`text-lg sm:text-xl font-bold tabular-nums ${(summary?.activeUnrealizedPnl ?? 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'
                                }`}
                        >
                            {(summary?.activeUnrealizedPnl ?? 0) >= 0 ? '+' : ''}${formatCurrency(summary?.activeUnrealizedPnl ?? 0, 2)}
                        </div>
                        <div className="text-[10px] text-zinc-500 flex items-center justify-between gap-1">
                            <span>Notional: ${formatCurrency((summary?.activeNotional ?? 0) / 1000, 1)}k</span>
                            <span className="text-emerald-400/90">Live HB</span>
                        </div>
                    </div>

                    {/* 6. Win Rate & Risk */}
                    <div className="bg-[#121214] border border-[#27272a] rounded-lg p-3.5 space-y-1.5">
                        <div className="flex items-center justify-between text-[10.5px] uppercase text-zinc-400">
                            <span>Win Rate / PF</span>
                            <Clock className="w-3.5 h-3.5 text-zinc-400" />
                        </div>
                        <div className="flex items-baseline gap-2">
                            <span className="text-lg sm:text-xl font-bold text-zinc-100 tabular-nums">
                                {(summary?.winRate ?? 0).toFixed(1)}%
                            </span>
                            <span className="text-[11px] font-semibold text-emerald-400">
                                PF {(summary?.profitFactor ?? 0).toFixed(2)}
                            </span>
                        </div>
                        <div className="text-[10px] text-zinc-500 flex items-center justify-between gap-1">
                            <span>{summary?.totalTrades ?? 0} trades</span>
                            <span>Avg {formatDurationMinutes(summary?.avgHoldMinutes ?? 0)}</span>
                        </div>
                    </div>
                </section>

                {/* Reused Chart Suite: Row 1 (Cumulative Profit & Fee Curves) */}
                <section className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                    <CustomLineChart
                        title="Cumulative Net Profit Curve"
                        description="Running trading net profit (gross minus exchange commissions) across selected bots"
                        overviewTitle="Net Profit:"
                        overviewData={`${(summary?.totalNetProfit ?? 0) >= 0 ? '+' : ''}$${formatCurrency(summary?.totalNetProfit ?? 0, 2)}`}
                        data={cumulativeProfitCurve}
                        valueLabel="Cumulative Net Profit"
                        valueFormatter={(val) => `${val >= 0 ? '+' : ''}$${formatCurrency(val, 2)}`}
                        color={(summary?.totalNetProfit ?? 0) >= 0 ? '#10b981' : '#f43f5e'}
                        gradientId="superCumulativeNet"
                    />

                    <CustomLineChart
                        title={`Cumulative Sage Fee Revenue (${feeRatePercent}%)`}
                        description={`Running platform fee earnings modeled at ${feeRatePercent}% of cumulative net profit`}
                        overviewTitle="Sage Fee:"
                        overviewData={`$${formatCurrency(summary?.totalSageFee ?? 0, 2)}`}
                        data={cumulativeFeeCurve}
                        valueLabel={`Sage Fee (${feeRatePercent}%)`}
                        valueFormatter={(val) => `$${formatCurrency(val, 2)}`}
                        color="#a855f7"
                        gradientId="superCumulativeFee"
                    />
                </section>

                {/* Reused Chart Suite: Row 2 (Daily Bar Chart + Distribution Pie Chart) */}
                <section className="grid grid-cols-1 xl:grid-cols-12 gap-4">
                    <div className="xl:col-span-7">
                        <CustomBarChart
                            title="Daily Performance Breakdown"
                            description="Compare daily net profit, Sage fee revenue, reinvested margin, and notional volume"
                            data={barChartData}
                            metrics={barChartMetrics}
                            defaultMetric="netProfit"
                            xDataKey="day"
                            valueFormatter={(v) => `$${formatCurrency(v, 0)}`}
                            overviewTitle={(key) => {
                                if (key === 'sageFee') return `Total Fee (${feeRatePercent}%):`;
                                if (key === 'investedMargin') return 'Total Reinvested:';
                                if (key === 'notional') return 'Total Volume:';
                                return 'Net Total:';
                            }}
                            overviewData={(key) => {
                                if (key === 'sageFee') return `$${formatCurrency(summary?.totalSageFee ?? 0, 2)}`;
                                if (key === 'investedMargin') return `$${formatCurrency(summary?.totalInvestedMargin ?? 0, 2)}`;
                                if (key === 'notional') return `$${formatCurrency(summary?.totalNotionalVolume ?? 0, 0)}`;
                                const n = summary?.totalNetProfit ?? 0;
                                return `${n >= 0 ? '+' : ''}$${formatCurrency(n, 2)}`;
                            }}
                            cellColor={(val, _entry, key) => {
                                if (key === 'netProfit') return val >= 0 ? '#10b981' : '#f43f5e';
                                if (key === 'sageFee') return '#a855f7';
                                if (key === 'investedMargin') return '#38bdf8';
                                return '#fbbf24';
                            }}
                            emptyMessage="No closed trades inside the selected date window"
                        />
                    </div>

                    <div className="xl:col-span-5 flex flex-col gap-2">
                        {/* Compact dimension & metric selector bar directly above reused CustomPieChart */}
                        <div className="flex flex-wrap items-center justify-between gap-2 bg-[#121214] border border-[#27272a] rounded-lg px-3 py-2 font-mono text-[11px]">
                            <div className="flex items-center gap-1">
                                <PieChartIcon className="w-3.5 h-3.5 text-purple-400 mr-1" />
                                {(['bot', 'symbol', 'reason'] as const).map((dim) => (
                                    <button
                                        key={dim}
                                        type="button"
                                        onClick={() => setPieDimension(dim)}
                                        className={`px-2 py-0.5 rounded capitalize cursor-pointer ${pieDimension === dim
                                            ? 'bg-purple-600 text-white font-semibold'
                                            : 'bg-[#09090b] text-zinc-400 hover:text-zinc-200 border border-[#27272a]'
                                            }`}
                                    >
                                        {dim === 'reason' ? 'Exit' : dim}
                                    </button>
                                ))}
                            </div>
                            <div className="flex items-center gap-1">
                                {(
                                    [
                                        { key: 'fee', label: 'Fee' },
                                        { key: 'profit', label: 'Profit' },
                                        { key: 'invested', label: 'Margin' },
                                    ] as const
                                ).map((m) => (
                                    <button
                                        key={m.key}
                                        type="button"
                                        onClick={() => setPieMetric(m.key)}
                                        className={`px-2 py-0.5 rounded cursor-pointer ${pieMetric === m.key
                                            ? 'bg-zinc-700 text-white font-semibold'
                                            : 'bg-[#09090b] text-zinc-400 hover:text-zinc-200 border border-[#27272a]'
                                            }`}
                                    >
                                        {m.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="flex-1">
                            <CustomPieChart
                                title={`Share by ${pieDimension === 'bot' ? 'Bot / User' : pieDimension === 'symbol' ? 'Trading Pair' : 'Exit Reason'}`}
                                description={`Contribution to ${pieMetric === 'fee' ? `Sage Fee (${feeRatePercent}%)` : pieMetric === 'profit' ? 'Positive Net Profit' : 'Reinvested Margin'}`}
                                overviewTitle="Total:"
                                overviewData={`$${formatCurrency(pieTotal, 2)}`}
                                data={pieData}
                                centerLabel={pieMetric === 'fee' ? 'Fee Pool' : pieMetric === 'profit' ? 'Net Pool' : 'Margin'}
                                centerValue={`$${formatCurrency(pieTotal, 0)}`}
                            />
                        </div>
                    </div>
                </section>

                {/* Deep Execution & Risk Analytics Strip */}
                <section className="grid grid-cols-1 md:grid-cols-3 gap-4 font-mono">
                    {/* Long vs Short Split */}
                    <div className="bg-[#121214] border border-[#27272a] rounded-lg p-4 space-y-3">
                        <h3 className="text-xs uppercase tracking-wider font-semibold text-zinc-300 border-b border-[#27272a] pb-2">
                            Long vs Short Breakdown
                        </h3>
                        {(['long', 'short'] as const).map((dir) => {
                            const stat = data?.sideBreakdown?.[dir];
                            const isLong = dir === 'long';
                            const total = summary?.totalTrades || 1;
                            const widthPct = Math.round(((stat?.tradesCount ?? 0) / total) * 100);
                            return (
                                <div key={dir} className="space-y-1.5">
                                    <div className="flex items-center justify-between text-xs">
                                        <span className={`font-bold ${isLong ? 'text-emerald-400' : 'text-rose-400'}`}>
                                            {isLong ? 'LONG' : 'SHORT'} ({stat?.tradesCount ?? 0})
                                        </span>
                                        <span className="text-zinc-400">
                                            Win: <span className="text-zinc-100 font-semibold">{(stat?.winRate ?? 0).toFixed(1)}%</span>
                                        </span>
                                        <span
                                            className={`font-bold ${(stat?.netProfit ?? 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'
                                                }`}
                                        >
                                            {(stat?.netProfit ?? 0) >= 0 ? '+' : ''}${formatCurrency(stat?.netProfit ?? 0, 2)}
                                        </span>
                                    </div>
                                    <div className="h-1.5 w-full rounded-full bg-zinc-900 overflow-hidden">
                                        <div
                                            className={`h-full rounded-full ${isLong ? 'bg-emerald-500' : 'bg-rose-500'}`}
                                            style={{ width: `${widthPct}%` }}
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* Risk & Trade Quality */}
                    <div className="bg-[#121214] border border-[#27272a] rounded-lg p-4 space-y-2.5">
                        <h3 className="text-xs uppercase tracking-wider font-semibold text-zinc-300 border-b border-[#27272a] pb-2">
                            Risk & Trade Quality
                        </h3>
                        <div className="grid grid-cols-2 gap-2 text-xs">
                            <div className="bg-[#09090b] border border-zinc-800/80 rounded p-2">
                                <span className="text-[10px] text-zinc-500 block">Avg Win</span>
                                <span className="text-emerald-400 font-bold">+${formatCurrency(summary?.avgWin ?? 0, 2)}</span>
                            </div>
                            <div className="bg-[#09090b] border border-zinc-800/80 rounded p-2">
                                <span className="text-[10px] text-zinc-500 block">Avg Loss</span>
                                <span className="text-rose-400 font-bold">-${formatCurrency(Math.abs(summary?.avgLoss ?? 0), 2)}</span>
                            </div>
                            <div className="bg-[#09090b] border border-zinc-800/80 rounded p-2">
                                <span className="text-[10px] text-zinc-500 block">Avg Max Adverse</span>
                                <span className="text-amber-400 font-bold">{(summary?.avgMaxAdversePercent ?? 0).toFixed(2)}%</span>
                            </div>
                            <div className="bg-[#09090b] border border-zinc-800/80 rounded p-2">
                                <span className="text-[10px] text-zinc-500 block">Worst Adverse</span>
                                <span className="text-rose-400 font-bold">{(summary?.worstMaxAdversePercent ?? 0).toFixed(2)}%</span>
                            </div>
                        </div>
                    </div>

                    {/* Top Trading Pairs */}
                    <div className="bg-[#121214] border border-[#27272a] rounded-lg p-4 space-y-2.5">
                        <h3 className="text-xs uppercase tracking-wider font-semibold text-zinc-300 border-b border-[#27272a] pb-2">
                            Pair Performance Snapshot
                        </h3>
                        <div className="space-y-1.5 max-h-[124px] overflow-y-auto pr-1">
                            {(data?.symbolBreakdown || []).length === 0 ? (
                                <p className="text-xs text-zinc-500 py-4 text-center">No pair data in range</p>
                            ) : (
                                (data?.symbolBreakdown || []).map((sym) => (
                                    <div
                                        key={sym.label}
                                        className="flex items-center justify-between text-xs bg-[#09090b] border border-zinc-800/80 rounded px-2.5 py-1.5"
                                    >
                                        <div className="flex items-center gap-2">
                                            <span className="font-bold text-zinc-100">{sym.label}</span>
                                            <span className="text-[10px] text-zinc-500">{sym.tradesCount}t</span>
                                        </div>
                                        <span className="text-[10.5px] text-zinc-400">{sym.winRate.toFixed(0)}% W</span>
                                        <span
                                            className={`font-bold ${sym.netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}
                                        >
                                            {sym.netProfit >= 0 ? '+' : ''}${formatCurrency(sym.netProfit, 2)}
                                        </span>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </section>

                {/* Live Heartbeat Active Trades Monitor */}
                <section className="bg-[#121214] border border-[#27272a] rounded-lg p-4 sm:p-5 space-y-3.5 font-mono">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#27272a] pb-3">
                        <div className="flex items-center gap-2">
                            <Radio className="w-4 h-4 text-emerald-400 animate-pulse shrink-0" />
                            <div>
                                <h2 className="text-xs uppercase tracking-wider font-semibold text-zinc-200">
                                    Live Heartbeat — Active Trades Exposure
                                </h2>
                                <p className="text-[11px] text-zinc-500">
                                    Real-time open positions reported via each bot's heartbeat stream ({summary?.onlineBotsCount ?? 0}/{sortedBots.length} bots online)
                                </p>
                            </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-xs bg-[#09090b] border border-[#27272a] rounded px-3 py-1.5">
                            <div>
                                <span className="text-zinc-500 mr-1">Active Invested:</span>
                                <span className="font-bold text-amber-300">
                                    ${formatCurrency(summary?.activeInvestedMargin ?? 0, 2)}
                                </span>
                            </div>
                            <div className="h-3.5 w-px bg-zinc-800" />
                            <div>
                                <span className="text-zinc-500 mr-1">Cumulative Active PnL:</span>
                                <span
                                    className={`font-bold ${(summary?.activeUnrealizedPnl ?? 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'
                                        }`}
                                >
                                    {(summary?.activeUnrealizedPnl ?? 0) >= 0 ? '+' : ''}${formatCurrency(summary?.activeUnrealizedPnl ?? 0, 2)}
                                </span>
                            </div>
                        </div>
                    </div>

                    {activeHeartbeatRows.length === 0 ? (
                        <div className="p-6 text-center text-xs text-zinc-500 bg-[#09090b] border border-zinc-800/80 rounded">
                            No active open positions reported in heartbeat for the selected bots.
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                            {activeHeartbeatRows.map(({ bot, position }) => {
                                const isLong = position.side === 0;
                                const priceDec = position.entryPrice < 5 ? 4 : position.entryPrice < 100 ? 3 : 2;
                                return (
                                    <div
                                        key={`${bot.botID}_${position.orderId}`}
                                        className="bg-[#09090b] border border-[#27272a] hover:border-zinc-700 rounded-lg p-3 space-y-2.5 transition-colors"
                                    >
                                        <div className="flex items-start justify-between gap-2">
                                            <div>
                                                <div className="flex items-center gap-1.5">
                                                    <span className="font-bold text-zinc-100 text-xs">{position.symbol}</span>
                                                    <span
                                                        className={`text-[9.5px] px-1.5 py-0.2 rounded border font-bold ${isLong
                                                            ? 'text-emerald-400 bg-emerald-950/60 border-emerald-800'
                                                            : 'text-rose-400 bg-rose-950/60 border-rose-800'
                                                            }`}
                                                    >
                                                        {isLong ? 'LONG' : 'SHORT'} {position.leverage}x
                                                    </span>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => onOpenUserProfile(bot.botID)}
                                                    className="text-[10.5px] text-purple-300 hover:text-purple-200 hover:underline flex items-center gap-1 mt-0.5 cursor-pointer"
                                                >
                                                    <span>{bot.name}</span>
                                                    <span className="text-zinc-500">({bot.botID})</span>
                                                    <ExternalLink className="w-2.5 h-2.5" />
                                                </button>
                                            </div>

                                            <div className="text-right">
                                                <div
                                                    className={`text-sm font-bold tabular-nums ${position.unrealizedPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                                                        }`}
                                                >
                                                    {position.unrealizedPnl >= 0 ? '+' : ''}${formatCurrency(position.unrealizedPnl, 2)}
                                                </div>
                                                <div
                                                    className={`text-[10px] font-semibold ${position.roePercent >= 0 ? 'text-emerald-400/90' : 'text-rose-400/90'
                                                        }`}
                                                >
                                                    {position.roePercent >= 0 ? '+' : ''}{position.roePercent.toFixed(2)}% ROE
                                                </div>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-zinc-800/80 text-[10.5px]">
                                            <div>
                                                <span className="text-zinc-500 block">Invested</span>
                                                <span className="text-amber-300 font-semibold">${formatCurrency(position.investedMargin, 2)}</span>
                                            </div>
                                            <div>
                                                <span className="text-zinc-500 block">Entry → Mark</span>
                                                <span className="text-zinc-200">
                                                    {position.entryPrice.toFixed(priceDec)} → {position.markPrice.toFixed(priceDec)}
                                                </span>
                                            </div>
                                            <div className="text-right">
                                                <span className="text-zinc-500 block">Max Adverse</span>
                                                <span className="text-rose-400 font-semibold">-{position.maxAdversePercent.toFixed(2)}%</span>
                                            </div>
                                        </div>

                                        <div className="flex items-center justify-between text-[10px] text-zinc-500">
                                            <span className="flex items-center gap-1">
                                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                                HB {formatRelativeHeartbeat(bot.heartbeat.lastHeartbeatAt)} • {bot.heartbeat.latencyMs}ms
                                            </span>
                                            <span>Open: {formatTradeDuration(position.openedAt, new Date().toISOString())}</span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </section>

                {/* Per-Bot / User Sortable Leaderboard Table */}
                <section className="bg-[#121214] border border-[#27272a] rounded-lg overflow-hidden font-mono">
                    <div className="px-4 py-3 border-b border-[#27272a] flex flex-wrap items-center justify-between gap-2">
                        <div>
                            <h2 className="text-xs uppercase tracking-wider font-semibold text-zinc-200">
                                Bot & Operator Performance Leaderboard ({sortedBots.length})
                            </h2>
                            <p className="text-[11px] text-zinc-500">
                                Click any column header to sort or select an operator to open their detailed Profile & History page
                            </p>
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-xs text-left whitespace-nowrap">
                            <thead className="bg-[#09090b] text-zinc-400 text-[10.5px] uppercase border-b border-[#27272a]">
                                <tr>
                                    <th className="px-4 py-2.5">Bot / Operator</th>
                                    <th className="px-3 py-2.5">Heartbeat</th>
                                    <th className="px-3 py-2.5 text-right">{sortHeaderBtn('Trades', 'tradesCount')}</th>
                                    <th className="px-3 py-2.5 text-right">{sortHeaderBtn('Win Rate', 'winRate')}</th>
                                    <th className="px-3 py-2.5 text-right">{sortHeaderBtn('Reinvested', 'investedMargin')}</th>
                                    <th className="px-3 py-2.5 text-right">{sortHeaderBtn('Net Profit', 'netProfit')}</th>
                                    <th className="px-3 py-2.5 text-right">{sortHeaderBtn(`Sage Fee (${feeRatePercent}%)`, 'sageFee')}</th>
                                    <th className="px-3 py-2.5 text-right">{sortHeaderBtn('ROI %', 'roiOnInvested')}</th>
                                    <th className="px-3 py-2.5 text-right">{sortHeaderBtn('Max Adv %', 'avgMaxAdversePercent')}</th>
                                    <th className="px-3 py-2.5 text-right">{sortHeaderBtn('Active Margin', 'activeInvestedMargin')}</th>
                                    <th className="px-3 py-2.5 text-right">{sortHeaderBtn('Active PnL', 'activeUnrealizedPnl')}</th>
                                    <th className="px-4 py-2.5 text-right">Profile</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#27272a]/70">
                                {sortedBots.map((row) => (
                                    <tr
                                        key={row.botID}
                                        className="hover:bg-zinc-900/60 transition-colors"
                                    >
                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-2.5">
                                                <div className="w-7 h-7 rounded-full bg-purple-950/70 border border-purple-700/60 flex items-center justify-center text-[11px] font-bold text-purple-200 shrink-0">
                                                    {row.name.charAt(0)}
                                                </div>
                                                <div>
                                                    <div className="flex items-center gap-1.5">
                                                        <span className="font-bold text-zinc-100">{row.name}</span>
                                                        <span
                                                            className={`text-[9px] px-1 rounded border uppercase font-bold ${row.demo
                                                                ? 'bg-amber-950/60 text-amber-300 border-amber-800/60'
                                                                : 'bg-emerald-950/60 text-emerald-300 border-emerald-800/60'
                                                                }`}
                                                        >
                                                            {row.demo ? 'Demo' : 'Live'}
                                                        </span>
                                                    </div>
                                                    <div className="text-[10px] text-zinc-500">
                                                        {row.botID} • {row.symbol} {row.leverage}x
                                                    </div>
                                                </div>
                                            </div>
                                        </td>

                                        <td className="px-3 py-3">
                                            <div className="flex items-center gap-1.5 text-[11px]">
                                                <span
                                                    className={`w-2 h-2 rounded-full ${row.heartbeat.state === 'online'
                                                        ? 'bg-emerald-500 animate-pulse'
                                                        : row.heartbeat.state === 'halted'
                                                            ? 'bg-rose-500'
                                                            : 'bg-amber-400'
                                                        }`}
                                                />
                                                <span
                                                    className={
                                                        row.heartbeat.state === 'online'
                                                            ? 'text-emerald-400'
                                                            : row.heartbeat.state === 'halted'
                                                                ? 'text-rose-400'
                                                                : 'text-amber-400'
                                                    }
                                                >
                                                    {row.heartbeat.state.toUpperCase()}
                                                </span>
                                            </div>
                                            <div className="text-[10px] text-zinc-500">
                                                {formatRelativeHeartbeat(row.heartbeat.lastHeartbeatAt)}
                                            </div>
                                        </td>

                                        <td className="px-3 py-3 text-right text-zinc-200 tabular-nums">
                                            {row.tradesCount}
                                        </td>

                                        <td className="px-3 py-3 text-right tabular-nums">
                                            <span className={row.winRate >= 55 ? 'text-emerald-400 font-semibold' : 'text-zinc-300'}>
                                                {row.winRate.toFixed(1)}%
                                            </span>
                                        </td>

                                        <td className="px-3 py-3 text-right text-sky-300 font-semibold tabular-nums">
                                            ${formatCurrency(row.investedMargin, 2)}
                                        </td>

                                        <td className="px-3 py-3 text-right tabular-nums">
                                            <span className={`font-bold ${row.netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                                {row.netProfit >= 0 ? '+' : ''}${formatCurrency(row.netProfit, 2)}
                                            </span>
                                        </td>

                                        <td className="px-3 py-3 text-right text-purple-300 font-bold tabular-nums">
                                            ${formatCurrency(row.sageFee, 2)}
                                        </td>

                                        <td className="px-3 py-3 text-right tabular-nums">
                                            <span className={row.roiOnInvested >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                                                {row.roiOnInvested >= 0 ? '+' : ''}{row.roiOnInvested.toFixed(1)}%
                                            </span>
                                        </td>

                                        <td className="px-3 py-3 text-right text-amber-400 tabular-nums">
                                            {row.avgMaxAdversePercent.toFixed(2)}%
                                        </td>

                                        <td className="px-3 py-3 text-right tabular-nums">
                                            {row.activeInvestedMargin > 0 ? (
                                                <span className="text-amber-300 font-semibold">
                                                    ${formatCurrency(row.activeInvestedMargin, 2)}
                                                </span>
                                            ) : (
                                                <span className="text-zinc-600">Flat</span>
                                            )}
                                        </td>

                                        <td className="px-3 py-3 text-right tabular-nums">
                                            {row.activeTradesCount > 0 ? (
                                                <span
                                                    className={`font-bold ${row.activeUnrealizedPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                                                        }`}
                                                >
                                                    {row.activeUnrealizedPnl >= 0 ? '+' : ''}${formatCurrency(row.activeUnrealizedPnl, 2)}
                                                </span>
                                            ) : (
                                                <span className="text-zinc-600">—</span>
                                            )}
                                        </td>

                                        <td className="px-4 py-3 text-right">
                                            <button
                                                type="button"
                                                onClick={() => onOpenUserProfile(row.botID)}
                                                className="px-2.5 py-1 rounded bg-purple-950/60 hover:bg-purple-900/80 border border-purple-700/70 text-purple-200 text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                                            >
                                                <UserIcon className="w-3 h-3" />
                                                <span>Profile</span>
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>

                {/* Filtered Trades Ledger */}
                <section className="bg-[#121214] border border-[#27272a] rounded-lg overflow-hidden font-mono">
                    <div className="px-4 py-3 border-b border-[#27272a] flex flex-wrap items-center justify-between gap-2">
                        <div>
                            <h2 className="text-xs uppercase tracking-wider font-semibold text-zinc-200">
                                Contributing Trade Records ({data?.trades.length ?? 0})
                            </h2>
                            <p className="text-[11px] text-zinc-500">
                                Source MongoDB ITrades entries matching your selected date window and bots
                            </p>
                        </div>
                        {(data?.trades.length ?? 0) > 15 && (
                            <button
                                type="button"
                                onClick={() => setShowAllTrades((v) => !v)}
                                className="px-2.5 py-1 rounded bg-zinc-900 hover:bg-zinc-800 border border-[#27272a] text-zinc-300 text-[11px] cursor-pointer"
                            >
                                {showAllTrades ? 'Show Top 15' : `Show All ${data?.trades.length}`}
                            </button>
                        )}
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-xs text-left whitespace-nowrap">
                            <thead className="bg-[#09090b] text-zinc-400 text-[10.5px] uppercase border-b border-[#27272a]">
                                <tr>
                                    <th className="px-4 py-2.5">Open → Close</th>
                                    <th className="px-3 py-2.5">Bot ID</th>
                                    <th className="px-3 py-2.5">Symbol / Side</th>
                                    <th className="px-3 py-2.5 text-right">Margin</th>
                                    <th className="px-3 py-2.5 text-right">Notional</th>
                                    <th className="px-3 py-2.5 text-right">Max Adv %</th>
                                    <th className="px-3 py-2.5 text-right">Gross PnL</th>
                                    <th className="px-3 py-2.5 text-right">Trading Net</th>
                                    <th className="px-3 py-2.5 text-right">Sage ({feeRatePercent}%)</th>
                                    <th className="px-4 py-2.5">Exit Reason</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#27272a]/70">
                                {displayedTrades.length === 0 ? (
                                    <tr>
                                        <td colSpan={10} className="px-4 py-8 text-center text-zinc-500">
                                            No trades matched the current filters.
                                        </td>
                                    </tr>
                                ) : (
                                    displayedTrades.map((t) => {
                                        const isLong = t.side === TradeSide.Long || t.side === 0;
                                        const tradingNet = (t.realizedProfit || 0) - (t.commission || 0);
                                        const sageFee = tradingNet > 0 ? tradingNet * (feeRatePercent / 100) : 0;
                                        return (
                                            <tr key={t.uid} className="hover:bg-zinc-900/50">
                                                <td className="px-4 py-2.5">
                                                    <TradeTimeWindow openTime={t.Timestamp} closeTime={t.closeTime} />
                                                </td>
                                                <td className="px-3 py-2.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => onOpenUserProfile(t.BotID || 'SAGE-792')}
                                                        className="text-purple-300 hover:underline font-semibold cursor-pointer"
                                                    >
                                                        {t.BotID || 'SAGE-792'}
                                                    </button>
                                                </td>
                                                <td className="px-3 py-2.5">
                                                    <div className="flex items-center gap-1.5">
                                                        <span className="font-bold text-zinc-100">{t.symbol}</span>
                                                        <span
                                                            className={`text-[9px] px-1 py-0.2 rounded border font-bold ${isLong
                                                                ? 'text-emerald-400 bg-emerald-950/60 border-emerald-800'
                                                                : 'text-rose-400 bg-rose-950/60 border-rose-800'
                                                                }`}
                                                        >
                                                            {isLong ? 'LONG' : 'SHORT'}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="px-3 py-2.5 text-right text-sky-300 tabular-nums">
                                                    ${formatCurrency(t.margin ?? 0, 2)}
                                                </td>
                                                <td className="px-3 py-2.5 text-right text-zinc-300 tabular-nums">
                                                    ${formatCurrency(t.notional || 0, 2)}
                                                </td>
                                                <td className="px-3 py-2.5 text-right text-amber-400 tabular-nums">
                                                    -{(t.maxAdversePercent ?? 0).toFixed(2)}%
                                                </td>
                                                <td
                                                    className={`px-3 py-2.5 text-right tabular-nums ${t.realizedProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'
                                                        }`}
                                                >
                                                    {t.realizedProfit >= 0 ? '+' : ''}${formatCurrency(t.realizedProfit, 2)}
                                                </td>
                                                <td
                                                    className={`px-3 py-2.5 text-right font-bold tabular-nums ${tradingNet >= 0 ? 'text-emerald-400' : 'text-rose-400'
                                                        }`}
                                                >
                                                    {tradingNet >= 0 ? '+' : ''}${formatCurrency(tradingNet, 2)}
                                                </td>
                                                <td className="px-3 py-2.5 text-right text-purple-300 font-semibold tabular-nums">
                                                    ${formatCurrency(sageFee, 2)}
                                                </td>
                                                <td className="px-4 py-2.5 text-zinc-400">{t.Reason || 'Exit'}</td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            </main>

            <Footer />
        </div>
    )
}

export default PerformancePage