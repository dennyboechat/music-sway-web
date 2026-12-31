import NextAuth from 'next-auth';
import type { AuthOptions } from 'next-auth';
import GoogleProvider from 'next-auth/providers/google';
import type { GoogleProfile } from 'next-auth/providers/google';

export const authOptions: AuthOptions = {
    providers: [
        GoogleProvider({
            clientId: process.env.GOOGLE_CLIENT_ID || '',
            clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
            // Accounts are matched by email, so always let people pick which Google account to use.
            authorization: { params: { prompt: 'select_account' } },
        }),
    ],
    callbacks: {
        // The email decides which account is opened, so it must be verified by Google.
        signIn: ({ profile }) => (profile as GoogleProfile | undefined)?.email_verified === true,
    },
    pages: {
        signIn: '/auth/new-user',
        error: '/auth/error',
    },
    secret: process.env.NEXTAUTH_SECRET,
};

export default NextAuth(authOptions);