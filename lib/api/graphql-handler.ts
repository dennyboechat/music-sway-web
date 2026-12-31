import { ApolloServer } from '@apollo/server';
import { ApolloServerErrorCode, unwrapResolverError } from '@apollo/server/errors';
import { startServerAndCreateNextHandler } from '@as-integrations/next';
import type { GraphQLFormattedError } from 'graphql';
import type { NextApiRequest, NextApiResponse } from 'next';
import { getServerSession } from 'next-auth/next';
import type { Session } from 'next-auth';
import { typeDefs } from '@/graphQl/type-definitions';
import { authOptions } from '../../pages/api/auth/[...nextauth]';

export interface Context {
    session: Session | null;
}

type Resolver = (root: unknown, args: any, context: Context) => Promise<unknown>;

export type Resolvers = {
    Query?: Record<string, Resolver>;
    Mutation?: Record<string, Resolver>;
}

// Unexpected errors (e.g. from the database) are logged, and their details are not sent to the browser.
const formatError = (formattedError: GraphQLFormattedError, error: unknown): GraphQLFormattedError => {
    if (formattedError.extensions?.code !== ApolloServerErrorCode.INTERNAL_SERVER_ERROR) {
        return formattedError;
    }
    console.error(`Unexpected error in ${formattedError.path?.join('.') ?? 'GraphQL'}:`, unwrapResolverError(error));
    return { ...formattedError, message: 'Something went wrong.', extensions: { code: ApolloServerErrorCode.INTERNAL_SERVER_ERROR } };
};

// Every API route serves the same schema with only its own resolvers.
export const createGraphQLHandler = (resolvers: Resolvers) => {
    const server = new ApolloServer<Context>({ typeDefs, resolvers, formatError });
    return startServerAndCreateNextHandler<NextApiRequest, Context>(server, {
        context: async (req: NextApiRequest, res: NextApiResponse) => ({
            session: await getServerSession(req, res, authOptions),
        }),
    });
};
