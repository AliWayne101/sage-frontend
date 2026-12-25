"use client"
import { AnalyticsSummary, IUserInfoRuntime, ProfileAnalytics } from '@/interfaces';
import UserProfile, { getIsoDateOffset } from '@/section/UserProfile';
import React, { useCallback, useEffect, useRef, useState } from 'react'
import { getUserByBotID } from '../actions/user.actions';
import FullScreenLoading from '@/section/FullScreenLoading';
import { getUserTrades } from '../actions/trades.actions';
import { getTransactionsByTimeRange } from '../actions/transactions.actions';
import { ComputeAnalytics, ConstructProfileAnalytics, spanInDays } from '@/utils';

export type DatePreset = 'weekly' | '30d' | 'all' | 'custom';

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
    const [activePreset, setActivePreset] = useState<DatePreset>("weekly");
    const initialLoadBotRef = useRef<string | null>(null);
    const requestSeqRef = useRef(0);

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
            const diffDays = spanInDays(from, to);
            const _summary = ComputeAnalytics(trades, transactions || []);
            const analytics = ConstructProfileAnalytics(trades, diffDays);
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

    useEffect(() => {
        if (!BotID) return;
        let cancelled = false;

        (async () => {
            const _user = await getUserByBotID(BotID);
            if (!cancelled) setUser(_user);
        })();

        return () => {
            cancelled = true;
        };
    }, [BotID]);

    useEffect(() => {
        if (!User?.BotID) return;
        if (initialLoadBotRef.current === User.BotID) return;
        initialLoadBotRef.current = User.BotID;
        LoadData(targetDates.from, targetDates.to);
    }, [User, LoadData, targetDates.from, targetDates.to]);

    const handleApplyDates = useCallback((from: string, to: string) => {
        setTargetDates({ from, to });
        LoadData(from, to);
    }, [LoadData]);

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
        onApplyDates={handleApplyDates}
        targetDates={targetDates}
        error={error}
        activePreset={activePreset}
        setActivePreset={setActivePreset}
    />
}

export default ProfilePage