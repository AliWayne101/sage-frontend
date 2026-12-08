"use client"
import { AlertCircle, ArrowLeft, ArrowRight, RefreshCw, ShieldCheck } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react'
import Footer from '@/section/Footer';
import { verifyTwoFactorCode } from '../actions/twofa.actions';
import { useRouter } from 'next/navigation';
import { signOut, useSession } from 'next-auth/react';

const CODE_LENGTH = 6;

const Verify2FA = () => {
    const [error, setError] = useState<string | null>(null);
    const [digits, setDigits] = useState<string[]>(Array(CODE_LENGTH).fill(''));
    const [isVerifying, setIsVerifying] = useState(false);

    const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
    const submittingRef = useRef<boolean>(false);

    useEffect(() => {
        inputRefs.current[0]?.focus();
    }, []);

    const router = useRouter();
    const { data: session, update } = useSession();
    const user = session?.user;

    const onCancel = async () => {
        if (isVerifying) return;
        await signOut({ callbackUrl: '/' });
    };

    const submitCode = async (fullCode: string) => {
        const clean = fullCode.trim();
        if (submittingRef.current || !clean) return;
        submittingRef.current = true;
        setIsVerifying(true);
        setError(null);

        try {
            const res = await verifyTwoFactorCode(clean);
            if (res.success) {
                await update({ twoFactorVerified: true });
                router.replace('/dashboard');
                router.refresh();
            } else {
                setError(res.error || 'Unable to verify authenticator code');
                setIsVerifying(false);
                submittingRef.current = false;
            }
        } catch (err: any) {
            setError(err?.message || 'Verification request failed. Please try again.');
            setIsVerifying(false);
            submittingRef.current = false;
        }
    };

    const handleDigitChange = (index: number, rawValue: string) => {
        const cleaned = rawValue.replace(/\s+/g, '');
        if (!cleaned) {
            const next = [...digits];
            next[index] = '';
            setDigits(next);
            return;
        }

        if (cleaned.length > 1) {
            const chars = cleaned.slice(0, CODE_LENGTH).split('');
            const next = Array(CODE_LENGTH).fill('');
            chars.forEach((ch, i) => {
                next[i] = ch;
            });
            setDigits(next);
            setError(null);

            const focusIdx = Math.min(chars.length, CODE_LENGTH - 1);
            inputRefs.current[focusIdx]?.focus();

            if (chars.length === CODE_LENGTH) {
                submitCode(next.join(''));
            }
            return;
        }

        const next = [...digits];
        next[index] = cleaned;
        setDigits(next);
        setError(null);

        if (index < CODE_LENGTH - 1) {
            inputRefs.current[index + 1]?.focus();
        }

        const joined = next.join('');
        if (joined.length === CODE_LENGTH && !next.includes('')) {
            submitCode(joined);
        }
    };

    const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Backspace') {
            if (digits[index]) {
                const next = [...digits];
                next[index] = '';
                setDigits(next);
            } else if (index > 0) {
                const next = [...digits];
                next[index - 1] = '';
                setDigits(next);
                inputRefs.current[index - 1]?.focus();
            }
        } else if (e.key === 'ArrowLeft' && index > 0) {
            e.preventDefault();
            inputRefs.current[index - 1]?.focus();
        } else if (e.key === 'ArrowRight' && index < CODE_LENGTH - 1) {
            e.preventDefault();
            inputRefs.current[index + 1]?.focus();
        }
    };

    const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
        e.preventDefault();
        const pasted = e.clipboardData.getData('text').replace(/\s+/g, '').slice(0, CODE_LENGTH);
        if (!pasted) return;

        const next = Array(CODE_LENGTH).fill('');
        pasted.split('').forEach((ch, i) => {
            next[i] = ch;
        });
        setDigits(next);
        setError(null);

        const focusIdx = Math.min(pasted.length, CODE_LENGTH - 1);
        inputRefs.current[focusIdx]?.focus();

        if (pasted.length === CODE_LENGTH) {
            submitCode(next.join(''));
        }
    };

    const handleFormSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const code = digits.join('');
        if (!code.trim()) {
            setError('Enter your Google Authenticator code to continue');
            return;
        }
        submitCode(code);
    };

    const hasAnyInput = digits.some((d) => d.trim().length > 0);

    return (
        <div className="min-h-screen bg-[#09090b] flex flex-col justify-between items-center relative overflow-hidden font-sans">
            <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-emerald-600/5 rounded-full blur-3xl pointer-events-none" />

            <div className="flex-1 flex flex-col items-center justify-center p-4 w-full">
                <div className="w-full max-w-md bg-[#121214] border border-[#27272a] rounded-xl shadow-2xl p-6 sm:p-8 relative z-10 space-y-6">
                    {/* Header */}
                    <div className="text-center space-y-2">
                        <div className="w-12 h-12 rounded-lg bg-emerald-600/10 border border-emerald-500/25 text-emerald-400 mx-auto flex items-center justify-center mb-3">
                            <ShieldCheck className="w-6 h-6" />
                        </div>
                        <h1 className="text-xl font-bold tracking-tight text-white font-mono">
                            Two-Factor Verification
                        </h1>
                        <p className="text-xs text-zinc-400 font-mono">
                            Enter the 6-digit code from Google Authenticator
                        </p>

                        <div className="pt-2 flex items-center justify-center">
                            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-zinc-900 border border-[#27272a] text-[11px] font-mono text-zinc-300">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                                <span className="truncate max-w-[200px]">{user?.email}</span>
                                <span className="text-zinc-600">·</span>
                                <span className="text-blue-400 font-semibold">{user?.uid}</span>
                            </div>
                        </div>
                    </div>

                    {/* Error Banner */}
                    {error && (
                        <div className="p-3 bg-rose-950/40 border border-rose-800/80 rounded-md text-rose-300 text-xs font-mono flex items-center gap-2">
                            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                            <span>{error}</span>
                        </div>
                    )}

                    {/* 6-Digit Google Authenticator Code Form */}
                    <form onSubmit={handleFormSubmit} className="space-y-5">
                        <div className="space-y-2">
                            <label className="text-xs font-mono text-zinc-400 flex items-center justify-between">
                                <span>Google Authenticator Code</span>
                                <span className="text-[10px] text-zinc-500">6-Digit OTP</span>
                            </label>

                            <div className="grid grid-cols-6 gap-2 sm:gap-2.5">
                                {digits.map((digit, idx) => (
                                    <input
                                        key={idx}
                                        ref={(el) => {
                                            inputRefs.current[idx] = el;
                                        }}
                                        type="text"
                                        inputMode="numeric"
                                        autoComplete={idx === 0 ? 'one-time-code' : 'off'}
                                        maxLength={6}
                                        value={digit}
                                        disabled={isVerifying}
                                        onChange={(e) => handleDigitChange(idx, e.target.value)}
                                        onKeyDown={(e) => handleKeyDown(idx, e)}
                                        onPaste={handlePaste}
                                        aria-label={`Authenticator digit ${idx + 1}`}
                                        className={`h-12 sm:h-13 w-full text-center text-lg sm:text-xl font-mono font-bold rounded-md bg-[#09090b] border outline-none transition-all ${digit
                                            ? 'border-emerald-500/80 text-white shadow-sm shadow-emerald-500/10'
                                            : 'border-[#27272a] text-zinc-200 focus:border-blue-500'
                                            }`}
                                    />
                                ))}
                            </div>
                        </div>

                        <div className="space-y-2.5">
                            <button
                                type="submit"
                                disabled={isVerifying || !hasAnyInput}
                                className="w-full py-2.5 px-4 rounded-md bg-emerald-600 hover:bg-emerald-500 disabled:bg-zinc-800 disabled:text-zinc-500 text-white text-xs font-mono font-semibold tracking-wide transition-all shadow-md shadow-emerald-500/15 flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
                            >
                                {isVerifying ? (
                                    <>
                                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                        <span>Redirecting to Dashboard...</span>
                                    </>
                                ) : (
                                    <>
                                        <span>Verify & Continue to Dashboard</span>
                                        <ArrowRight className="w-3.5 h-3.5" />
                                    </>
                                )}
                            </button>

                            <button
                                type="button"
                                onClick={onCancel}
                                disabled={isVerifying}
                                className="w-full py-2 px-4 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-[#27272a] text-zinc-400 hover:text-zinc-200 text-xs font-mono transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                                <ArrowLeft className="w-3.5 h-3.5" />
                                <span>Back to Login</span>
                            </button>
                        </div>
                    </form>
                </div>

                <div className="mt-6 text-center text-xs font-mono text-zinc-600">
                    Google Authenticator Verification Template · Sage Automated Trading Systems
                </div>
            </div>

            <Footer />
        </div>
    )
}

export default Verify2FA