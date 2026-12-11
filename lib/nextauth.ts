import UserModel from "@/schema/users";
import { AuthOptions, getServerSession, Session } from "next-auth";
import bcrypt from "bcrypt";
import { connectDB } from "./mongoose";
import GoogleProvider from 'next-auth/providers/google';
import CredentialsProvider from 'next-auth/providers/credentials';
import { AuthorizeUser } from "./authorizer";
import { AUTH_ERROR_MESSAGES, SESSION_AGE } from "@/constants";
import { handleFailedAttempt } from "./serverUtils";

const authOptions: AuthOptions = {
    providers: [
        CredentialsProvider({
            id: 'credentials',
            name: 'Credentials',
            //@ts-ignore
            async authorize(credentials: any) {
                await connectDB();

                let user = await UserModel.findOne({ Email: credentials.email }).exec();
                if (!user)
                    user = await UserModel.findOne({ UID: credentials.email }).exec();

                if (!user) {
                    await bcrypt.compare(credentials.password, "$2b$10$invalidinvalidinvalidinvalidinv");
                    throw new Error("Invalid credentials");
                }

                if (user.LockUntil && Date.now() < new Date(user.LockUntil).getTime()) {
                    throw new Error("Account is temporarily locked due to too many failed attempts. Try again later.");
                }

                const isValid = await bcrypt.compare(
                    credentials.password,
                    user.Password
                );

                if (!isValid) {
                    await handleFailedAttempt(user.UID);
                    throw new Error("Invalid credentials");
                }

                //Check activity status and lockout
                const authError = await AuthorizeUser(user);
                if (authError !== null) {
                    throw new Error(AUTH_ERROR_MESSAGES[authError]);
                }

                await UserModel.updateOne(
                    { UID: user.UID },
                    {
                        $set: { FailedAttempts: 0, LockUntil: null },
                    }
                );

                const twoFactorEnabled = Boolean(user.TwoFA?.TwoFactorEnabled);
                return {
                    uid: user.UID,
                    name: user.Name,
                    accountType: user.AccountType,
                    email: user.Email,
                    requiresTwoFactor: twoFactorEnabled,
                    twoFactorVerified: !twoFactorEnabled,
                };
            },
        }),
        GoogleProvider({
            clientId: process.env.GOOGLE_CLIENT_ID!,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
        })
    ],
    session: {
        strategy: 'jwt',
        maxAge: SESSION_AGE
    },
    secret: process.env.NEXTAUTH_SECRET!,
    callbacks: {
        async signIn({ user, account }) {
            await connectDB();
            if (account?.provider === "google") {
                const existingUser = await UserModel.findOne({
                    ConnectedAccounts: {
                        $elemMatch: {
                            platform: "google",
                            providerAccountId: account.providerAccountId
                        }
                    }
                });

                const session = await getServerSession(authOptions);
                if (!existingUser) {
                    if (session && session.user) {
                        const dbuser = await UserModel.findOne({ UID: session.user.uid }).exec();
                        if (dbuser) {
                            const alreadyConnected = dbuser.ConnectedAccounts.find((e) => e.platform === "google");
                            if (!alreadyConnected) {
                                dbuser.ConnectedAccounts.push({
                                    platform: "google",
                                    providerAccountId: account.providerAccountId,
                                    email: user.email || "undefined",
                                    url: user.image || "default"
                                });
                                await dbuser.save();
                                return `/auth/callback?msg=GLINK&page=profile/${session.user.uid}/`;
                            }
                        }
                    }
                    return `/auth/callback?msg=GNL&page=signin`;
                } else {
                    if (session) {
                        if (existingUser.UID !== session.user.uid)
                            return `/auth/callback?msg=LINKED&page=profile/${session.user.uid}/`;
                    }
                }

                if (existingUser.LockUntil && Date.now() < new Date(existingUser.LockUntil).getTime()) {
                    return `/auth/callback?msg=LOCKED`;
                }

                const authError = await AuthorizeUser(existingUser);

                if (authError) {
                    return `/auth/callback?msg=${authError}`;
                }

                const twoFactorEnabled = Boolean(existingUser.TwoFA?.TwoFactorEnabled);

                user.uid = existingUser.UID;
                user.accountType = existingUser.AccountType;
                user.name = existingUser.Name;
                user.email = existingUser.Email;
                user.requiresTwoFactor = twoFactorEnabled;
                user.twoFactorVerified = !twoFactorEnabled;
                return true;
            }

            return true;
        },
        async session({ session, token }) {
            if (session.user) {
                session.user.uid = token.uid as string;
                session.user.accountType = token.accountType as string;
                session.user.name = token.name as string;
                session.user.email = token.email as string;
                session.user.requiresTwoFactor = Boolean(token.requiresTwoFactor);
                session.user.twoFactorVerified = Boolean(token.twoFactorVerified);
            }
            return session;
        },
        async jwt({ token, user, trigger, session }) {
            if (user) {
                token.uid = user.uid;
                token.name = user.name;
                token.accountType = user.accountType;
                token.email = user.email;
                token.requiresTwoFactor = Boolean(user.requiresTwoFactor);
                token.twoFactorVerified = Boolean(user.twoFactorVerified);
            }

            if (trigger === "update" && session) {
                if (session.twoFactorVerified === true && token.uid) {
                    await connectDB();
                    const dbUser = await UserModel.findOne({ UID: token.uid }).exec();
                    const expiresAt = dbUser?.TwoFA?.TwoFactorVerifiedUntil
                        ? new Date(dbUser.TwoFA.TwoFactorVerifiedUntil).getTime()
                        : 0;

                    if (dbUser && expiresAt > Date.now()) {
                        token.twoFactorVerified = true;
                        dbUser.TwoFA.TwoFactorVerifiedUntil = null;
                        await dbUser.save();
                    } else {
                        token.twoFactorVerified = false;
                    }
                } else if (session.twoFactorVerified === false) {
                    token.twoFactorVerified = false;
                }

                if (typeof session.requiresTwoFactor === "boolean") {
                    token.requiresTwoFactor = session.requiresTwoFactor;
                }
            }
            return token;
        }
    }
}

const getSession = async (): Promise<Session | null> => getServerSession(authOptions);

export { authOptions, getSession }