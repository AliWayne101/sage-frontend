import { CustomLineChartInsideData } from "./components/CustomLineChart";
import { PieChartSlice } from "./components/CustomPieChart";
import { ITransaction } from "./schema/transactions";
import { IBinanceAPIKey, IUserInfo } from "./schema/users";

export interface SessionUser {
    name: string;
    uid: string;
    accountType: string;
    email: string;
    requiresTwoFactor: boolean;
    twoFactorVerified: boolean;
}

export interface LineChartData {
    index: number;
    date: string;
    linevalue: number;
    independentvalue: number;
}

export interface HeartbeatActiveTrade {
    entryBarIndex: number;
    orderId: string;
    symbol: string;
    side: Direction;
    entryPrice: number;
    markPrice: number;
    size: number;
    notional: number;
    liqPrice: number;
    marginBuffer: number;
    unrealizedPnl: number;
    roe: number;
    tpPerc: number;
    isoWallet: number;
    adverseMove: number;
    openTime: Date;
}

export interface BotHeartbeat {
    BotID: string;
    Balance: number;
    Demo: boolean;
    Status: string;
    Logs: Log[];
    LatestCandle: Candle;
    Trades: Position[];
    ActiveTrades: HeartbeatActiveTrade[]
}

export interface Log {
    type: "system" | "error" | "order";
    message: string;
    timestamp: Date;
}

export enum Direction {
    Long,
    Short
}
export enum Exchange {
    DEMO,
    LIVE,
    SANDBOX
}

export interface IUserInfoRuntime extends IUserInfo {
    DecryptedAPIKeys: IDecryptedKeys[];
}

export interface IDecryptedKeys extends IBinanceAPIKey {
    DecryptedKey: string;
    DecryptedSecret: string;
}

export type ConfirmationVariant = 'danger' | 'warning' | 'info' | 'primary';
export interface ConfirmationModalDetail {
    label: string;
    value: React.ReactNode;
}

export interface TradeAnalytics {
    cumulativePnlData: CustomLineChartInsideData[];
    breakdownData: {
        chartData: { day: string; fee: number; pnl: number }[];
        totalNetPnl: number;
        totalFees: number;
    };
}

export interface ProfileAnalytics extends TradeAnalytics {
    pieChartData: PieChartSlice[];
    cumulativeFeeData: CustomLineChartInsideData[];
}

export interface TradeMetrics {
    winRate: number,
    totalGrossProfit: number,
    totalCommission: number,
    totalNetProfit: number,
    totalFees: number
}

export interface TradesStatsResults {
    _id: null;
    totalRealizedProfit: number;
    count: number;
    avgProfitPerc: number;
}

export enum BinanceWithdrawalStatus {
    EmailSent = 0,
    Cancelled = 1,
    AwaitingApproval = 2,
    Rejected = 3,
    Processing = 4,
    Failure = 5,
    Completed = 6
}

export interface Strategy {
    name: string;
    description?: string;
    MaxCandlesHistory: number;
    MinBalanceRequired: number;
    KLine: string;
    indicators: Record<string, StrategyIndicators>;
    lifecycle?: LifecycleRule[],
    setup?: {
        long: Record<string, StrategyCondition>,
        short: Record<string, StrategyCondition>
    },
    rules: {
        long: {
            conditions: Record<string, StrategyCondition>,
            filters?: StrategyFilter[][]
        },
        short: {
            conditions: Record<string, StrategyCondition>,
            filters?: StrategyFilter[][]
        }
    },
    risk: {
        risk: number;
        riskType?: 'percent' | 'fixed';
        tpPerc: number;
        slPerc?: number;
        slCondition: SLCondition;
    }
}
export interface LifecycleRule {
    name: string;
    enabled: boolean;
    window?: number;
    [key: string]: any;
}
export enum SLCondition {
    LiquidationLimit,
    DynamicSL
}

export interface StrategyFilter {
    name: string;
    value: boolean;
    multiplier: number;
    lookback?: number;
}

export interface StrategyIndicators {
    enabled: boolean,
    period: number;
    multiplier?: number;
}

export interface StrategyCondition {
    type?: 'above' | 'below' | 'greater' | 'less' | 'bullish' | 'bearish';
    threshold?: number;
    bool?: boolean;
    value?: string;
    multiplier?: number;
}


export type Position = {
    symbol: string;
    uid: string;
    orderId: number;
    entryPrice: number;
    quantity: number;
    side: Direction;
    notional: number;
    isolatedWallet: number;
    liquidationPrice: number;
    commission: number;
    Timestamp?: Date;
    realizedPnl?: number;
    margin: number;
    adverseMove: number;
    entryBarIndex?: number;
    closeBarIndex?: number;
    markPrice?: number;
}

export type Candle = {
    symbol: string;
    open_time: number;
    close_time: number;
    interval: string;
    open: number;
    close: number;
    high: number;
    low: number;
    volume: number;
    barIndex: number | undefined;
}

export type requestType = "POST" | "GET" | "PUT" | "DELETE" | "PATCH";


export interface BacktestOptions {
    days?: number;
    initialBalance?: number;
    leverage?: number;
    symbol?: string;
    isTrailing?: boolean;
    targetStrategies?: Strategy[];
}

export interface BacktestTrade {
    side: "LONG" | "SHORT";
    entryPrice: number;
    exitPrice: number;
    entryTime: number;
    exitTime: number;
    durationBars: number;
    grossPnl: number;
    netPnl: number;
    commission: number;
    roePercent: number;
    reason: string;
}

export interface StrategyBacktestResult {
    strategyName: string;
    description?: string;
    timeframe: string;
    startingBalance: number;
    endingBalance: number;
    netProfit: number;
    netProfitPercent: number;
    compounded: boolean;
    riskConfig: {
        risk: number;
        riskType: string;
        tpPerc: number;
        slPerc?: number;
        slCondition: string;
        isTrailing: boolean;
    };
    metrics: {
        totalTrades: number;
        wins: number;
        losses: number;
        winRatePercent: number;
        profitFactor: number;
        maxDrawdownPercent: number;
        maxDrawdownUSDT: number;
        totalFeesPaid: number;
        totalCommissionsPaid: number;
        avgTradeDurationBars: number;
        avgTradePnL: number;
        largestWin: number;
        largestLoss: number;
    };
    breakdown: {
        long: { total: number; wins: number; winRatePercent: number };
        short: { total: number; wins: number; winRatePercent: number };
    };
    recentTrades: BacktestTrade[];
}

export interface BacktestSummary {
    symbol: string;
    timeframe: string;
    period: {
        days: number;
        totalCandles: number;
        from: Date;
        to: Date;
    };
    bestStrategy: string;
    serviceFee: number;
    rankedResults: StrategyBacktestResult[];
}

export type ChangePasswordResult =
    | { success: true; message: string }
    | { success: false; error: string };


export interface CompactTradeWindowData {
    dateLabel: string;
    openClock: string;
    closeClock: string;
    duration: string;
    isMultiDay: boolean;
    isOpen: boolean;
    tooltip: string;
}

export interface AnalyticsSummary {
    totalTrades: number;
    winningTrades: number;
    losingTrades: number;
    winRate: number;
    profitFactor: number | null;
    totalInvestedMargin: number;
    totalNotionalVolume: number;
    reinvestmentMultiple: number;
    totalGrossProfit: number;
    totalCommission: number;
    totalNetProfit: number; // Gross profit minus exchange commission (pre-Sage fee)
    totalSageFee: number; // Computed at feeRate% of positive net profit
    operatorNetAfterFee: number;
    avgTradeNetProfit: number;
    avgWin: number;
    avgLoss: number;
    largestWin: number;
    largestLoss: number;
    avgHoldMinutes: number;
    avgMaxAdversePercent: number;
    worstMaxAdversePercent: number;
    profitPerDay: number;
    sideBreakdown: {
        long: sideBreakdownAnalticsSummary,
        short: sideBreakdownAnalticsSummary
    };
    symbolBreakdown: sideBreakdownAnalticsSummary[],
    transactions: ITransaction[];
}

export interface sideBreakdownAnalticsSummary {
    label: string;
    tradesCount: number;
    netProfit: number;
    winRate: number;
    investedMargin: number;
}