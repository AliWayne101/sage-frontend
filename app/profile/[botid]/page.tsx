"use client"
import { useAuth } from '@/app/AuthProvider';
import FullScreenLoading from '@/section/FullScreenLoading';
import { useParams } from 'next/navigation';
import React from 'react'

const TargetUserProfile = () => {
    const params = useParams<{ botid: string }>();
    const botid = params.botid;
    if (!botid) {
        return <FullScreenLoading message="AUTHENTICATING SESSION..." />;
    }
    return "Profile"
}

export default TargetUserProfile