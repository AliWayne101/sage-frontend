import type { Metadata } from 'next';
import { getSession } from '@/lib/nextauth'
import { redirect } from 'next/navigation';
import React from 'react'
import AuthProvider from '../AuthProvider';

export const metadata: Metadata = {
    title: 'Verify 2FA',
    description: 'Verify your two-factor authentication code.',
};

const Verify2faLayout = async ({ children }: { children: React.ReactNode }) => {
    const session = await getSession();
    const user = session?.user ?? null;

    if (!user) {
        redirect('/');
    }

    if (!user.requiresTwoFactor || user.twoFactorVerified) {
        redirect('/dashboard');
    }

    return (
        <AuthProvider user={user}>
            {children}
        </AuthProvider>
    );
}

export default Verify2faLayout