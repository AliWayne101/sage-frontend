import type { Metadata } from 'next';
import { getUserByBotID } from '@/app/actions/user.actions';
import AuthProvider from '@/app/AuthProvider';
import { SUPER_USER_ROLE } from '@/constants';
import { getSession } from '@/lib/nextauth'
import { redirect } from 'next/navigation';
import React from 'react'

interface PerformanceLayoutProps {
    children: React.ReactNode,
    params: Promise<{ botid: string }>
}

export async function generateMetadata({
    params,
}: {
    params: Promise<{ botid: string }>;
}): Promise<Metadata> {
    const { botid } = await params;
    return {
        title: `Performance`,
        description: `Live dashboard inspection, metrics, and state monitoring`,
    };
}

const PerformanceLayout = async ({ children, params }: PerformanceLayoutProps) => {
    const session = await getSession();
    const user = session?.user ?? null;
    const { botid } = await params;
    if (!user) {
        redirect('/');
    }

    if (user.accountType !== SUPER_USER_ROLE)
        redirect('/');

    if (user.requiresTwoFactor && !user.twoFactorVerified) {
        redirect("/verify-2fa");
    }

    const botUser = await getUserByBotID(botid);
    if (!botUser) {
        redirect('/404');
    }

    if (user.accountType !== SUPER_USER_ROLE) {
        redirect('/dashboard');
    }

    return (
        <AuthProvider user={user}>
            {children}
        </AuthProvider>
    )
}

export default PerformanceLayout