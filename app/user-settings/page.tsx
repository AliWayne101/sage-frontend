"use client"
import { AlertCircle, ArrowLeft, RefreshCw, ShieldCheck, ShieldOff, Lock, CheckCircle2, EyeOff, Eye, CheckCheck, QrCode, KeyRound, Check, Copy, Download } from 'lucide-react';
import { useRouter } from 'next/navigation';
import React, { useEffect, useState } from 'react'
import { useAuth } from '../AuthProvider';
import { changePassword, getUserByEmail } from '../actions/user.actions';
import { IUserInfoRuntime } from '@/interfaces';
import Footer from '@/section/Footer';
import { disableTwoFactor, setupOrRotateTwoFactor, verifyTwoFactorCode } from '../actions/twofa.actions';

function isSafePngDataUrl(url?: string): boolean {
    return typeof url === 'string' && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(url);
}

function formatSecretGroups(secret: string): string {
    return secret.replace(/(.{4})/g, '$1 ').trim();
}

const UserSettings = () => {
    const [statusError, setStatusError] = useState<string | null>(null);
    const [User, setUser] = useState<IUserInfoRuntime | null>(null);
    const [isLoadingStatus, setIsLoadingStatus] = useState(true);
    const [passwordFeedback, setPasswordFeedback] = useState<{
        type: 'success' | 'error';
        text: string;
    } | null>(null);
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showCurrentPw, setShowCurrentPw] = useState(false);
    const [showNewPw, setShowNewPw] = useState(false);
    const [showConfirmPw, setShowConfirmPw] = useState(false);
    const [isSavingPassword, setIsSavingPassword] = useState(false);
    const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string | null>(null);
    const [secretBase32, setSecretBase32] = useState<string | null>(null);
    const [showRawSecret, setShowRawSecret] = useState(true);
    const [backupCodes, setBackupCodes] = useState<string[]>([]);
    const [is2FALoading, setIs2FALoading] = useState(false);
    const [twoFactorFeedback, setTwoFactorFeedback] = useState<{
        type: 'success' | 'error';
        text: string;
    } | null>(null);

    // Clipboard copy feedback
    const [copiedSecret, setCopiedSecret] = useState(false);
    const [copiedBackupCodes, setCopiedBackupCodes] = useState(false);


    // Live Verification Check State
    const [verifyCodeInput, setVerifyCodeInput] = useState('');
    const [isVerifyingCode, setIsVerifyingCode] = useState(false);
    const [verifyFeedback, setVerifyFeedback] = useState<{
        type: 'success' | 'error';
        text: string;
    } | null>(null);


    const router = useRouter();
    const { user } = useAuth();

    useEffect(() => {
        setIsLoadingStatus(true);
        if (!user) return;
        const loadUser = async () => {
            try {
                const data = await getUserByEmail(user.email);
                if (!data) {
                    setStatusError("Unable to load the user data");
                    return;
                }
                setUser(data);
            } catch (error) {
                console.error("Failed to load user:", error);
                setStatusError("Failed to load user data");
            } finally {
                setIsLoadingStatus(false);
            }
        }
        loadUser();
    }, [user])

    const passwordsMatch = newPassword.length > 0 && newPassword === confirmPassword;
    const passwordLongEnough = newPassword.length >= 6;
    const isTwoFactorEnabled = Boolean(User?.TwoFA?.TwoFactorEnabled);
    const recoveryCodesRemaining =
        backupCodes.length > 0
            ? backupCodes.length
            : (User?.TwoFA?.TwoFactorRecoveryCodes?.length ?? 0);

    const handlePasswordSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setPasswordFeedback(null);
        if (!user) {
            setPasswordFeedback({ type: 'error', text: 'Please try again' });
            return;
        }
        if (!currentPassword) {
            setPasswordFeedback({ type: 'error', text: 'Enter your current password.' });
            return;
        }
        if (!passwordLongEnough) {
            setPasswordFeedback({ type: 'error', text: 'New password must be at least 6 characters.' });
            return;
        }
        if (!passwordsMatch) {
            setPasswordFeedback({ type: 'error', text: 'New password and confirmation do not match.' });
            return;
        }
        setIsSavingPassword(true);
        try {
            setPasswordFeedback({ type: 'error', text: 'Password update action is not connected yet.' });
            const result = await changePassword(currentPassword, newPassword, user.email);
            if (result.success) {
                setPasswordFeedback({ type: 'success', text: result.message });
            } else {
                setPasswordFeedback({ type: 'error', text: result.error });
            }
        } finally {
            setIsSavingPassword(false);
        }
    };

    const handleToggle2FA = async () => {
        if (isTwoFactorEnabled) {
            await handleTurnOff2FA();
        } else {
            await handleTurnOn2FA(false);
        }
    };

    const handleTurnOn2FA = async (rotate = false) => {
        setIs2FALoading(true);
        setTwoFactorFeedback(null);
        setVerifyFeedback(null);
        try {
            const res = await setupOrRotateTwoFactor(rotate);
            if (!res.success) {
                setTwoFactorFeedback({ type: 'error', text: res.error || 'Failed to enable 2FA.' });
                return;
            }
            setQrCodeDataUrl(res.qrCodeDataUrl);
            setSecretBase32(res.secretBase32);
            setBackupCodes(res.recoveryCodes);
            setShowRawSecret(true);
            setUser((prev) =>
                prev
                    ? {
                        ...prev,
                        TwoFA: {
                            TwoFactorEnabled: true,
                            TwoFactorSecret: prev.TwoFA?.TwoFactorSecret ?? null,
                            TwoFactorRecoveryCodes: Array(res.recoveryCodes.length).fill(''),
                        },
                    }
                    : prev
            );
            setTwoFactorFeedback({
                type: 'success',
                text: rotate
                    ? 'Rotated authenticator secret and generated 8 new recovery codes. Scan the new QR code.'
                    : 'Google Authenticator enabled. Scan the QR code and save your 8 recovery codes.',
            });
        } catch (err: any) {
            setTwoFactorFeedback({
                type: 'error',
                text: err?.message || 'Error configuring two-factor authentication.',
            });
        } finally {
            setIs2FALoading(false);
        }
    };

    const handleTurnOff2FA = async () => {
        setIs2FALoading(true);
        setTwoFactorFeedback(null);
        setVerifyFeedback(null);
        try {
            const res = await disableTwoFactor();
            if (!res.success) {
                setTwoFactorFeedback({ type: 'error', text: res.error || 'Failed to disable 2FA.' });
                return;
            }
            setQrCodeDataUrl(null);
            setSecretBase32(null);
            setBackupCodes([]);
            setVerifyCodeInput('');
            setUser((prev) =>
                prev
                    ? {
                        ...prev,
                        TwoFA: {
                            TwoFactorEnabled: false,
                            TwoFactorSecret: null,
                            TwoFactorRecoveryCodes: [],
                        },
                    }
                    : prev
            );
            setTwoFactorFeedback({
                type: 'success',
                text: 'Google Authenticator two-factor authentication has been turned off.',
            });
        } catch (err: any) {
            setTwoFactorFeedback({
                type: 'error',
                text: err?.message || 'Error disabling two-factor authentication.',
            });
        } finally {
            setIs2FALoading(false);
        }
    };

    const handleFetchCredentials = async (rotate: boolean) => {
        await handleTurnOn2FA(rotate);
    };

    const handleCopySecret = async () => {
        if (!secretBase32) return;
        await navigator.clipboard.writeText(secretBase32);
        setCopiedSecret(true);
        setTimeout(() => setCopiedSecret(false), 2000);
    };

    const handleVerifySyncCode = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!verifyCodeInput.trim()) return;
        setIsVerifyingCode(true);
        setVerifyFeedback(null);
        try {
            const res = await verifyTwoFactorCode(verifyCodeInput);
            if (!res.success) {
                setVerifyFeedback({ type: 'error', text: res.error || 'Code verification failed.' });
                return;
            }
            const nextRemaining = res.backupCodesRemaining ?? recoveryCodesRemaining;
            setUser((prev) =>
                prev && prev.TwoFA
                    ? {
                        ...prev,
                        TwoFA: {
                            ...prev.TwoFA,
                            TwoFactorRecoveryCodes: Array(nextRemaining).fill(''),
                        },
                    }
                    : prev
            );
            setVerifyFeedback({
                type: 'success',
                text: 'Code verified successfully against your encrypted authenticator secret.',
            });
            setVerifyCodeInput('');
        } catch (err: any) {
            setVerifyFeedback({
                type: 'error',
                text: err?.message || 'Verification request failed.',
            });
        } finally {
            setIsVerifyingCode(false);
        }
    };

    const handleCopyBackupCodes = async () => {
        if (backupCodes.length === 0) return;
        await navigator.clipboard.writeText(backupCodes.join('\n'));
        setCopiedBackupCodes(true);
        setTimeout(() => setCopiedBackupCodes(false), 2000);
    };

    const handleDownloadBackupCodes = () => {
        if (backupCodes.length === 0) return;
        const content = [
            'SAGE Two-Factor Recovery Codes',
            `Account: ${User?.Email || user?.email || ''}`,
            'Each code can be used once if you lose access to Google Authenticator.',
            '',
            ...backupCodes.map((c, i) => `${i + 1}. ${c}`),
        ].join('\n');
        const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `sage-2fa-recovery-codes-${user?.uid || 'account'}.txt`;
        a.click();
        URL.revokeObjectURL(url);
    };

    return (
        <div className="min-h-screen bg-[#09090b] text-zinc-100 flex flex-col font-sans">
            {/* Top Bar */}
            <header className="sticky top-0 z-30 bg-[#0c0c0e]/95 backdrop-blur border-b border-[#27272a] px-4 lg:px-8 py-3 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                    <button
                        type="button"
                        onClick={() => router.push('/dashboard')}
                        className="px-3 py-1.5 rounded bg-zinc-900 border border-[#27272a] hover:bg-zinc-800 text-zinc-300 transition-colors flex items-center gap-1.5 text-xs font-mono whitespace-nowrap shrink-0 cursor-pointer"
                    >
                        <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                        <span>Back to Dashboard</span>
                    </button>
                    <div className="h-4 w-px bg-zinc-800 hidden sm:block" />
                    <div className="min-w-0">
                        <h1 className="text-sm font-semibold text-white tracking-tight truncate">
                            User Settings
                        </h1>
                        <p className="text-[11px] text-zinc-400 font-mono truncate">
                            {user?.email} · {user?.uid}
                        </p>
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 lg:px-8 py-6 sm:py-8 space-y-6">
                {/* Account Overview Strip */}
                <section className="bg-[#121214] border border-[#27272a] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                        <h2 className="text-base font-semibold text-white tracking-tight">
                            {user?.name}
                        </h2>
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono text-zinc-400">
                            <span>{user?.email}</span>
                            <span aria-hidden="true" className="text-zinc-600">·</span>
                            <span>Bot ID: {user?.uid}</span>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 text-xs font-mono whitespace-nowrap shrink-0">
                        {isLoadingStatus ? (
                            <span className="text-zinc-400 flex items-center gap-1.5">
                                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                <span>Loading security status...</span>
                            </span>
                        ) : isTwoFactorEnabled ? (
                            <span className="text-emerald-400 flex items-center gap-1.5 font-medium">
                                <ShieldCheck className="w-4 h-4 shrink-0" />
                                <span>Google Authenticator Enabled</span>
                            </span>
                        ) : (
                            <span className="text-zinc-400 flex items-center gap-1.5">
                                <ShieldOff className="w-4 h-4 shrink-0 text-zinc-500" />
                                <span>Google Authenticator Off</span>
                            </span>
                        )}
                    </div>
                </section>

                {statusError && (
                    <div className="p-3.5 bg-rose-950/40 border border-rose-800/80 rounded-lg text-rose-300 text-xs font-mono flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                        <span>{statusError}</span>
                    </div>
                )}

                {/* Two-Column Workspace: Password & Google Authenticator */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {/* Left Column: Change Password */}
                    <section className="lg:col-span-5 bg-[#121214] border border-[#27272a] rounded-xl p-5 sm:p-6 space-y-5">
                        <div className="border-b border-[#27272a] pb-4 flex items-center justify-between gap-3">
                            <div>
                                <h2 className="text-sm font-semibold text-white tracking-tight">
                                    Change Password
                                </h2>
                                <p className="text-xs text-zinc-400 mt-0.5">
                                    Update your terminal sign-in passphrase
                                </p>
                            </div>
                            <Lock className="w-4 h-4 text-zinc-400 shrink-0" />
                        </div>

                        {passwordFeedback && (
                            <div
                                className={`p-3 rounded-lg border text-xs font-mono flex items-center gap-2 ${passwordFeedback.type === 'success'
                                    ? 'bg-emerald-950/40 border-emerald-800/80 text-emerald-300'
                                    : 'bg-rose-950/40 border-rose-800/80 text-rose-300'
                                    }`}
                            >
                                {passwordFeedback.type === 'success' ? (
                                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                                ) : (
                                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                                )}
                                <span>{passwordFeedback.text}</span>
                            </div>
                        )}

                        <form onSubmit={handlePasswordSubmit} className="space-y-4">
                            <div className="space-y-1.5">
                                <label className="text-xs font-mono text-zinc-300 block">
                                    Current Password
                                </label>
                                <div className="relative">
                                    <input
                                        type={showCurrentPw ? 'text' : 'password'}
                                        value={currentPassword}
                                        onChange={(e) => setCurrentPassword(e.target.value)}
                                        placeholder="Enter current password"
                                        autoComplete="current-password"
                                        className="w-full bg-[#09090b] border border-[#27272a] focus:border-blue-500 rounded-md px-3 py-2 pr-10 text-xs font-mono text-zinc-100 placeholder-zinc-600 outline-none transition-colors"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowCurrentPw((v) => !v)}
                                        aria-label={showCurrentPw ? 'Hide current password' : 'Show current password'}
                                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 cursor-pointer"
                                    >
                                        {showCurrentPw ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                    </button>
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-xs font-mono text-zinc-300 block">
                                    New Password
                                </label>
                                <div className="relative">
                                    <input
                                        type={showNewPw ? 'text' : 'password'}
                                        value={newPassword}
                                        onChange={(e) => setNewPassword(e.target.value)}
                                        placeholder="Minimum 6 characters"
                                        autoComplete="new-password"
                                        className="w-full bg-[#09090b] border border-[#27272a] focus:border-blue-500 rounded-md px-3 py-2 pr-10 text-xs font-mono text-zinc-100 placeholder-zinc-600 outline-none transition-colors"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowNewPw((v) => !v)}
                                        aria-label={showNewPw ? 'Hide new password' : 'Show new password'}
                                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 cursor-pointer"
                                    >
                                        {showNewPw ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                    </button>
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-xs font-mono text-zinc-300 block">
                                    Confirm New Password
                                </label>
                                <div className="relative">
                                    <input
                                        type={showConfirmPw ? 'text' : 'password'}
                                        value={confirmPassword}
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                        placeholder="Re-enter new password"
                                        autoComplete="new-password"
                                        className="w-full bg-[#09090b] border border-[#27272a] focus:border-blue-500 rounded-md px-3 py-2 pr-10 text-xs font-mono text-zinc-100 placeholder-zinc-600 outline-none transition-colors"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowConfirmPw((v) => !v)}
                                        aria-label={showConfirmPw ? 'Hide confirm password' : 'Show confirm password'}
                                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 cursor-pointer"
                                    >
                                        {showConfirmPw ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                    </button>
                                </div>
                            </div>

                            <div className="pt-1 space-y-1 text-[11px] font-mono text-zinc-500">
                                <div className={`flex items-center gap-1.5 ${passwordLongEnough ? 'text-emerald-400' : 'text-zinc-500'}`}>
                                    {passwordLongEnough
                                        ? <CheckCheck className="w-3.5 h-3.5 shrink-0" />
                                        : <AlertCircle className="w-3.5 h-3.5 shrink-0" />}
                                    <span>At least 6 characters</span>
                                </div>
                                <div className={`flex items-center gap-1.5 ${passwordsMatch ? 'text-emerald-400' : 'text-zinc-500'}`}>
                                    {passwordsMatch
                                        ? <CheckCheck className="w-3.5 h-3.5 shrink-0" />
                                        : <AlertCircle className="w-3.5 h-3.5 shrink-0" />}
                                    <span>Confirmation matches new password</span>
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={isSavingPassword}
                                className="w-full py-2.5 px-4 rounded-md bg-blue-600 hover:bg-blue-500 disabled:bg-zinc-800 disabled:text-zinc-500 text-white text-xs font-mono font-semibold transition-colors flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
                            >
                                {isSavingPassword ? (
                                    <>
                                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                        <span>Updating Password...</span>
                                    </>
                                ) : (
                                    <span>Update Password</span>
                                )}
                            </button>
                        </form>
                    </section>

                    {/* Right Column: Google Authenticator & Backup Codes */}
                    <section className="lg:col-span-7 bg-[#121214] border border-[#27272a] rounded-xl p-5 sm:p-6 space-y-6">
                        {/* Header + On/Off Switch */}
                        <div className="border-b border-[#27272a] pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div>
                                <h2 className="text-sm font-semibold text-white tracking-tight">
                                    Google Authenticator (2FA)
                                </h2>
                                <p className="text-xs text-zinc-400 mt-0.5">
                                    Pair your authenticator app with QR code or secret key and save one-time backup codes
                                </p>
                            </div>

                            <div className="flex items-center gap-3 shrink-0">
                                <span className="text-xs font-mono text-zinc-400">
                                    {isTwoFactorEnabled ? 'Enabled' : 'Disabled'}
                                </span>
                                <button
                                    type="button"
                                    role="switch"
                                    aria-checked={isTwoFactorEnabled}
                                    aria-label="Toggle Google Authenticator"
                                    onClick={handleToggle2FA}
                                    disabled={is2FALoading}
                                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer disabled:opacity-50 ${isTwoFactorEnabled ? 'bg-emerald-600' : 'bg-zinc-700'
                                        }`}
                                >
                                    <span
                                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${isTwoFactorEnabled ? 'translate-x-6' : 'translate-x-1'}`}
                                    />
                                </button>
                            </div>
                        </div>

                        {twoFactorFeedback && (
                            <div
                                className={`p-3 rounded-lg border text-xs font-mono flex items-center gap-2 ${twoFactorFeedback.type === 'success'
                                    ? 'bg-emerald-950/40 border-emerald-800/80 text-emerald-300'
                                    : 'bg-rose-950/40 border-rose-800/80 text-rose-300'
                                    }`}
                            >
                                {twoFactorFeedback.type === 'success' ? (
                                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                                ) : (
                                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                                )}
                                <span>{twoFactorFeedback.text}</span>
                            </div>
                        )}

                        {/* When 2FA is OFF */}
                        {!isTwoFactorEnabled ? (
                            <div className="py-6 flex flex-col items-start gap-4">
                                <p className="text-xs text-zinc-300 leading-relaxed max-w-xl">
                                    Turn on Google Authenticator to generate a scannable QR code, a manual Base32 secret key, and 8 single-use recovery backup codes for this account.
                                </p>
                                <button
                                    type="button"
                                    onClick={() => handleTurnOn2FA(false)}
                                    disabled={is2FALoading}
                                    className="px-4 py-2.5 rounded-md bg-emerald-600 hover:bg-emerald-500 disabled:bg-zinc-800 disabled:text-zinc-500 text-white text-xs font-mono font-semibold transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                                >
                                    {is2FALoading ? (
                                        <>
                                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                            <span>Enabling Authenticator...</span>
                                        </>
                                    ) : (
                                        <>
                                            <ShieldCheck className="w-4 h-4" />
                                            <span>Turn On Google Authenticator</span>
                                        </>
                                    )}
                                </button>
                            </div>
                        ) : (
                            <div className="space-y-6">
                                {/* Action Toolbar */}
                                <div className="flex flex-wrap items-center gap-2.5">
                                    <button
                                        type="button"
                                        onClick={() => handleFetchCredentials(false)}
                                        disabled={is2FALoading}
                                        className="px-3.5 py-2 rounded-md bg-blue-600 hover:bg-blue-500 disabled:bg-zinc-800 text-white text-xs font-mono font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                                    >
                                        <QrCode className="w-3.5 h-3.5" />
                                        <span>{qrCodeDataUrl ? 'Refresh QR & Backup Codes' : 'Fetch QR, Secret & Backup Codes'}</span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => handleFetchCredentials(true)}
                                        disabled={is2FALoading}
                                        className="px-3.5 py-2 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-[#27272a] text-zinc-200 text-xs font-mono transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                                    >
                                        <RefreshCw className={`w-3.5 h-3.5 ${is2FALoading ? 'animate-spin' : ''}`} />
                                        <span>Rotate Secret Key</span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={handleTurnOff2FA}
                                        disabled={is2FALoading}
                                        className="px-3.5 py-2 rounded-md bg-zinc-900 hover:bg-rose-950/50 border border-[#27272a] hover:border-rose-800/70 text-rose-400 text-xs font-mono transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ml-auto"
                                    >
                                        <ShieldOff className="w-3.5 h-3.5" />
                                        <span>Turn Off 2FA</span>
                                    </button>
                                </div>

                                {/* QR Code & Manual Secret Key */}
                                {(qrCodeDataUrl || secretBase32) && (
                                    <div className="pt-4 border-t border-[#27272a] grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                                        {/* QR Image */}
                                        <div className="md:col-span-5 flex flex-col items-start gap-2.5">
                                            <span className="text-xs font-mono text-zinc-300 font-medium">
                                                Authenticator QR Code
                                            </span>
                                            {qrCodeDataUrl && isSafePngDataUrl(qrCodeDataUrl) ? (
                                                <div className="p-3 bg-white rounded-lg inline-block">
                                                    <img
                                                        src={qrCodeDataUrl}
                                                        alt="Google Authenticator pairing QR code"
                                                        className="w-40 h-40 block"
                                                    />
                                                </div>
                                            ) : (
                                                <div className="w-44 h-44 rounded-lg bg-[#09090b] border border-[#27272a] flex items-center justify-center text-xs font-mono text-zinc-500">
                                                    QR unavailable
                                                </div>
                                            )}
                                            <p className="text-[11px] font-mono text-zinc-400 leading-relaxed">
                                                Open Google Authenticator, tap +, and scan this QR code.
                                            </p>
                                        </div>

                                        {/* Manual Secret Key + Sync Test */}
                                        <div className="md:col-span-7 space-y-5">
                                            {secretBase32 && (
                                                <div className="space-y-2">
                                                    <div className="flex items-center justify-between gap-2">
                                                        <span className="text-xs font-mono text-zinc-300 font-medium flex items-center gap-1.5">
                                                            <KeyRound className="w-3.5 h-3.5 text-zinc-400" />
                                                            <span>Manual Secret Key</span>
                                                        </span>
                                                        <div className="flex items-center gap-2">
                                                            <button
                                                                type="button"
                                                                onClick={() => setShowRawSecret((v) => !v)}
                                                                className="text-[11px] font-mono text-zinc-400 hover:text-zinc-200 cursor-pointer"
                                                            >
                                                                {showRawSecret ? 'Hide' : 'Reveal'}
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={handleCopySecret}
                                                                className="px-2.5 py-1 rounded bg-zinc-900 hover:bg-zinc-800 border border-[#27272a] text-[11px] font-mono text-zinc-200 flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                                                            >
                                                                {copiedSecret ? (
                                                                    <>
                                                                        <Check className="w-3 h-3 text-emerald-400" />
                                                                        <span>Copied</span>
                                                                    </>
                                                                ) : (
                                                                    <>
                                                                        <Copy className="w-3 h-3" />
                                                                        <span>Copy Key</span>
                                                                    </>
                                                                )}
                                                            </button>
                                                        </div>
                                                    </div>

                                                    <div className="p-3 rounded-lg bg-[#09090b] border border-[#27272a] font-mono text-xs text-emerald-400 tracking-wider break-all tabular-nums select-all">
                                                        {showRawSecret ? formatSecretGroups(secretBase32) : '•••• •••• •••• •••• •••• •••• •••• ••••'}
                                                    </div>
                                                    <p className="text-[11px] font-mono text-zinc-500">
                                                        Account: {User?.Email} - Time-based (TOTP, 30s)
                                                    </p>
                                                </div>
                                            )}

                                            {/* Test Code / Verify Sync */}
                                            <form onSubmit={handleVerifySyncCode} className="space-y-2 pt-2 border-t border-[#27272a]">
                                                <label className="text-xs font-mono text-zinc-300 block">
                                                    Verify Sync (6-Digit Code or Backup Code)
                                                </label>
                                                <div className="flex items-center gap-2">
                                                    <input
                                                        type="text"
                                                        value={verifyCodeInput}
                                                        onChange={(e) => setVerifyCodeInput(e.target.value)}
                                                        placeholder="123456 or XXXX-XXXX"
                                                        className="flex-1 bg-[#09090b] border border-[#27272a] focus:border-blue-500 rounded-md px-3 py-2 text-xs font-mono text-zinc-100 placeholder-zinc-600 outline-none tabular-nums"
                                                    />
                                                    <button
                                                        type="submit"
                                                        disabled={isVerifyingCode || !verifyCodeInput.trim()}
                                                        className="px-3.5 py-2 rounded-md bg-zinc-900 hover:bg-zinc-800 disabled:opacity-50 border border-[#27272a] text-xs font-mono text-zinc-200 whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
                                                    >
                                                        {isVerifyingCode ? 'Checking...' : 'Verify Code'}
                                                    </button>
                                                </div>
                                                {verifyFeedback && (
                                                    <p
                                                        className={`text-[11px] font-mono ${verifyFeedback.type === 'success' ? 'text-emerald-400' : 'text-rose-400'
                                                            }`}
                                                    >
                                                        {verifyFeedback.text}
                                                    </p>
                                                )}
                                            </form>
                                        </div>
                                    </div>
                                )}

                                {/* One-Time Backup Codes */}
                                <div className="pt-4 border-t border-[#27272a] space-y-3">
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                        <div>
                                            <h3 className="text-xs font-mono font-semibold text-zinc-200">
                                                One-Time Backup Codes
                                            </h3>
                                            <p className="text-[11px] font-mono text-zinc-400 tabular-nums">
                                                {recoveryCodesRemaining} unused recovery {recoveryCodesRemaining === 1 ? 'code' : 'codes'} remaining
                                            </p>
                                        </div>

                                        {backupCodes.length > 0 && (
                                            <div className="flex items-center gap-2">
                                                <button
                                                    type="button"
                                                    onClick={handleCopyBackupCodes}
                                                    className="px-2.5 py-1.5 rounded bg-zinc-900 hover:bg-zinc-800 border border-[#27272a] text-[11px] font-mono text-zinc-200 flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                                                >
                                                    {copiedBackupCodes ? (
                                                        <>
                                                            <Check className="w-3 h-3 text-emerald-400" />
                                                            <span>Copied All</span>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <Copy className="w-3 h-3" />
                                                            <span>Copy All</span>
                                                        </>
                                                    )}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={handleDownloadBackupCodes}
                                                    className="px-2.5 py-1.5 rounded bg-zinc-900 hover:bg-zinc-800 border border-[#27272a] text-[11px] font-mono text-zinc-200 flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                                                >
                                                    <Download className="w-3 h-3" />
                                                    <span>Download .txt</span>
                                                </button>
                                            </div>
                                        )}
                                    </div>

                                    {backupCodes.length > 0 ? (
                                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                                            {backupCodes.map((code, index) => (
                                                <div
                                                    key={code}
                                                    className="px-3 py-2 rounded-md bg-[#09090b] border border-[#27272a] font-mono text-xs text-zinc-100 tabular-nums flex items-center justify-between"
                                                >
                                                    <span className="text-zinc-500 text-[10px]">{index + 1}.</span>
                                                    <span className="font-semibold tracking-wider">{code}</span>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="p-4 rounded-lg bg-[#09090b] border border-[#27272a] text-xs font-mono text-zinc-400 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                            <span>
                                                Click &ldquo;Fetch QR, Secret &amp; Backup Codes&rdquo; above to view your QR code, manual key, and generate fresh one-time backup codes.
                                            </span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                    </section>
                </div>
            </main>

            <Footer />
        </div>
    )
}

export default UserSettings