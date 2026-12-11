import mongoose, { Model, Schema } from "mongoose";

export interface IAccountPerformance {
    PNL: number;
    UnpaidFee: number;
}

export interface IEncryptedCredential {
    encrypted: string;
    iv: string;
    authTag: string;
}

export interface I2FA {
    TwoFactorEnabled: boolean;
    TwoFactorSecret?: IEncryptedCredential | null;
    TwoFactorRecoveryCodes: string[];
    TwoFactorVerifiedUntil?: Date | null;
}

export interface IBinanceAPIKey {
    id: string;
    label: string;
    isDemo: boolean;
    apiKey?: IEncryptedCredential;
    apiSecret?: IEncryptedCredential;
    createdAt?: Date;
}

const EncryptedCredentialSchema = new Schema<IEncryptedCredential>(
    {
        encrypted: { type: String, required: true },
        iv: { type: String, required: true },
        authTag: { type: String, required: true },
    },
    { _id: false }
);

const BinanceAPIKeySchema = new Schema<IBinanceAPIKey>(
    {
        id: { type: String, required: true },
        label: { type: String, required: true },
        isDemo: { type: Boolean, required: true },
        apiKey: { type: EncryptedCredentialSchema, required: true },
        apiSecret: { type: EncryptedCredentialSchema, required: true },
        createdAt: { type: Date, default: Date.now, required: true },
    },
    { _id: false }
)

const AccountPerformanceSchema = new Schema<IAccountPerformance>(
    {
        PNL: { type: Number, default: 0 },
        UnpaidFee: { type: Number, default: 0 }
    },
    { _id: false }
);

const TwoFactorSchema = new Schema<I2FA>(
    {
        TwoFactorEnabled: { type: Boolean, default: false },
        TwoFactorSecret: { type: EncryptedCredentialSchema, default: null },
        TwoFactorRecoveryCodes: { type: [String], default: [] },
        TwoFactorVerifiedUntil: { type: Date, default: null }
    },
    { _id: false }
);

export interface IConnectedAccount {
    platform: "google" | "github" | "facebook" | "twitter" | "linkedin";
    url?: string;
    email?: string;
    providerAccountId?: string;
    isVerified?: boolean;
}

export interface IUserInfo {
    _id?: mongoose.Types.ObjectId;
    UID: string;
    BotID: string;
    AccountType: string;
    TwoFA: I2FA;
    StrategyName?: string;
    Leverage: number;
    Symbol?: string
    SecondarySymbol: string;
    IsActive: boolean;
    LiveStats: IAccountPerformance;
    DemoStats: IAccountPerformance;
    IsHalted: boolean;
    IsApproved: boolean;
    Demo: boolean;
    Sandbox: boolean;
    Name: string;
    Email: string;
    Password: string;
    AvoidLiquidation: boolean;
    FailedAttempts: number;
    LockUntil: Date | null;
    ConnectedAccounts: IConnectedAccount[];
    APIKeys?: IBinanceAPIKey[];
    SUKillSwitch: boolean;
    TPTrailing: boolean;
}

const User = new Schema<IUserInfo>({
    _id: mongoose.Schema.Types.ObjectId,
    UID: { type: String, required: true },
    BotID: { type: String, required: true },
    AccountType: { type: String, default: 'USER' },
    StrategyName: { type: String, default: "" },
    Leverage: { type: Number, default: 1 },
    Symbol: { type: String, default: '' },
    SecondarySymbol: { type: String, default: '' },
    IsActive: { type: Boolean, default: true },
    TwoFA: {
        type: TwoFactorSchema,
        default: () => ({
            TwoFactorEnabled: false,
            TwoFactorSecret: null,
            TwoFactorRecoveryCodes: [],
            TwoFactorVerifiedUntil: null
        }),
    },
    LiveStats: {
        type: AccountPerformanceSchema,
        default: () => ({ PNL: 0, UnpaidFee: 0 })
    },
    DemoStats: {
        type: AccountPerformanceSchema,
        default: () => ({ PNL: 0, UnpaidFee: 0 })
    },
    IsHalted: { type: Boolean, default: true },
    IsApproved: { type: Boolean, default: false },
    Demo: { type: Boolean, default: false },
    LockUntil: { type: Date, default: null },
    FailedAttempts: { type: Number, default: 0 },
    Email: { type: String, required: true },
    Name: { type: String, required: true },
    Password: { type: String, required: true },
    AvoidLiquidation: { type: Boolean, default: true },
    Sandbox: { type: Boolean, default: false },
    ConnectedAccounts: {
        type: [
            {
                platform: {
                    type: String,
                    enum: ["google", "github", "facebook", "twitter", "linkedin"],
                    required: true
                },
                url: { type: String },
                email: { type: String },
                isVerified: { type: Boolean, default: false },
                providerAccountId: { type: String, default: "" }
            }
        ],
        default: []
    },
    SUKillSwitch: { type: Boolean, default: false },
    APIKeys: { type: [BinanceAPIKeySchema], default: [] },
    TPTrailing: { type: Boolean, default: false }
});

let UserModel: Model<IUserInfo>;

try {
    UserModel = mongoose.model<IUserInfo>("user");
} catch {
    UserModel = mongoose.model<IUserInfo>("user", User, "Users");
}

export default UserModel;