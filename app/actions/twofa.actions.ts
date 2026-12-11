"use server"

import { connectDB } from "@/lib/mongoose";
import { getSession } from "@/lib/nextauth";
import UserModel, { IEncryptedCredential } from "@/schema/users";
import { generateSecret, generateURI, verify } from "otplib";
import QRCode from "qrcode";
import crypto from "crypto";
import { decrypt, encrypt } from "@/lib/encryption";
import { handleFailedAttempt } from "@/lib/serverUtils";

function isEncryptedCredential(val: unknown): val is IEncryptedCredential {
    if (!val || typeof val !== "object") return false;
    const obj = val as Record<string, unknown>;
    return (
        typeof obj.encrypted === "string" &&
        typeof obj.iv === "string" &&
        typeof obj.authTag === "string"
    );
}

function hashRecoveryCode(code: string): string {
    const normalized = code.replace(/[\s-]/g, "").toUpperCase();
    return crypto.createHash("sha256").update(normalized).digest("hex");
}

function generateRecoveryCodes(count = 8): string[] {
    return Array.from({ length: count }, () => {
        const raw = crypto.randomBytes(4).toString("hex").toUpperCase();
        return `${raw.slice(0, 4)}-${raw.slice(4, 8)}`;
    });
}

// Enable or rotate Google Authenticator and generate fresh recovery codes
export async function setupOrRotateTwoFactor(rotate = false) {
    const session = await getSession();
    if (!session?.user?.uid) {
        return { success: false as const, error: "Unauthorized" };
    }

    await connectDB();
    const user = await UserModel.findOne({ UID: session.user.uid }).exec();
    if (!user) {
        return { success: false as const, error: "User not found" };
    }

    if (user.TwoFA?.TwoFactorEnabled && !rotate) {
        return { success: false as const, error: "2FA is already enabled. Use Rotate Secret Key to generate a new secret." };
    }

    const secret = generateSecret();
    const otpauthUri = generateURI({
        issuer: "SAGE",
        label: user.Email,
        secret,
        period: 30,
        digits: 6,
    });
    const qrCodeDataUrl = await QRCode.toDataURL(otpauthUri);
    const recoveryCodes = generateRecoveryCodes(8);
    const encryptedSecret: IEncryptedCredential = encrypt(secret);

    user.TwoFA = {
        TwoFactorEnabled: true,
        TwoFactorSecret: encryptedSecret,
        TwoFactorRecoveryCodes: recoveryCodes.map(hashRecoveryCode),
        TwoFactorVerifiedUntil: null,
    };
    await user.save();

    return {
        success: true as const,
        qrCodeDataUrl,
        secretBase32: secret,
        recoveryCodes,
        backupCodesRemaining: recoveryCodes.length,
    };
}

// Disable Google Authenticator and clear secret + recovery codes
export async function disableTwoFactor() {
    const session = await getSession();
    if (!session?.user?.uid) {
        return { success: false as const, error: "Unauthorized" };
    }

    await connectDB();
    const user = await UserModel.findOne({ UID: session.user.uid }).exec();
    if (!user) {
        return { success: false as const, error: "User not found" };
    }

    user.TwoFA = {
        TwoFactorEnabled: false,
        TwoFactorSecret: null,
        TwoFactorRecoveryCodes: [],
        TwoFactorVerifiedUntil: null,
    };
    await user.save();

    return { success: true as const, backupCodesRemaining: 0 };
}

export async function verifyTwoFactorCode(code: string) {
    const session = await getSession();
    if (!session || !session?.user) {
        return { success: false as const, error: "Unauthorized" };
    }

    const trimmed = code.replace(/\s+/g, "").trim();
    if (!trimmed) {
        return { success: false as const, error: "Enter a 6-digit authenticator code or recovery code" };
    }

    await connectDB();
    const user = await UserModel.findOne({ UID: session.user.uid }).exec();
    if (!user || !user.TwoFA?.TwoFactorEnabled) {
        return { success: false as const, error: "Two-factor authentication is not enabled on this account" };
    }

    if (!isEncryptedCredential(user.TwoFA.TwoFactorSecret)) {
        return { success: false as const, error: "2FA secret is missing or malformed" };
    }

    if (user.LockUntil && new Date(user.LockUntil).getTime() > Date.now()) {
        return { success: false as const, error: "Too many failed verification attempts. Try again later." }
    }

    const secret = decrypt(user.TwoFA.TwoFactorSecret);

    if (/^\d{6}$/.test(trimmed)) {
        const check = await verify({ token: trimmed, secret, epochTolerance: 30 });
        if (check.valid) {
            user.FailedAttempts = 0;
            user.LockUntil = null;
            user.TwoFA.TwoFactorVerifiedUntil = new Date(Date.now() + 60 * 1000);
            await user.save();
            return {
                success: true as const,
                backupCodesRemaining: user.TwoFA.TwoFactorRecoveryCodes?.length ?? 0,
            };
        }
    }

    const hashedInput = hashRecoveryCode(trimmed);
    const codes = user.TwoFA.TwoFactorRecoveryCodes ?? [];
    const idx = codes.findIndex((stored) => {
        const a = Buffer.from(stored, "utf8");
        const b = Buffer.from(hashedInput, "utf8");
        return a.length === b.length && crypto.timingSafeEqual(a, b);
    });

    if (idx !== -1) {
        codes.splice(idx, 1);
        user.FailedAttempts = 0;
        user.LockUntil = null;
        user.TwoFA.TwoFactorRecoveryCodes = codes;
        user.TwoFA.TwoFactorVerifiedUntil = new Date(Date.now() + 60 * 1000);
        await user.save();
        return {
            success: true as const,
            backupCodesRemaining: codes.length,
        };
    }

    // Before returning "Invalid 6-digit code or recovery code":
    await handleFailedAttempt(user.UID);
    return { success: false as const, error: "Invalid 6-digit code or recovery code" };
}