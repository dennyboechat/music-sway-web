import { createGraphQLHandler } from '@/lib/api/graphql-handler';
import { getSessionUser, requireSessionEmail } from '@/lib/api/session-user';

export default createGraphQLHandler({
    Query: {
        user: async (root, args, context) => {
            requireSessionEmail(context);
            const user = await getSessionUser(context);
            return user && { id: user.id, name: user.name ?? '', email: user.email };
        },
    },
});
