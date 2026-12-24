"use client"
import React from 'react'
import { useAuth } from '../AuthProvider';
import ProfilePage from './ProfilePage';

const UserProfilePage = () => {
    const { user } = useAuth();
    return <ProfilePage BotID={user?.uid} />
}

export default UserProfilePage