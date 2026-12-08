import type { Metadata } from 'next';
import { getSession } from '@/lib/nextauth'
import { redirect } from 'next/navigation';
import React from 'react'
import AuthProvider from '../AuthProvider';

export const metadata: Metadata = {
    title: 'Fees & Invoicing',
    description: 'Platform fee ledger, unpaid fee balances, and payment transaction history.',
};

const FeesLayout = async ({ children }: { children: React.ReactNode }) => {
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

export default FeesLayout