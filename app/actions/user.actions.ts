"use server"

import { SECRET_PLACEHOLDER, SUPER_USER_ROLE } from "@/constants"
import { ChangePasswordResult, IDecryptedKeys, IUserInfoRuntime } from "@/interfaces"
import { decrypt, encrypt } from "@/lib/encryption"
import { connectDB } from "@/lib/mongoose"
import { getSession } from "@/lib/nextauth"
import { HashPassword } from "@/lib/serverUtils"
import UserModel, { IBinanceAPIKey, IUserInfo } from "@/schema/users"
import mongoose from "mongoose"
import { server } from "./server.actions"
import { generateID } from "@/utils"
import bcrypt from "bcrypt"

export const getUserByEmail = async (email: string): Promise<IUserInfoRuntime | null> => {
    await connectDB();
    const session = await getSession();
    if (!session) return null;

    if (session.user.email !== email && session.user.accountType !== SUPER_USER_ROLE)
        return null;

    const user = await UserModel.findOne({ Email: email }).select("-Password").lean();
    if (!user) return null;

    const returnObj = PlainUser(user);
    return JSON.parse(JSON.stringify(returnObj));
}

export const getUserByBotID = async (botID: string): Promise<IUserInfoRuntime | null> => {
    await connectDB();
    const session = await getSession();
    if (!session) return null;

    const user = await UserModel.findOne({ BotID: botID }).select("-Password").lean();
    if (!user) return null;

    if (session.user.email !== user.Email && session.user.accountType !== SUPER_USER_ROLE)
        return null;

    const returnObj = PlainUser(user);
    return JSON.parse(JSON.stringify(returnObj));
}

export const getAllUsers = async (): Promise<IUserInfoRuntime[]> => {
    await connectDB();
    const session = await getSession();
    if (!session) return [];

    const users = await UserModel.find({}).select("-Password").lean();
    if (!users || users.length === 0) return [];

    if (session.user.accountType !== SUPER_USER_ROLE)
        return [];

    const returnObj = users.map((user) => PlainUser(user));
    return JSON.parse(JSON.stringify(returnObj));
}

export const updateUser = async (data: IUserInfoRuntime): Promise<IUserInfoRuntime | null> => {
    await connectDB();
    const session = await getSession();
    if (!session) return null;

    if (data.Email !== session.user.email && session.user.accountType !== SUPER_USER_ROLE)
        return null;

    const user = await UserModel.findOne({ Email: data.Email });
    if (!user) return null;

    // Remove runtime-only fields and prevent client-supplied
    const {
        _id,
        DecryptedAPIKeys,
        BotID,
        UID,
        AccountType,
        DemoStats,
        LiveStats,
        IsApproved,
        IsActive,
        Password,
        ConnectedAccounts,
        APIKeys,
        LockUntil,
        TwoFA,
        ...rest
    } = data;

    const updateData: Partial<IUserInfo> = {
        ...rest
    };

    console.log(updateData);

    const newKeys = DecryptedAPIKeys.filter((e) => e.id === "new");

    if (newKeys.length > 0) {
        const existingAPIKeys = user.APIKeys ?? [];

        const existingDecryptedKeys = existingAPIKeys
            .filter((key) => key.apiKey)
            .map((key) => ({
                apiKey: decrypt(key.apiKey!),
                isDemo: key.isDemo
            }));

        const constructedKeys: IBinanceAPIKey[] = [];

        for (const newKey of newKeys) {
            if (!newKey.DecryptedKey || !newKey.DecryptedSecret) continue;

            const keyAlreadyExists = existingDecryptedKeys.some(
                (existingKey) =>
                    existingKey.apiKey === newKey.DecryptedKey
            );

            if (keyAlreadyExists) continue;

            const sideAlreadyExists = [
                ...existingDecryptedKeys,
                ...constructedKeys
            ].some(
                (existingKey) =>
                    existingKey.isDemo === newKey.isDemo
            );

            if (sideAlreadyExists) {
                continue;
            }

            constructedKeys.push({
                id: `SAGE-API-${generateID()}`,
                isDemo: newKey.isDemo,
                label: newKey.label,
                apiKey: encrypt(newKey.DecryptedKey),
                apiSecret: encrypt(newKey.DecryptedSecret)
            });
        }

        if (constructedKeys.length > 0) {
            updateData.APIKeys = [
                ...existingAPIKeys,
                ...constructedKeys
            ];
        }
    }

    const updatedUser = await UserModel.findOneAndUpdate(
        { Email: data.Email },
        { $set: updateData },
        { returnDocument: "after" }
    ).select("-Password").lean();

    if (!updatedUser) return null;

    const plainUser = PlainUser(updatedUser);
    return JSON.parse(JSON.stringify(plainUser));
};

export const createUser = async (userData: Partial<IUserInfoRuntime>): Promise<IUserInfoRuntime | null> => {
    const session = await getSession();
    await connectDB();
    if (!session) return null;

    if (session.user.accountType !== SUPER_USER_ROLE) return null;

    const { DecryptedAPIKeys, Password, ...rest } = userData;
    if (!Password) return null;
    const hashedPassword = await HashPassword(Password);

    const newUser: Partial<IUserInfo> = {
        ...rest,
        _id: new mongoose.Types.ObjectId(),
        UID: rest.BotID,
        Password: hashedPassword
    }

    const constructedKeys: IBinanceAPIKey[] = DecryptedAPIKeys?.map((key) => {
        return {
            id: `SAGE-API-${generateID()}`,
            isDemo: key.isDemo,
            label: key.label,
            apiKey: encrypt(key.DecryptedKey),
            apiSecret: encrypt(key.DecryptedSecret)
        }
    }) || [];

    newUser.APIKeys = constructedKeys;

    const createdUser = await UserModel.create(newUser);
    const plainUser = PlainUser(createdUser.toObject());
    console.log(plainUser);
    return JSON.parse(JSON.stringify(plainUser))
}

const PlainUser = (userData: IUserInfo): IUserInfoRuntime => {
    const { APIKeys, TwoFA, ...plainUser } = userData;

    const dec: IDecryptedKeys[] = APIKeys!.map((e) => {
        return {
            id: e.id,
            isDemo: e.isDemo,
            label: e.label,
            DecryptedKey: e.apiKey?.encrypted ? decrypt(e.apiKey!) : "",
            DecryptedSecret: e.apiSecret?.encrypted ? "*".repeat(decrypt(e.apiSecret).length) : SECRET_PLACEHOLDER,
            createdAt: e.createdAt
        }
    })
    const sanitizedTwoFA = {
        TwoFactorEnabled: Boolean(TwoFA?.TwoFactorEnabled),
        TwoFactorRecoveryCodes: TwoFA?.TwoFactorRecoveryCodes ?? [],
        TwoFactorVerifiedUntil: TwoFA?.TwoFactorVerifiedUntil ?? null,
    };

    const returnObj: IUserInfoRuntime = {
        ...plainUser,
        TwoFA: sanitizedTwoFA,
        DecryptedAPIKeys: dec
    };
    return returnObj;
}

export const updateKillSwich = async (BotID: string, currentState: boolean): Promise<IUserInfoRuntime | null> => {
    await connectDB();
    const session = await getSession();
    if (!session || session.user.accountType !== SUPER_USER_ROLE) return null;

    const updatedUser = await UserModel.findOneAndUpdate(
        { BotID: BotID },
        { $set: { SUKillSwitch: !currentState } },
        { new: true }
    ).select("-Password").lean();

    if (!updatedUser) return null;
    const returnObj = PlainUser(updatedUser);
    return JSON.parse(JSON.stringify(returnObj));
}

export const updateUserDemoMode = async (targetEmail: string, isDemo: boolean): Promise<IUserInfoRuntime | null> => {
    await connectDB();
    if (targetEmail.length === 0) return null;
    const session = await getSession();
    if (!session) return null;

    if (session.user.email !== targetEmail && session.user.accountType !== SUPER_USER_ROLE)
        return null;

    const updatedUser = await UserModel.findOneAndUpdate(
        { Email: targetEmail },
        { $set: { Demo: isDemo } },
        { new: true }
    ).select("-Password").lean();

    if (!updatedUser) return null;

    const response = await server({ request: "forceClose", value: "all", targetBot: updatedUser.BotID });
    await server({ request: "restart", targetBot: updatedUser.BotID });
    if (!response.success) {
        await UserModel.findOneAndUpdate(
            { Email: targetEmail },
            { $set: { Demo: !isDemo } },
            { new: true }
        ).select("-Password").lean();
        return null;
    }

    const plainUser = PlainUser(updatedUser);
    return JSON.parse(JSON.stringify(plainUser))
}

export const deleteAPIKey = async (BotID: string, keyID: string): Promise<IUserInfoRuntime | null> => {
    await connectDB();
    if (BotID.length === 0) return null;
    const session = await getSession();
    if (!session) return null;

    if (session.user.accountType !== SUPER_USER_ROLE) return null;

    const targetUser = await UserModel.findOne({ BotID: BotID });
    if (!targetUser) return null;

    const targetAPI = targetUser.APIKeys!.find((e) => e.id === keyID);
    if (!targetAPI) return null;

    if (targetAPI.isDemo === targetUser.Demo)
        await server({ request: "forceClose", value: "all", targetBot: targetUser.BotID });

    const restAPIs = targetUser.APIKeys!.filter((e) => e.id !== keyID);
    targetUser.APIKeys = restAPIs;
    await targetUser.save();

    if (targetAPI.isDemo === targetUser.Demo)
        await server({ request: "restart", targetBot: targetUser.BotID });

    targetUser.Password = "";
    const plainUser = PlainUser(targetUser.toObject());
    return JSON.parse(JSON.stringify(plainUser));
}

export const changePassword = async (
    oldPassword: string,
    newPassword: string,
    targetEmail?: string
): Promise<ChangePasswordResult> => {
    await connectDB();

    const session = await getSession();
    if (!session?.user?.email) {
        return { success: false, error: "Unauthorized" };
    }

    const emailToUpdate = targetEmail?.trim() || session.user.email;

    if (emailToUpdate !== session.user.email && session.user.accountType !== SUPER_USER_ROLE) {
        return { success: false, error: "Forbidden" };
    }

    if (!oldPassword || !newPassword) {
        return { success: false, error: "Current and new passwords are required" };
    }

    if (newPassword.length < 6) {
        return { success: false, error: "New password must be at least 6 characters" };
    }

    if (oldPassword === newPassword) {
        return { success: false, error: "New password must be different from current password" };
    }

    const user = await UserModel.findOne({ Email: emailToUpdate }).exec();
    if (!user || !user.Password) {
        return { success: false, error: "User or password record not found" };
    }

    const isCurrentPasswordValid = await bcrypt.compare(oldPassword, user.Password);
    if (!isCurrentPasswordValid) {
        return { success: false, error: "Current password is incorrect" };
    }

    user.Password = await HashPassword(newPassword);
    await user.save();

    return { success: true, message: "Password updated successfully" };
};