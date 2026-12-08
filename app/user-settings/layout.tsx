import type { Metadata } from 'next';
import { getSession } from '@/lib/nextauth'
import { redirect } from 'next/navigation';
import React from 'react'
import AuthProvider from '../AuthProvider';

export const metadata: Metadata = {
    title: 'User Settings',
    description: 'Manage Binance API keys, leverage parameters, risk controls, and execution environment.',
};

const UserSettingsLayout = async ({ children }: { children: React.ReactNode }) => {
    const session = await getSession();
    const user = session?.user ?? null;
    if (!user) {
        redirect('/');
    }

    if (user.requiresTwoFactor && !user.twoFactorVerified) {
        redirect("/verify-2fa");
    }

    return (
        <AuthProvider user={user}>
            {children}
        </AuthProvider>
    )
}

export default UserSettingsLayout