"use client"
import React from 'react'
import { useParams } from 'next/navigation';
import ProfilePage from '../ProfilePage';

const TargetUserProfile = () => {
    const params = useParams<{ botid: string }>();
    const botid = params.botid;
    return <ProfilePage BotID={botid} />
}

export default TargetUserProfile