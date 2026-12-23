"use client"
import React, { useEffect, useState } from 'react'
import { useAuth } from '../AuthProvider';
import FullScreenLoading from '@/section/FullScreenLoading';
import { IUserInfoRuntime } from '@/interfaces';
import { getUserByBotID } from '../actions/user.actions';
import UserProfile, { getIsoDateOffset } from '@/section/UserProfile';

const UserProfilePage = () => {
    const { user } = useAuth();
    const [User, setUser] = useState<IUserInfoRuntime | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [targetDates, setTargetDates] = useState({
        from: getIsoDateOffset(6),
        to: getIsoDateOffset(0)
    });

    useEffect(() => {
        if (!user) return;
        const getUser = async () => {
            const _user = await getUserByBotID(user.uid);
            setUser(_user);
        }
        getUser();
    }, [user])

    const UpdateTargetDate = (from: string, to: string) => {
        setTargetDates({ from, to });
    }

    const LoadData = () => {

    }

    if (!User) {
        return <FullScreenLoading message="FETCHING DATA..." />;
    }

    return <UserProfile
        userObj={User}
        PaidFee={0}
        summary={undefined}
        chartData={{
            LineChartData: [],
            BarChartData: {
                data: [],
                metric: []
            },
            PieChartData: []
        }}
        targetDates={targetDates}
        error={error}
        updateTargetDates={UpdateTargetDate}
        loadData={LoadData}
    />
}

export default UserProfilePage