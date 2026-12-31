import { GraphQLError } from 'graphql';
import { query } from '@/lib/db';
import type { Context } from '@/lib/api/graphql-handler';

export interface SessionUser {
    id: number;
    name: string | null;
    email: string;
}

// The email always comes from the session, never from the client.
export const requireSessionEmail = ({ session }: Context): string => {
    const email = session?.user?.email;
    if (!email) {
        throw new GraphQLError('User not authenticated.', { extensions: { code: 'UNAUTHENTICATED' } });
    }
    return email;
};

// Null when nobody is signed in, or when the person has not finished signing up yet.
export const getSessionUser = async ({ session }: Context): Promise<SessionUser | null> => {
    const email = session?.user?.email;
    if (!email) {
        return null;
    }
    const [user] = await query('SELECT id, name, email FROM "user" WHERE email = $1', [email]);
    return user ?? null;
};

export const requireSessionUser = async (context: Context): Promise<SessionUser> => {
    requireSessionEmail(context);
    const user = await getSessionUser(context);
    if (!user) {
        throw new GraphQLError('User not found.', { extensions: { code: 'UNAUTHENTICATED' } });
    }
    return user;
};
