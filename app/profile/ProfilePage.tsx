"use client"
import { AnalyticsSummary, Direction, IUserInfoRuntime, ProfileAnalytics, sideBreakdownAnalticsSummary } from '@/interfaces';
import UserProfile, { getIsoDateOffset } from '@/section/UserProfile';
import React, { useCallback, useEffect, useRef, useState } from 'react'
import { getUserByBotID } from '../actions/user.actions';
import FullScreenLoading from '@/section/FullScreenLoading';
import { getUserTrades } from '../actions/trades.actions';
import { getTransactionsByTimeRange } from '../actions/transactions.actions';
import { ConstructProfileAnalytics, spanInDays } from '@/utils';

const ProfilePage = ({ BotID }: { BotID: string | undefined }) => {
    const [User, setUser] = useState<IUserInfoRuntime | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [summary, setSummary] = useState<AnalyticsSummary | undefined>(undefined);
    const [chartData, setChartData] = useState<ProfileAnalytics | undefined>(undefined);
    const [targetDates, setTargetDates] = useState({
        from: getIsoDateOffset(6),
        to: getIsoDateOffset(0)
    });
    const requestSeqRef = useRef(0);

    useEffect(() => {
        if (!BotID) return;
        const getUser = async () => {
            const _user = await getUserByBotID(BotID);
            setUser(_user);
        }
        getUser();
    }, [BotID])

    useEffect(() => {
        if (!User) return;
        LoadData();
    }, [User])

    const UpdateTargetDate = (from: string, to: string) => {
        setTargetDates({ from, to });
    }

    const LoadData = useCallback(async (from = targetDates.from, to = targetDates.to) => {
        if (!User) return;
        const seq = ++requestSeqRef.current;

        try {
            setIsLoading(true);

            const [trades, transactions] = await Promise.all([
                getUserTrades(User.BotID, { fromDate: from, toDate: to }),
                getTransactionsByTimeRange(User.BotID, from, to),
            ]);

            // Ignore stale response if user switched preset/dates while fetching
            if (seq !== requestSeqRef.current) return;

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

            const breakdown: { long: sideBreakdownAnalticsSummary; short: sideBreakdownAnalticsSummary } = {
                long: { investedMargin: 0, netProfit: 0, tradesCount: 0, winRate: 0 },
                short: { investedMargin: 0, netProfit: 0, tradesCount: 0, winRate: 0 },
            };

            for (const trade of trades) {
                if (trade.closeTime && trade.Timestamp) {
                    totalTradeTime += Math.floor(
                        (new Date(trade.closeTime).getTime() - new Date(trade.Timestamp).getTime()) / 60000
                    );
                }

                const isWin = trade.realizedProfit > 0;
                const isLoss = trade.realizedProfit < 0;

                if (isLoss) {
                    totalLoss += trade.realizedProfit;
                    losingTrades++;
                } else if (isWin) {
                    totalProfit += trade.realizedProfit;
                    winningTrades++;
                    netOverallBotProfit += trade.realizedProfit - trade.serviceFee;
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
            }

            const totalTrades = trades.length;
            const absLoss = Math.abs(totalLoss);
            const totalNetProfit = totalProfit + totalLoss;

            breakdown.long.winRate = breakdown.long.tradesCount > 0 ? (longWins / breakdown.long.tradesCount) * 100 : 0;
            breakdown.short.winRate = breakdown.short.tradesCount > 0 ? (shortWins / breakdown.short.tradesCount) * 100 : 0;

            const _summary: AnalyticsSummary = {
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
                totalNotionalVolume: 0,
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
            };

            const analytics = ConstructProfileAnalytics(trades, spanInDays(from, to));
            console.log(analytics);
            setChartData(analytics);
            setError(null);
            setSummary(_summary);
        } catch {
            if (seq === requestSeqRef.current) {
                setError("Unable to load the data");
            }
        } finally {
            if (seq === requestSeqRef.current) {
                setIsLoading(false);
            }
        }
    }, [User, targetDates.from, targetDates.to]);

    if (!User || isLoading) {
        return <FullScreenLoading message="FETCHING DATA..." />;
    }

    return <UserProfile
        userObj={User}
        summary={summary}
        chartData={{
            LineChartData: chartData?.cumulativePnlData || [],
            BarChartData: chartData?.breakdownData.chartData || [],
            PieChartData: chartData?.pieChartData || []
        }}
        targetDates={targetDates}
        error={error}
        updateTargetDates={UpdateTargetDate}
        loadData={LoadData}
    />
}

export default ProfilePage