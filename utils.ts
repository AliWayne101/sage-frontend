import { DEFAULT_ASSET_PAIRS } from "./constants";
import crypto from "crypto";
import { AnalyticsSummary, BacktestTrade, CompactTradeWindowData, Direction, ProfileAnalytics, sideBreakdownAnalticsSummary, TradeAnalytics } from "./interfaces";
import { ITrades } from "./schema/trades";
import { CustomLineChartInsideData } from "./components/CustomLineChart";
import { PieChartSlice } from "./components/CustomPieChart";
import { ITransaction } from "./schema/transactions";
export function formatCurrency(amount: number, decimals: number = 2): string {
    return new Intl.NumberFormat('en-US', {
        style: 'decimal',
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
    }).format(amount);
}

export function formatPercent(value: number, decimals: number = 2): string {
    const prefix = value > 0 ? '+' : '';
    return `${prefix}${value.toFixed(decimals)}%`;
}

export async function getTradingSymbols(): Promise<string[]> {
    //Get the trading pairs
    return DEFAULT_ASSET_PAIRS;
}

export function generateSageID(totalLength: number = 6): string {
    const PREFIX = "SAGE-";

    if (totalLength <= PREFIX.length) {
        throw new Error(`Length must be greater than prefix length (${PREFIX.length})`);
    }

    const randomLength = totalLength - PREFIX.length;
    // Character set avoiding ambiguous characters (like 0, O, 1, I)
    const charset = "23456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz";

    const randomBytes = crypto.randomBytes(randomLength);
    let randomString = "";

    for (let i = 0; i < randomLength; i++) {
        randomString += charset[randomBytes[i] % charset.length];
    }

    return `${PREFIX}${randomString}`;
}

export function generateID(totalLength: number = 12): string {
    const charset = "23456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz";

    const randomBytes = crypto.randomBytes(totalLength);
    let randomString = "";

    for (let i = 0; i < totalLength; i++) {
        randomString += charset[randomBytes[i] % charset.length];
    }

    return randomString;
}

export function formatTradeTimestamp(timestamp?: number | string): string {
    if (!timestamp) return '—';
    const d = new Date(timestamp);
    if (isNaN(d.getTime())) return String(timestamp);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const hours = String(d.getHours()).padStart(2, '0');
    const mins = String(d.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day} ${hours}:${mins}`;
}

export function formatDurationMinutes(totalMinutes: number): string {
    if (!Number.isFinite(totalMinutes) || totalMinutes <= 0) return '0h 00m';
    const rounded = Math.round(totalMinutes);
    if (rounded < 1) return '<1m';
    const hours = Math.floor(rounded / 60);
    const minutes = rounded % 60;
    return `${hours}h ${String(minutes).padStart(2, '0')}m`;
}

export interface ConstructAnalyticsOptions {
    anchorEndDate?: string | Date;
    timeZone?: string;
    spanMode?: 'fixed' | 'trades';
}

const MS_PER_DAY = 86_400_000;

const toUtcDateKey = (date: Date, timeZone: string): string => {
    const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).formatToParts(date);

    const y = parts.find((p) => p.type === 'year')?.value ?? '1970';
    const m = parts.find((p) => p.type === 'month')?.value ?? '01';
    const d = parts.find((p) => p.type === 'day')?.value ?? '01';
    return `${y}-${m}-${d}`;
};

const parseTradeTime = (t: ITrades | BacktestTrade): Date | null => {
    const raw =
        ('closeTime' in t && t.closeTime) ||
        ('Timestamp' in t && t.Timestamp) ||
        ('entryTime' in t && t.entryTime);
    if (!raw) return null;
    const d = typeof raw === 'number' ? new Date(raw < 1e11 ? raw * 1000 : raw) : new Date(raw);
    return Number.isFinite(d.getTime()) ? d : null;
};

export const ConstructAnalytics = (
    trades: (ITrades | BacktestTrade)[],
    days: number,
    options: ConstructAnalyticsOptions = {}
): TradeAnalytics => {
    const timeZone = options.timeZone ?? 'Asia/Karachi';
    const parsedDates = trades.map(parseTradeTime).filter((d): d is Date => d !== null);

    let bucketCount = Math.max(1, Math.floor(days) || 1);
    let endKey: string;

    if (options.spanMode === 'trades' && parsedDates.length > 0) {
        const keys = parsedDates.map((d) => toUtcDateKey(d, timeZone)).sort();
        const [minY, minM, minD] = keys[0].split('-').map(Number);
        endKey = keys[keys.length - 1];
        const [maxY, maxM, maxD] = endKey.split('-').map(Number);
        const span = (Date.UTC(maxY, maxM - 1, maxD) - Date.UTC(minY, minM - 1, minD)) / MS_PER_DAY + 1;
        bucketCount = Math.min(Math.max(1, span), 366);
    } else if (options.anchorEndDate) {
        const anchor =
            typeof options.anchorEndDate === 'string'
                ? new Date(`${options.anchorEndDate.trim().slice(0, 10)}T12:00:00.000+05:00`)
                : options.anchorEndDate;
        endKey = Number.isFinite(anchor.getTime())
            ? toUtcDateKey(anchor, timeZone)
            : toUtcDateKey(new Date(), timeZone);
    } else {
        endKey = toUtcDateKey(new Date(), timeZone);
    }

    const [endY, endM, endD] = endKey.split('-').map(Number);
    const endUtcMs = Date.UTC(endY, endM - 1, endD);

    const dailyMap = new Map<string, { fee: number; netPnl: number; grossPnl: number }>();
    for (let i = bucketCount - 1; i >= 0; i--) {
        const d = new Date(endUtcMs - i * MS_PER_DAY);
        const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
        dailyMap.set(key, { fee: 0, netPnl: 0, grossPnl: 0 });
    }

    for (const t of trades) {
        const tradeDate = parseTradeTime(t);
        if (!tradeDate) continue;

        const key = toUtcDateKey(tradeDate, timeZone);
        const bucket = dailyMap.get(key);
        if (!bucket) continue;

        const grossPnl = 'grossPnl' in t ? (t.grossPnl || 0) : (t.realizedProfit || 0);
        const feeVal =
            'grossPnl' in t
                ? (t.commission || 0)
                : (t.commission || 0) + (t.serviceFee || 0);

        bucket.grossPnl += grossPnl;
        bucket.fee += feeVal;
        bucket.netPnl += grossPnl - feeVal;
    }

    let runningGrossPnl = 0;
    let totalFees = 0;
    const cumulativePnlData: CustomLineChartInsideData[] = [];
    const breakdownChartData: { day: string; fee: number; pnl: number }[] = [];

    Array.from(dailyMap.entries()).forEach(([dateStr, m], idx) => {
        runningGrossPnl += m.grossPnl;
        totalFees += m.fee;

        const [y, mo, da] = dateStr.split('-').map(Number);
        const label = new Date(Date.UTC(y, mo - 1, da)).toLocaleDateString('en-US', {
            timeZone: 'UTC',
            month: 'short',
            day: 'numeric',
        });

        cumulativePnlData.push({
            id: idx + 1,
            date: label,
            value: Number(runningGrossPnl.toFixed(2)),
            value2: Number(m.grossPnl.toFixed(2)),
        });

        breakdownChartData.push({
            day: label,
            fee: Number(m.fee.toFixed(3)),
            pnl: Number(m.netPnl.toFixed(2)),
        });
    });

    return {
        cumulativePnlData,
        breakdownData: {
            chartData: breakdownChartData,
            totalNetPnl: Number((runningGrossPnl - totalFees).toFixed(2)),
            totalFees: Number(totalFees.toFixed(3)),
        },
    };
}

export function formatTradeDuration(
    openTime?: string | Date | null,
    closeTime?: string | Date | null
): string {
    if (!openTime || !closeTime) return '—';
    const start = new Date(openTime).getTime();
    const end = new Date(closeTime).getTime();
    if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return '—';

    const totalMinutes = Math.floor((end - start) / 60000);
    if (totalMinutes < 1) return '<1m';

    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return `${hours}h ${String(minutes).padStart(2, '0')}m`;
}

export function formatCompactTradeWindow(
    openTime?: string | Date | null,
    closeTime?: string | Date | null
): CompactTradeWindowData {
    const openDate = openTime ? new Date(openTime) : null;
    const closeDate = closeTime ? new Date(closeTime) : null;
    const validOpen = openDate && Number.isFinite(openDate.getTime()) ? openDate : null;
    const validClose = closeDate && Number.isFinite(closeDate.getTime()) ? closeDate : null;

    const fmtTime = (d: Date) =>
        d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
    const fmtShortDate = (d: Date) =>
        d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const fmtFull = (d: Date) =>
        d.toLocaleString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false,
        });

    if (!validOpen && !validClose) {
        return {
            dateLabel: 'N/A',
            openClock: '--:--',
            closeClock: '--:--',
            duration: '—',
            isMultiDay: false,
            isOpen: false,
            tooltip: 'Timestamps unavailable',
        };
    }

    if (validOpen && !validClose) {
        return {
            dateLabel: fmtShortDate(validOpen),
            openClock: fmtTime(validOpen),
            closeClock: 'Open',
            duration: 'Live',
            isMultiDay: false,
            isOpen: true,
            tooltip: `Opened: ${fmtFull(validOpen)} · Position still open`,
        };
    }

    if (!validOpen && validClose) {
        return {
            dateLabel: fmtShortDate(validClose),
            openClock: '--:--',
            closeClock: fmtTime(validClose),
            duration: '—',
            isMultiDay: false,
            isOpen: false,
            tooltip: `Closed: ${fmtFull(validClose)}`,
        };
    }

    const openDayStr = fmtShortDate(validOpen!);
    const closeDayStr = fmtShortDate(validClose!);
    const isSameDay =
        validOpen!.getFullYear() === validClose!.getFullYear() &&
        validOpen!.getMonth() === validClose!.getMonth() &&
        validOpen!.getDate() === validClose!.getDate();
    const isSameMonth =
        validOpen!.getFullYear() === validClose!.getFullYear() &&
        validOpen!.getMonth() === validClose!.getMonth();

    const dateLabel = isSameDay
        ? openDayStr
        : isSameMonth
            ? `${openDayStr}→${validClose!.getDate()}`
            : `${openDayStr}→${closeDayStr}`;

    const duration = formatTradeDuration(validOpen, validClose);

    return {
        dateLabel,
        openClock: fmtTime(validOpen!),
        closeClock: fmtTime(validClose!),
        duration,
        isMultiDay: !isSameDay,
        isOpen: false,
        tooltip: `Open: ${fmtFull(validOpen!)}\nClose: ${fmtFull(validClose!)}\nDuration: ${duration}`,
    };
}
export const ConstructProfileAnalytics = (
    trades: ITrades[],
    days: number,
    options: ConstructAnalyticsOptions = {}
): ProfileAnalytics => {
    const timeZone = options.timeZone ?? 'Asia/Karachi';

    // Single pass: keep valid parsed dates alongside their trades
    const datedTrades: Array<{ trade: ITrades; date: Date; key: string }> = [];
    const reasonCounts = new Map<string, number>();

    for (const trade of trades) {
        const reason = trade.Reason?.trim() || 'Unknown';
        reasonCounts.set(reason, (reasonCounts.get(reason) ?? 0) + 1);

        const date = parseTradeTime(trade);
        if (!date) continue;
        datedTrades.push({ trade, date, key: toUtcDateKey(date, timeZone) });
    }

    let bucketCount = Math.max(1, Math.floor(days) || 1);
    let endKey: string;

    if (options.spanMode === 'trades' && datedTrades.length > 0) {
        const keys = datedTrades.map((item) => item.key).sort();
        const [minY, minM, minD] = keys[0].split('-').map(Number);
        endKey = keys[keys.length - 1];
        const [maxY, maxM, maxD] = endKey.split('-').map(Number);
        const span = Math.round((Date.UTC(maxY, maxM - 1, maxD) - Date.UTC(minY, minM - 1, minD)) / MS_PER_DAY) + 1;
        bucketCount = Math.min(Math.max(1, span), 366);
    } else if (options.anchorEndDate) {
        if (typeof options.anchorEndDate === 'string') {
            const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(options.anchorEndDate.trim());
            endKey = match
                ? `${match[1]}-${match[2]}-${match[3]}`
                : toUtcDateKey(new Date(), timeZone);
        } else {
            endKey = Number.isFinite(options.anchorEndDate.getTime())
                ? toUtcDateKey(options.anchorEndDate, timeZone)
                : toUtcDateKey(new Date(), timeZone);
        }
    } else {
        endKey = toUtcDateKey(new Date(), timeZone);
    }

    const [endY, endM, endD] = endKey.split('-').map(Number);
    const endUtcMs = Date.UTC(endY, endM - 1, endD);

    const dailyMap = new Map<string, { fee: number; netPnl: number; grossPnl: number; reinvest: number }>();
    for (let i = bucketCount - 1; i >= 0; i--) {
        const d = new Date(endUtcMs - i * MS_PER_DAY);
        const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
        dailyMap.set(key, { fee: 0, netPnl: 0, grossPnl: 0, reinvest: 0 });
    }

    for (const { trade, key } of datedTrades) {
        const bucket = dailyMap.get(key);
        if (!bucket) continue;

        const grossPnl = trade.realizedProfit - trade.commission;
        const feeVal = trade.serviceFee;

        bucket.reinvest += trade.isolatedWallet;
        bucket.grossPnl += grossPnl;
        bucket.fee += feeVal;
        bucket.netPnl += (grossPnl - feeVal);
    }

    let runningNetPnl = 0;
    let runningGrossPnl = 0;
    let totalFees = 0;
    const cumulativePnlData: CustomLineChartInsideData[] = [];
    const cumulativeFeeData: CustomLineChartInsideData[] = [];
    const breakdownChartData: { day: string; fee: number; pnl: number, reinvest: number }[] = [];

    let idx = 0;
    for (const [dateStr, m] of dailyMap.entries()) {
        idx += 1;
        runningGrossPnl += m.grossPnl;
        runningNetPnl += m.netPnl;
        totalFees += m.fee;

        const [y, mo, da] = dateStr.split('-').map(Number);
        const label = new Date(Date.UTC(y, mo - 1, da)).toLocaleDateString('en-US', {
            timeZone: 'UTC',
            month: 'short',
            day: 'numeric',
        });

        cumulativePnlData.push({
            id: idx,
            date: label,
            value: Number(runningNetPnl.toFixed(2)),
            value2: Number(m.grossPnl.toFixed(2)),
        });

        cumulativeFeeData.push({
            id: idx,
            date: label,
            value: Number(totalFees.toFixed(2)),
            value2: Number(m.fee.toFixed(2))
        });

        breakdownChartData.push({
            day: label,
            fee: Number(m.fee.toFixed(3)),
            pnl: Number(m.netPnl.toFixed(2)),
            reinvest: Number(m.reinvest.toFixed(2))
        });
    }

    const exitReasonData: PieChartSlice[] = Array.from(reasonCounts.entries())
        .sort((a, b) => b[1] - a[1])
        .map(([name, value]) => ({
            name,
            value,
            formattedValue: `${value} trades`,
        }));

    return {
        cumulativePnlData,
        breakdownData: {
            chartData: breakdownChartData,
            totalNetPnl: Number(runningNetPnl.toFixed(2)),
            totalFees: Number(totalFees.toFixed(3)),
        },
        pieChartData: exitReasonData,
        cumulativeFeeData: cumulativeFeeData
    };
};

export const spanInDays = (fromDate: string | Date, toDate: string | Date): number => {
    const _fromDate = new Date(fromDate);
    const _toDate = new Date(toDate);

    const utcFrom = Date.UTC(_fromDate.getFullYear(), _fromDate.getMonth(), _fromDate.getDate());
    const utcTo = Date.UTC(_toDate.getFullYear(), _toDate.getMonth(), _toDate.getDate());

    return (utcTo - utcFrom) / 86400000 + 1;
}

export const ComputeAnalytics = (trades: ITrades[], transactions: ITransaction[]): AnalyticsSummary => {
    let totalTradeTime = 0;
    let totalLoss = 0;
    let losingTrades = 0;
    let totalProfit = 0;
    let winningTrades = 0;
    let maxAdverseMovePercent = 0;
    let largestLoss = 0;
    let largestWin = 0;
    let netOverallBotProfit = 0;
    let totalCommission = 0;
    let totalInvestedMargin = 0;
    let totalSageFee = 0;
    let worstMaxAdverseMovePercent = 0;
    let longWins = 0;
    let shortWins = 0;
    let totalNotionalVolume = 0;

    const breakdown: { long: sideBreakdownAnalticsSummary; short: sideBreakdownAnalticsSummary } = {
        long: { investedMargin: 0, netProfit: 0, tradesCount: 0, winRate: 0, label: "" },
        short: { investedMargin: 0, netProfit: 0, tradesCount: 0, winRate: 0, label: "" },
    };

    const symbolBreakdown: sideBreakdownAnalticsSummary[] = [];
    // const symbolWinrate: { symbol: string, win: number, lose: number }[] = [];
    const statsBySymbol: Record<string, { win: number, lose: number }> = {};

    for (const trade of trades) {
        if (trade.closeTime && trade.Timestamp) {
            totalTradeTime += Math.floor(
                (new Date(trade.closeTime).getTime() - new Date(trade.Timestamp).getTime()) / 60000
            );
        }

        const isWin = trade.realizedProfit > 0;
        const isLoss = trade.realizedProfit < 0;

        totalNotionalVolume += trade.notional;

        if (isLoss) {
            totalLoss += trade.realizedProfit;
            losingTrades++;
        } else if (isWin) {
            let netProfit = trade.realizedProfit - trade.commission;
            totalProfit += netProfit;
            winningTrades++;
            netOverallBotProfit += (netProfit - trade.serviceFee);
            totalSageFee += trade.serviceFee;
        }

        totalInvestedMargin += trade.isolatedWallet;
        totalCommission += trade.commission;

        if (trade.adverseMove > 0 && trade.entryPrice > 0) {
            const adverseDiff =
                trade.side === Direction.Long
                    ? trade.entryPrice - trade.adverseMove
                    : trade.adverseMove - trade.entryPrice;
            const advPct = (adverseDiff / trade.entryPrice) * 100;
            maxAdverseMovePercent += advPct;
            if (advPct > worstMaxAdverseMovePercent) worstMaxAdverseMovePercent = advPct;
        }

        if (trade.realizedProfit < largestLoss) largestLoss = trade.realizedProfit;
        if (trade.realizedProfit > largestWin) largestWin = trade.realizedProfit;

        if (trade.side === Direction.Long) {
            breakdown.long.investedMargin += trade.isolatedWallet;
            breakdown.long.netProfit += trade.realizedProfit;
            breakdown.long.tradesCount++;
            if (isWin) longWins++;
        } else {
            breakdown.short.investedMargin += trade.isolatedWallet;
            breakdown.short.netProfit += trade.realizedProfit;
            breakdown.short.tradesCount++;
            if (isWin) shortWins++;
        }

        const symbolExists = symbolBreakdown.find((e) => e.label === trade.symbol);
        if (symbolExists) {
            symbolExists.investedMargin += trade.isolatedWallet;
            symbolExists.netProfit += (trade.realizedProfit - trade.commission);
            symbolExists.tradesCount++;
        } else {
            symbolBreakdown.push({
                investedMargin: trade.isolatedWallet,
                label: trade.symbol,
                netProfit: (trade.realizedProfit - trade.commission),
                tradesCount: 1,
                winRate: 0
            });
        }

        if (!statsBySymbol[trade.symbol]) {
            statsBySymbol[trade.symbol] = { win: 0, lose: 0 }
        }

        if (trade.realizedProfit > 0) {
            statsBySymbol[trade.symbol].win += 1;
        } else if (trade.realizedProfit < 0) {
            statsBySymbol[trade.symbol].lose += 1;
        }
    }

    const totalTrades = trades.length;
    const absLoss = Math.abs(totalLoss);
    const totalNetProfit = totalProfit + totalLoss;

    breakdown.long.winRate = breakdown.long.tradesCount > 0 ? (longWins / breakdown.long.tradesCount) * 100 : 0;
    breakdown.short.winRate = breakdown.short.tradesCount > 0 ? (shortWins / breakdown.short.tradesCount) * 100 : 0;

    const latest = trades[0]?.Timestamp;
    const earliest = trades[trades.length - 1]?.Timestamp;
    const diffDays = earliest && latest
        ? Math.max(1, spanInDays(new Date(earliest).toISOString().slice(0, 10), new Date(latest).toISOString().slice(0, 10)))
        : 1;

    for (const [symbol, outcome] of Object.entries(statsBySymbol)) {
        const total = outcome.win + outcome.lose;
        const winRate = total > 0 ? (outcome.win / total) * 100 : 0;
        const symb = symbolBreakdown.find((e) => e.label === symbol);
        if (symb) symb.winRate = winRate;
    }

    return {
        avgHoldMinutes: totalTrades > 0 ? totalTradeTime / totalTrades : 0,
        avgLoss: losingTrades > 0 ? totalLoss / losingTrades : 0,
        avgMaxAdversePercent: totalTrades > 0 ? maxAdverseMovePercent / totalTrades : 0,
        avgWin: winningTrades > 0 ? totalProfit / winningTrades : 0,
        avgTradeNetProfit: totalTrades > 0 ? totalNetProfit / totalTrades : 0,
        largestLoss,
        largestWin,
        losingTrades,
        winningTrades,
        operatorNetAfterFee: netOverallBotProfit,
        profitFactor: absLoss === 0 ? (totalProfit > 0 ? null : 0) : totalProfit / absLoss,
        reinvestmentMultiple: 0,
        totalNotionalVolume: totalNotionalVolume,
        totalCommission,
        totalGrossProfit: totalNetProfit + totalCommission,
        totalInvestedMargin,
        totalNetProfit,
        totalSageFee,
        totalTrades,
        winRate: totalTrades > 0 ? (winningTrades / totalTrades) * 100 : 0,
        worstMaxAdversePercent: worstMaxAdverseMovePercent,
        transactions: transactions || [],
        sideBreakdown: breakdown,
        profitPerDay: parseFloat((totalNetProfit / diffDays).toFixed(2)),
        symbolBreakdown: symbolBreakdown
    };
}