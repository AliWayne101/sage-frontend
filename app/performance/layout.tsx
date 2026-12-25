import type { Metadata } from 'next';
import { getSession } from '@/lib/nextauth'
import { redirect } from 'next/navigation';
import React from 'react'
import AuthProvider from '../AuthProvider';
import { SUPER_USER_ROLE } from '@/constants';

export const metadata: Metadata = {
    title: 'Performance',
    description: 'Analytical Performance for each individual user',
};

const PerformanceLayout = async ({ children }: { children: React.ReactNode }) => {
    const session = await getSession();
    const user = session?.user ?? null;
    if (!user) {
        redirect('/');
    }

    if (user.accountType !== SUPER_USER_ROLE)
        redirect('/dashboard');

    if (user.requiresTwoFactor && !user.twoFactorVerified) {
        redirect("/verify-2fa");
    }
    return (
        <AuthProvider user={user}>
            {children}
        </AuthProvider>
    )
}

export default PerformanceLayout