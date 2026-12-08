"use client"
import type { Session } from "next-auth";
import { SessionUser } from "@/interfaces";
import { createContext, useContext, useMemo } from "react";
import { SessionProvider } from "next-auth/react";

type AuthContextType = {
    user: SessionUser | null;
}
interface AuthProviderProps {
    user: SessionUser | null;
    session?: Session | null;
    children: React.ReactNode;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export default function AuthProvider({
    user,
    session,
    children,
}: AuthProviderProps) {
    const value = useMemo(() => ({ user }), [user]);
    return (
        <SessionProvider session={session}>
            <AuthContext.Provider value={value}>
                {children}
            </AuthContext.Provider>
        </SessionProvider>
    );
}

export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
    return ctx;
}