"use client"
import { useAuth } from '@/app/AuthProvider';
import CustomBarChart, { CustomBarChartData } from '@/components/CustomBarChart';
import CustomLineChart, { CustomLineChartInsideData } from '@/components/CustomLineChart';
import CustomPieChart, { PieChartSlice } from '@/components/CustomPieChart';
import { AnalyticsSummary, BotHeartbeat, Direction, IUserInfoRuntime } from '@/interfaces';
import { formatCurrency, formatDurationMinutes } from '@/utils';
import { AlertTriangle, ArrowLeft, ExternalLink, Key, Receipt, RefreshCw, ShieldCheck, Sliders, Lock, CheckCircle2, XCircle, Calendar, Filter, Clock, Radio, TrendingUp, Percent, Layers, InfinityIcon, Check, Copy, Wallet } from 'lucide-react';
import { useRouter } from 'next/navigation';
import React, { useCallback, useEffect, useState } from 'react'
import Footer from './Footer';
import { server } from '@/app/actions/server.actions';
import clsx from 'clsx';
import { DatePreset } from '@/app/profile/ProfilePage';

export function getIsoDateOffset(daysAgo: number): string {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() - daysAgo);
    return d.toISOString().split('T')[0];
}

const UserProfile = ({ userObj, onApplyDates, summary, targetDates, chartData, error, activePreset, setActivePreset }: {
    userObj: IUserInfoRuntime,
    summary: AnalyticsSummary | undefined,
    chartData: {
        LineChartData: CustomLineChartInsideData[],
        BarChartData: CustomBarChartData[],
        PieChartData: PieChartSlice[]
    },
    targetDates: { from: string, to: string },
    error: string | null,
    onApplyDates: (from: string, to: string) => void,
    activePreset: DatePreset;
    setActivePreset: React.Dispatch<React.SetStateAction<DatePreset>>;
}) => {
    const [loading, setLoading] = useState(false);
    const [heartbeat, setHeartbeat] = useState<BotHeartbeat | undefined>(undefined);
    const [copiedAddress, setCopiedAddress] = useState(false);
    const [depositAddress, setDepositAddress] = useState('');
    const [temporaryDates, setTemporaryDates] = useState({
        from: getIsoDateOffset(6),
        to: getIsoDateOffset(0),
    });

    const { user } = useAuth();
    const router = useRouter();

    const handleApplyCustom = (e: React.FormEvent) => {
        e.preventDefault();
        setActivePreset('custom');
        onApplyDates(temporaryDates.from, temporaryDates.to);
    };

    const handleSelectPreset = (preset: DatePreset) => {
        setActivePreset(preset);
        let nextFrom = '';
        let nextTo = '';
        if (preset === 'weekly') {
            nextFrom = getIsoDateOffset(6);
            nextTo = getIsoDateOffset(0);
        } else if (preset === '30d') {
            nextFrom = getIsoDateOffset(29);
            nextTo = getIsoDateOffset(0);
        } else if (preset === 'all') {
            nextFrom = '';
            nextTo = '';
        }
        setTemporaryDates({ from: nextFrom, to: nextTo });
        onApplyDates(nextFrom, nextTo);
    };

    const fetchHeartbeat = async () => {
        try {
            setLoading(true);
            const _hData = await server<BotHeartbeat>({ request: "heartbeat", targetBot: userObj.BotID });
            if (!_hData) {
                console.log("Unable to load the heartbeat data");
                return;
            }
            setHeartbeat(_hData);
        } catch (err) {
            console.log(err);
        } finally {
            setLoading(false);
        }
    }

    const handleCopyDepositAddress = useCallback(async () => {
        const text = depositAddress;
        try {
            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(text);
            } else {
                const textarea = document.createElement('textarea');
                textarea.value = text;
                textarea.style.position = 'fixed';
                textarea.style.opacity = '0';
                document.body.appendChild(textarea);
                textarea.select();
                document.execCommand('copy');
                document.body.removeChild(textarea);
            }
            setCopiedAddress(true);
            setTimeout(() => setCopiedAddress(false), 2000);
        } catch {
            const textarea = document.createElement('textarea');
            textarea.value = text;
            textarea.style.position = 'fixed';
            textarea.style.opacity = '0';
            document.body.appendChild(textarea);
            textarea.select();
            document.execCommand('copy');
            document.body.removeChild(textarea);
            setCopiedAddress(true);
            setTimeout(() => setCopiedAddress(false), 2000);
        }
    }, []);

    const fetchAddress = async () => {
        const address = await server<string>({ request: "getAddress" });
        console.log("Address");
        console.log(address);
        setDepositAddress(address);
    }

    useEffect(() => {
        fetchHeartbeat();
        fetchAddress();
    }, [userObj])

    useEffect(() => {
        setTemporaryDates({ from: targetDates.from, to: targetDates.to });
    }, [targetDates.from, targetDates.to]);

    const isSelf = user?.uid === userObj.BotID;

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
                        <span className="hidden sm:inline">Back</span>
                    </button>
                    <div className="h-4 w-px bg-zinc-800 hidden sm:block" />
                    <div className="min-w-0">
                        <div className="flex items-center gap-2">
                            <h1 className="text-xs sm:text-sm font-semibold tracking-tight text-white font-mono truncate">
                                Operator Profile & Historical Analytics
                            </h1>
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-900 border border-[#27272a] text-purple-300 font-bold">
                                {userObj.BotID}
                            </span>
                        </div>
                        <p className="text-[11px] text-zinc-400 font-mono hidden md:block">
                            Account overview, live heartbeat exposure, and trade-derived performance history
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                    {/* <button
                        onClick={handleExportCsv}
                        disabled={!profile || profile.trades.length === 0}
                        className="px-2.5 py-1.5 rounded bg-zinc-900 hover:bg-zinc-800 border border-[#27272a] text-zinc-300 text-xs font-mono flex items-center gap-1.5 transition-colors disabled:opacity-40 cursor-pointer"
                    >
                        <Download className="w-3.5 h-3.5 text-blue-400" />
                        <span className="hidden sm:inline">Export CSV</span>
                    </button> */}
                    <button
                        onClick={fetchHeartbeat}
                        disabled={loading}
                        className="px-2.5 py-1.5 rounded bg-zinc-900 hover:bg-zinc-800 border border-[#27272a] text-zinc-300 text-xs font-mono flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                        <RefreshCw className={`w-3.5 h-3.5 text-emerald-400 ${loading ? 'animate-spin' : ''}`} />
                    </button>
                </div>
            </header>

            <main className="flex-1 p-3.5 sm:p-6 lg:p-8 max-w-[1640px] w-full mx-auto space-y-4 sm:space-y-6">
                {error && (
                    <div className="p-3 rounded-lg bg-rose-950/40 border border-rose-800/70 text-rose-300 text-xs font-mono flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>{error}</span>
                    </div>
                )}

                {/* Account Hero Card */}
                <section className="bg-[#121214] border border-[#27272a] rounded-lg p-4 sm:p-5 space-y-4 font-mono">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#27272a] pb-4">
                        <div className="flex items-center gap-3.5 min-w-0">
                            <div className="w-14 h-14 rounded-full bg-gradient-to-br from-purple-900 to-zinc-900 border border-purple-500/60 flex items-center justify-center text-2xl font-bold text-purple-200 shrink-0 shadow-inner">
                                {userObj.Name.charAt(0) || '?'}
                            </div>
                            <div className="min-w-0 space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                    <h2 className="text-lg font-bold text-white">{userObj.Name || 'Loading profile...'}</h2>
                                    <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-purple-950/80 text-purple-300 border border-purple-800/80">
                                        {userObj.AccountType || 'Operator'}
                                    </span>
                                    <span
                                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${(userObj.Sandbox || userObj.Demo)
                                            ? 'bg-amber-950/60 text-amber-300 border-amber-800/60'
                                            : 'bg-emerald-950/60 text-emerald-300 border-emerald-800/60'
                                            }`}
                                    >
                                        {userObj.Sandbox ? 'SANDBOX' : userObj.Demo ? 'DEMO' : 'LIVE'}
                                    </span>
                                    <span
                                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border flex items-center gap-1 ${userObj.IsHalted === false
                                            ? 'bg-emerald-950/50 text-emerald-400 border-emerald-800/70'
                                            : 'bg-amber-950/50 text-amber-400 border-amber-800/70'
                                            }`}
                                    >
                                        <span
                                            className={`w-1.5 h-1.5 rounded-full ${userObj.IsHalted === false
                                                ? 'bg-emerald-500 animate-pulse'
                                                : 'bg-amber-400'
                                                }`}
                                        />
                                        {userObj.IsHalted === true ? "Halted" : "Trading"}
                                    </span>
                                </div>
                                <p className="text-xs text-zinc-400 truncate">
                                    {userObj.Email} - Bot ID: <span className="text-zinc-200 font-bold">{userObj.BotID}</span>
                                </p>
                            </div>
                        </div>

                        {/* Profile Action Buttons */}
                        <div className="flex flex-wrap items-center justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => router.push(isSelf ? '/dashboard' : `/inspect/${userObj.BotID}`)}
                                className="px-3 py-1.5 rounded bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40"
                            >
                                <ExternalLink className="w-3.5 h-3.5" />
                                <span>Open Dashboard</span>
                            </button>
                            {isSelf && (
                                <button
                                    type="button"
                                    onClick={() => router.push('/user-security')}
                                    className="px-3 py-1.5 rounded bg-zinc-900 hover:bg-zinc-800 border border-[#27272a] text-zinc-200 text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                                >
                                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                                    <span>Security & 2FA</span>
                                </button>
                            )}
                            {isSelf && (
                                <button
                                    type="button"
                                    onClick={() => router.push('/settings')}
                                    className="px-3 py-1.5 rounded bg-zinc-900 hover:bg-zinc-800 border border-[#27272a] text-zinc-200 text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                                >
                                    <Sliders className="w-3.5 h-3.5 text-zinc-400" />
                                    <span>Bot Config</span>
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={() => router.push(isSelf ? '/fees' : `/fees/${userObj.BotID}`)}
                                className="px-3 py-1.5 rounded bg-amber-950/60 hover:bg-amber-900/80 border border-amber-800/80 text-amber-300 text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                                <Receipt className="w-3.5 h-3.5 text-amber-400" />
                                <span>Fee Ledger</span>
                            </button>
                        </div>
                    </div>

                    {/* Account Details Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
                        <div className="bg-[#09090b] border border-[#27272a] rounded p-2.5">
                            <span className="text-[10px] text-zinc-500 uppercase block">Wallet Balance</span>
                            <span className="text-sm font-bold text-emerald-400">{formatCurrency(heartbeat?.Balance ?? 0, 2)} USDT</span>
                        </div>
                        <div className="bg-[#09090b] border border-[#27272a] rounded p-2.5">
                            <span className="text-[10px] text-zinc-500 uppercase block">Strategy & Pair</span>
                            <span className="text-zinc-100 font-semibold truncate block" title={userObj.StrategyName}>
                                {userObj.Symbol} {userObj.Leverage}x
                            </span>
                            <span className="text-[10px] text-zinc-500 truncate block">{userObj.StrategyName}</span>
                        </div>
                        <div className="bg-[#09090b] border border-[#27272a] rounded p-2.5">
                            <span className="text-[10px] text-zinc-500 uppercase block">Secondary Pair</span>
                            <span className="text-zinc-200 font-semibold">
                                {userObj.SecondarySymbol.length > 0 ? userObj.SecondarySymbol : 'Disabled'}
                            </span>
                            <span className="text-[10px] text-zinc-500 block">
                                Liq Guard: {userObj.AvoidLiquidation ? 'ON' : 'OFF'}
                            </span>
                        </div>
                        <div className="bg-[#09090b] border border-[#27272a] rounded p-2.5">
                            <span className="text-[10px] text-zinc-500 uppercase block flex items-center gap-1">
                                <Key className="w-3 h-3 text-blue-400" />
                                API Keys
                            </span>
                            <span className="text-zinc-100 font-bold">{userObj.DecryptedAPIKeys.length ?? 0} Configured</span>
                        </div>
                        <div className="bg-[#09090b] border border-[#27272a] rounded p-2.5">
                            <span className="text-[10px] text-zinc-500 uppercase block flex items-center gap-1">
                                <Lock className="w-3 h-3 text-emerald-400" />
                                2FA Security
                            </span>
                            <span className={`font-bold flex items-center gap-1 ${userObj.TwoFA.TwoFactorEnabled ? 'text-emerald-400' : 'text-amber-400'}`}>
                                {userObj.TwoFA.TwoFactorEnabled ? (
                                    <>
                                        <CheckCircle2 className="w-3 h-3" /> Enabled
                                    </>
                                ) : (
                                    <>
                                        <XCircle className="w-3 h-3" /> Disabled
                                    </>
                                )}
                            </span>
                            <span className="text-[10px] text-zinc-500 block">
                                {userObj.TwoFA.TwoFactorRecoveryCodes.length ?? 0} recovery codes left
                            </span>
                        </div>
                        <div className="bg-[#09090b] border border-[#27272a] rounded p-2.5">
                            <span className="text-[10px] text-zinc-500 uppercase block">Fees Paid / Unpaid</span>
                            <span className="text-purple-300 font-bold">{formatCurrency(summary?.transactions.reduce((acc, tx) => acc + tx.Amount, 0) || 0, 2)} USDT</span>
                            <span className="text-[10px] text-amber-400 block">
                                Due: {formatCurrency(userObj.Demo ? userObj.DemoStats.UnpaidFee : userObj.LiveStats.UnpaidFee, 2)} USDT
                            </span>
                        </div>
                    </div>

                    {/* Default USDT Deposit Address */}
                    <div className="bg-[#09090b] border border-[#27272a] rounded-md p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[10px] text-zinc-400 uppercase font-semibold flex items-center gap-1.5">
                                    <Wallet className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                                    Default USDT Deposit Address
                                </span>
                                <span className="px-1.5 py-0.5 rounded text-[9.5px] font-bold uppercase bg-amber-950/60 text-amber-300 border border-amber-800/70">
                                    TRON (TRC20)
                                </span>
                            </div>
                            <div className="text-xs sm:text-[13px] font-mono text-zinc-100 select-all break-all">
                                {depositAddress}
                            </div>
                            <p className="text-[10px] text-zinc-500">
                                Send only USDT via TRX (TRC20). Sending other assets or networks may result in loss of funds.
                            </p>
                        </div>
                        {depositAddress.length > 0 && (
                            <button
                                type="button"
                                onClick={handleCopyDepositAddress}
                                className={`px-3 py-1.5 rounded border text-xs font-mono font-semibold flex items-center justify-center gap-1.5 shrink-0 transition-colors cursor-pointer ${copiedAddress
                                    ? 'bg-emerald-950/70 border-emerald-600/80 text-emerald-300'
                                    : 'bg-zinc-900 hover:bg-zinc-800 border-[#27272a] text-zinc-200'
                                    }`}
                                aria-label="Copy default USDT deposit address"
                            >
                                {copiedAddress ? (
                                    <>
                                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                                        <span>Copied!</span>
                                    </>
                                ) : (
                                    <>
                                        <Copy className="w-3.5 h-3.5 text-zinc-400" />
                                        <span>Copy Address</span>
                                    </>
                                )}
                            </button>
                        )}
                    </div>
                </section>

                {/* Period Filter Bar */}
                <section className="bg-[#121214] border border-[#27272a] rounded-lg p-3 sm:p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-3 font-mono text-xs">
                    <div className="flex flex-wrap items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-purple-400 mr-1" />
                        {(
                            [
                                { id: 'weekly', label: '7 Days (Weekly)' },
                                { id: '30d', label: '30 Days (Monthly)' },
                                { id: 'all', label: 'All Time' },
                            ] as Array<{ id: DatePreset; label: string }>
                        ).map((preset) => (
                            <button
                                key={preset.id}
                                type="button"
                                onClick={() => handleSelectPreset(preset.id)}
                                className={clsx(
                                    'px-2.5 py-1.5 rounded border transition-colors cursor-pointer',
                                    activePreset === preset.id
                                        ? 'bg-purple-600 border-purple-500 text-white font-semibold'
                                        : 'bg-[#09090b] border-[#27272a] text-zinc-400 hover:text-zinc-200'
                                )}
                            >
                                {preset.label}
                            </button>
                        ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        <form onSubmit={handleApplyCustom} className="flex items-center gap-1.5">
                            <input
                                type="date"
                                value={temporaryDates.from}
                                onChange={(e) => setTemporaryDates({ ...temporaryDates, from: e.target.value })}
                                className="bg-[#09090b] border border-[#27272a] rounded px-2 py-1 text-zinc-200 text-xs outline-none [color-scheme:dark]"
                            />
                            <span className="text-zinc-600">→</span>
                            <input
                                type="date"
                                value={temporaryDates.to}
                                onChange={(e) => setTemporaryDates({ ...temporaryDates, to: e.target.value })}
                                className="bg-[#09090b] border border-[#27272a] rounded px-2 py-1 text-zinc-200 text-xs outline-none [color-scheme:dark]"
                            />
                            <button
                                type="submit"
                                className="px-2.5 py-1 rounded bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-100 font-semibold flex items-center gap-1 cursor-pointer"
                            >
                                <Filter className="w-3 h-3 text-purple-400" />
                                Apply
                            </button>
                        </form>
                    </div>
                </section>

                {/* KPI Row */}
                <section className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-2.5 sm:gap-4 font-mono">
                    <div className="bg-[#121214] border border-[#27272a] rounded-lg p-3.5 space-y-1">
                        <span className="text-[10px] uppercase text-zinc-400 block">Trading Net PnL</span>
                        <div className={`text-lg font-bold ${(summary?.totalNetProfit ?? 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                            {(summary?.totalNetProfit ?? 0) >= 0 ? '+' : ''}{formatCurrency((summary?.totalNetProfit) ?? 0, 2)} USDT
                        </div>
                        <span className="text-[10px] text-zinc-500">Gross: {formatCurrency(summary?.totalGrossProfit ?? 0, 2)} USDT</span>
                    </div>

                    <div className="bg-[#121214] border border-purple-800/60 rounded-lg p-3.5 space-y-1">
                        <span className="text-[10px] uppercase text-purple-300 block">SAGE Fee</span>
                        <div className="text-lg font-bold text-purple-300">{formatCurrency(summary?.totalSageFee ?? 0, 2)} USDT</div>
                        <span className="text-[10px] text-zinc-500">
                            Keeps: {formatCurrency(summary?.operatorNetAfterFee ?? 0, 2)} USDT
                        </span>
                    </div>

                    <div className="bg-[#121214] border border-[#27272a] rounded-lg p-3.5 space-y-1">
                        <span className="text-[10px] uppercase text-zinc-400 block">Profit Avg per Day</span>
                        <div className={`text-lg font-bold ${(summary?.profitPerDay ?? 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                            {(summary?.profitPerDay ?? 0) >= 0 ? '+' : ''}{formatCurrency(summary?.profitPerDay ?? 0, 2)} USDT
                        </div>
                        <span className="text-[10px] text-zinc-500">Computed avg profit</span>
                    </div>

                    <div className="bg-[#121214] border border-[#27272a] rounded-lg p-3.5 space-y-1">
                        <span className="text-[10px] uppercase text-zinc-400 block">Reinvested Margin</span>
                        <div className="text-lg font-bold text-sky-400">{formatCurrency(summary?.totalInvestedMargin ?? 0, 2)} USDT</div>
                        {/* <span className="text-[10px] text-zinc-500">
                            {(summary?.reinvestmentMultiple ?? 0).toFixed(2)}x wallet
                        </span> */}
                    </div>

                    <div className="bg-[#121214] border border-[#27272a] rounded-lg p-3.5 space-y-1">
                        <span className="text-[10px] uppercase text-zinc-400 block">Win Rate / PF</span>
                        <div className="text-lg font-bold text-zinc-100">
                            {(summary?.winRate ?? 0).toFixed(1)}%{' '}
                            <span className="inline-flex items-center gap-1 align-baseline text-xs text-emerald-400">
                                PF{' '}
                                {summary?.profitFactor === null ? (
                                    <InfinityIcon className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                                ) : (
                                    (summary?.profitFactor ?? 0).toFixed(2)
                                )}
                            </span>
                        </div>
                        <span className="text-[10px] text-zinc-500">
                            {summary?.winningTrades ?? 0}W / {summary?.losingTrades ?? 0}L
                        </span>
                    </div>

                    {/* <div className="bg-[#121214] border border-[#27272a] rounded-lg p-3.5 space-y-1">
                        <span className="text-[10px] uppercase text-zinc-400 block">Active Trade PnL</span>
                        <div
                            className={`text-lg font-bold ${(summary?.activeUnrealizedPnl ?? 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'
                                }`}
                        >
                            {(summary?.activeTradesCount ?? 0) > 0
                                ? `${(summary?.activeUnrealizedPnl ?? 0) >= 0 ? '+' : ''}$${formatCurrency(summary?.activeUnrealizedPnl ?? 0, 2)}`
                                : 'Flat'}
                        </div>
                        <span className="text-[10px] text-amber-300">
                            Margin: ${formatCurrency(summary?.activeInvestedMargin ?? 0, 2)}
                        </span>
                    </div> */}

                    <div className="bg-[#121214] border border-[#27272a] rounded-lg p-3.5 space-y-1">
                        <span className="text-[10px] uppercase text-zinc-400 block">Avg Hold / Max Adv</span>
                        <div className="text-lg font-bold text-zinc-100 flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-zinc-400" />
                            {formatDurationMinutes(summary?.avgHoldMinutes ?? 0)}
                        </div>
                        <span className="text-[10px] text-amber-400">
                            Avg Adv: -{(summary?.avgMaxAdversePercent ?? 0).toFixed(2)}%
                        </span>
                    </div>
                </section>

                {/* Active Heartbeat Positions (if any) */}
                {heartbeat && heartbeat.ActiveTrades.length > 0 && (
                    <section className="bg-[#121214] border border-emerald-900/60 rounded-lg p-4 space-y-3 font-mono">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2 text-xs uppercase font-semibold text-emerald-300">
                                <Radio className="w-4 h-4 text-emerald-400 animate-pulse" />
                                <span>Live Active Positions ({heartbeat.ActiveTrades.length})</span>
                            </div>
                            <span className="text-[11px] text-zinc-400">
                                Invested: {formatCurrency(heartbeat.ActiveTrades.reduce((acc, trade) => acc + trade.isoWallet, 0) ?? 0, 2)}<small> USDT</small>
                            </span>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                            {heartbeat.ActiveTrades.map((pos) => {
                                const isLong = pos.side === Direction.Long;
                                return (
                                    <div key={pos.orderId} className="bg-[#09090b] border border-[#27272a] rounded p-3 space-y-2">
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-1.5">
                                                <span className="font-bold text-white text-xs">{pos.symbol}</span>
                                                <span
                                                    className={`text-[9.5px] px-1.5 py-0.2 rounded border font-bold ${isLong
                                                        ? 'text-emerald-400 bg-emerald-950/60 border-emerald-800'
                                                        : 'text-rose-400 bg-rose-950/60 border-rose-800'
                                                        }`}
                                                >
                                                    {isLong ? 'LONG' : 'SHORT'}
                                                </span>
                                            </div>
                                            <span
                                                className={`text-sm font-bold ${pos.unrealizedPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}
                                            >
                                                {pos.unrealizedPnl >= 0 ? '+' : ''}{formatCurrency(pos.unrealizedPnl, 2)}<small> USDT</small>
                                            </span>
                                        </div>
                                        <div className="grid grid-cols-3 gap-2 text-[10.5px] pt-1 border-t border-zinc-800/80">
                                            <div>
                                                <span className="text-zinc-500 block">Invested</span>
                                                <span className="text-amber-300">{formatCurrency(pos.isoWallet, 2)}<small> USDT</small></span>
                                            </div>
                                            <div>
                                                <span className="text-zinc-500 block">ROE %</span>
                                                <span className={pos.roe >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                                                    {pos.roe >= 0 ? '+' : ''}{pos.roe.toFixed(2)}%
                                                </span>
                                            </div>
                                            <div className="text-right">
                                                <span className="text-zinc-500 block">Max Adv</span>
                                                <span className="text-rose-400">-{pos.adverseMove.toFixed(2)}%</span>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </section>
                )}

                {/* Reused Chart Suite */}
                <section className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                    <CustomLineChart
                        title="Cumulative Net Profit History"
                        description={`Historical equity curve for ${userObj.Name} (${userObj.BotID})`}
                        overviewTitle="Net Profit:"
                        overviewData={`${(summary?.totalNetProfit ?? 0) >= 0 ? '+' : ''}${formatCurrency(summary?.totalNetProfit ?? 0, 2)} USDT`}
                        data={chartData.LineChartData}
                        valueLabel="Profit"
                        valueFormatter={(val) => `${val >= 0 ? '+' : ''}${formatCurrency(val, 2)} USDT`}
                    />

                    <CustomBarChart
                        title="Daily Profit, Fee & Margin"
                        description="Toggle between daily net profit, Sage fee share, and reinvested margin"
                        data={chartData.BarChartData}
                        metrics={[
                            {
                                key: 'pnl',
                                text: 'Net Profit',
                                color: '#10b981',
                                icon: TrendingUp,
                                description: 'Daily trading net profit (gross realized minus exchange commission)',
                            },
                            {
                                key: 'fee',
                                text: `Sage Fee`,
                                color: '#a855f7',
                                icon: Percent,
                                description: `Platform share calculated of daily positive net profit`,
                            },
                            {
                                key: 'reinvest',
                                text: 'Reinvested',
                                color: '#38bdf8',
                                icon: Layers,
                                description: 'Isolated margin invested & recycled each day',
                            },
                        ]}
                        defaultMetric="pnl"
                        xDataKey="day"
                        valueFormatter={(v) => `${formatCurrency(v, 2)} USDT`}
                        overviewTitle={(key) =>
                            key === 'fee' ? `Fee` : key === 'reinvest' ? 'Reinvested:' : 'Net Total:'
                        }
                        overviewData={(key) =>
                            key === 'fee'
                                ? `${formatCurrency(summary?.totalSageFee ?? 0, 2)} USDT`
                                : key === 'reinvest'
                                    ? `${formatCurrency(summary?.totalInvestedMargin ?? 0, 2)} USDT`
                                    : `${(summary?.totalNetProfit ?? 0) >= 0 ? '+' : ''}${formatCurrency(summary?.totalNetProfit ?? 0, 2)} USDT`
                        }
                        cellColor={(val, _entry, key) => {
                            if (key === 'pnl') return val >= 0 ? '#10b981' : '#f43f5e';
                            if (key === 'fee') return '#a855f7';
                            return '#38bdf8';
                        }}
                        emptyMessage="No closed trades in this date window"
                    />
                </section>

                {/* Secondary Analytics Row */}
                <section className="grid grid-cols-1 xl:grid-cols-12 gap-4 font-mono">
                    <div className="xl:col-span-5 flex flex-col gap-2">
                        <div className="flex-1">
                            <CustomPieChart
                                title={'Trades by Exit Reason'}
                                description="Share of executed trades & win rate"
                                overviewTitle="Total:"
                                overviewData={`${summary?.totalTrades ?? 0} Trades`}
                                data={chartData.PieChartData}
                                valueFormatter={(v) => `${v} trades`}
                                centerLabel="Trades"
                                centerValue={`${summary?.totalTrades ?? 0}`}
                            />
                        </div>
                    </div>

                    <div className="xl:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {/* Long vs Short */}
                        <div className="bg-[#121214] border border-[#27272a] rounded-lg p-4 space-y-3">
                            <h3 className="text-xs uppercase tracking-wider font-semibold text-zinc-300 border-b border-[#27272a] pb-2">
                                Directional Edge (Long vs Short)
                            </h3>
                            {(['long', 'short'] as const).map((dir) => {
                                const s = summary?.sideBreakdown?.[dir];
                                const isLong = dir === 'long';
                                return (
                                    <div key={dir} className="bg-[#09090b] border border-zinc-800/80 rounded p-3 space-y-1">
                                        <div className="flex items-center justify-between text-xs">
                                            <span className={`font-bold ${isLong ? 'text-emerald-400' : 'text-rose-400'}`}>
                                                {isLong ? 'LONG' : 'SHORT'} ({s?.tradesCount ?? 0} trades)
                                            </span>
                                            <span className={`font-bold ${(s?.netProfit ?? 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                                {(s?.netProfit ?? 0) >= 0 ? '+' : ''}{formatCurrency(s?.netProfit ?? 0, 2)}<small> USDT</small>
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between text-[10.5px] text-zinc-400">
                                            <span>Win Rate: {(s?.winRate ?? 0).toFixed(1)}%</span>
                                            <span>Margin: {formatCurrency(s?.investedMargin ?? 0, 0)}<small> USDT</small></span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Best / Worst / Risk Metrics */}
                        <div className="bg-[#121214] border border-[#27272a] rounded-lg p-4 space-y-2.5">
                            <h3 className="text-xs uppercase tracking-wider font-semibold text-zinc-300 border-b border-[#27272a] pb-2">
                                Execution Statistics
                            </h3>
                            <div className="grid grid-cols-2 gap-2 text-xs">
                                <div className="bg-[#09090b] border border-zinc-800/80 rounded p-2.5">
                                    <span className="text-[10px] text-zinc-500 block">Largest Win</span>
                                    <span className="text-emerald-400 font-bold">{formatCurrency(summary?.largestWin ?? 0, 2)}<small> USDT</small></span>
                                </div>
                                <div className="bg-[#09090b] border border-zinc-800/80 rounded p-2.5">
                                    <span className="text-[10px] text-zinc-500 block">Largest Loss</span>
                                    <span className="text-rose-400 font-bold">
                                        {formatCurrency(summary?.largestLoss ?? 0, 2)}<small> USDT</small>
                                    </span>
                                </div>
                                <div className="bg-[#09090b] border border-zinc-800/80 rounded p-2.5">
                                    <span className="text-[10px] text-zinc-500 block">Avg Win</span>
                                    <span className="text-emerald-300 font-semibold">{formatCurrency(summary?.avgWin ?? 0, 2)}<small> USDT</small></span>
                                </div>
                                <div className="bg-[#09090b] border border-zinc-800/80 rounded p-2.5">
                                    <span className="text-[10px] text-zinc-500 block">Avg Loss</span>
                                    <span className="text-rose-300 font-semibold">
                                        {formatCurrency(summary?.avgLoss ?? 0, 2)}<small> USDT</small>
                                    </span>
                                </div>
                                <div className="bg-[#09090b] border border-zinc-800/80 rounded p-2.5">
                                    <span className="text-[10px] text-zinc-500 block">Worst Max Adv</span>
                                    <span className="text-rose-400 font-bold">-{(summary?.worstMaxAdversePercent ?? 0).toFixed(2)}%</span>
                                </div>
                                <div className="bg-[#09090b] border border-zinc-800/80 rounded p-2.5">
                                    <span className="text-[10px] text-zinc-500 block">Avg Trade Net</span>
                                    <span className={`font-bold ${(summary?.avgTradeNetProfit ?? 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                        {(summary?.avgTradeNetProfit ?? 0) >= 0 ? '+' : ''}{formatCurrency(summary?.avgTradeNetProfit ?? 0, 2)}<small> USDT</small>
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Recent Fee Settlements Preview */}
                {summary && summary.transactions.length > 0 && (
                    <section className="bg-[#121214] border border-[#27272a] rounded-lg p-4 space-y-2.5 font-mono">
                        <div className="flex items-center justify-between border-b border-[#27272a] pb-2">
                            <div className="flex items-center gap-2 text-xs uppercase font-semibold text-zinc-300">
                                <Receipt className="w-3.5 h-3.5 text-amber-400" />
                                <span>Fee Settlement Transactions</span>
                            </div>
                            <button
                                type="button"
                                onClick={() => router.push(isSelf ? '/fee' : `/fee/${userObj.BotID}`)}
                                className="text-[11px] text-amber-400 hover:text-amber-300 hover:underline cursor-pointer"
                            >
                                View Full Ledger →
                            </button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                            {summary?.transactions.map((tx) => (
                                <div key={tx.TXID} className="bg-[#09090b] border border-zinc-800/80 rounded p-2.5 text-xs space-y-1">
                                    <div className="flex items-center justify-between">
                                        <span className="font-bold text-amber-300">${formatCurrency(tx.Amount, 2)}</span>
                                        <span className="text-[10px] text-zinc-500">
                                            {new Date(tx.Timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                                        </span>
                                    </div>
                                    <p className="text-[10px] text-zinc-400 truncate" title={tx.Description}>{tx.Description || tx.TXID}</p>
                                </div>
                            ))}
                        </div>
                    </section>
                )}
            </main>

            <Footer />
        </div>
    )
}

export default UserProfile