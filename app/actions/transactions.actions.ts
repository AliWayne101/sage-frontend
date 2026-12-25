"use server"
import { SUPER_USER_ROLE } from "@/constants";
import { connectDB } from "@/lib/mongoose";
import { getSession } from "@/lib/nextauth";
import TransactionModel, { ITransaction } from "@/schema/transactions";
import UserModel from "@/schema/users";

export const getTransactionsByTimeRange = async (botId: string, from: string, to: string): Promise<ITransaction[] | null> => {
    await connectDB();
    const session = await getSession();
    if (!session) return null;

    const user = await UserModel.findOne({ BotID: botId });
    if (!user) return null;

    if (botId !== session.user.uid && session.user.accountType !== SUPER_USER_ROLE)
        return null;

    const query: Record<string, unknown> = { BotID: botId };
    const timestampFilter: { $gte?: Date; $lte?: Date } = {};

    const cleanFrom = from?.trim().slice(0, 10);
    if (cleanFrom) {
        const startDate = new Date(`${cleanFrom}T00:00:00.000+05:00`);
        if (!Number.isNaN(startDate.getTime())) {
            timestampFilter.$gte = startDate;
        }
    }

    const cleanTo = to?.trim().slice(0, 10);
    if (cleanTo) {
        const endDate = new Date(`${cleanTo}T23:59:59.999+05:00`);
        if (!Number.isNaN(endDate.getTime())) {
            timestampFilter.$lte = endDate;
        }
    }

    if (Object.keys(timestampFilter).length > 0) {
        query.Timestamp = timestampFilter;
    }

    const transactions = await TransactionModel.find(query)
        .sort({ Timestamp: -1 })
        .lean();

    return JSON.parse(JSON.stringify(transactions));
}

export const getAllTransactionsByTimeRange = async (from: string, to: string): Promise<ITransaction[]> => {
    await connectDB();
    const session = await getSession();
    if (!session) return [];

    if (session.user.accountType !== SUPER_USER_ROLE)
        return [];

    const query: Record<string, unknown> = {};
    const timestampFilter: { $gte?: Date; $lte?: Date } = {};

    const cleanFrom = from?.trim().slice(0, 10);
    if (cleanFrom) {
        const startDate = new Date(`${cleanFrom}T00:00:00.000+05:00`);
        if (!Number.isNaN(startDate.getTime())) {
            timestampFilter.$gte = startDate;
        }
    }

    const cleanTo = to?.trim().slice(0, 10);
    if (cleanTo) {
        const endDate = new Date(`${cleanTo}T23:59:59.999+05:00`);
        if (!Number.isNaN(endDate.getTime())) {
            timestampFilter.$lte = endDate;
        }
    }

    if (Object.keys(timestampFilter).length > 0) {
        query.Timestamp = timestampFilter;
    }

    const transactions = await TransactionModel.find(query)
        .sort({ Timestamp: -1 })
        .lean();

    return JSON.parse(JSON.stringify(transactions));
}