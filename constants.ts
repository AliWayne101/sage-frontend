export const AUTH_ERROR = {
    GNL: "GNL", // Google Not Linked
    LOC: "LOC", // Locked Account
    INA: "INA", // User Inactive
    ONA: "ONA", // Organization Not Active
    GLINK: "GLINK",
    LINKED: "LINKED"
} as const;
export type AuthErrorCode = keyof typeof AUTH_ERROR;
export const AUTH_ERROR_MESSAGES: Record<AuthErrorCode, string> = {
    GNL: "No linked account found for this Google login. Please contact support or use credentials login.",
    LOC: "Account temporarily locked for security reasons. Please wait.",
    INA: "This account is inactive. Access is restricted by administration.",
    ONA: "Organization access is disabled. Contact your system administrator.",
    LINKED: "Account is already linked",
    GLINK: "Google account has been linked",
};

export const SECRET_PLACEHOLDER = "********";
export const SUPER_USER_ROLE = "SUPER";
export const SERVER_ADDRESS = "http://localhost:3001";
export const LOAD_INTERVAL = 3000; //3 seconds
export const DEFAULT_ASSET_PAIRS = [
    'ETHUSDT',
    'BTCUSDT',
    'SOLUSDT',
    'BNBUSDT',
    'ADAUSDT',
    'XRPUSDT',
    'DOGEUSDT',
];

export const DEFAULT_SECONDARY_PAIRS = [
    'BTCUSDT',
]

export const LOCKOUT_DURATION = 15 * 60 * 1000; // 15 minutes
export const ACCOUNT_LOCK_RETRIES = 5;
export const SESSION_AGE = 60 * 60 * 24; // 24 hours
export const TERMINAL_VER = "v1.2.0";