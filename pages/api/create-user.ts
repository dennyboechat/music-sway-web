import { createGraphQLHandler } from '@/lib/api/graphql-handler';
import { getSessionUser, requireSessionEmail } from '@/lib/api/session-user';
import { badInput, requireText } from '@/lib/api/validation';
import { query } from '@/lib/db';

export default createGraphQLHandler({
    Mutation: {
        addUser: async (root, { input }, context) => {
            const email = requireSessionEmail(context);
            const name = requireText(input.name, 'name');

            if (await getSessionUser(context)) {
                throw badInput('User already exists.');
            }

            const [user] = await query(
                'INSERT INTO "user" (name, email) VALUES ($1, $2) RETURNING id',
                [name, email]
            );
            return { id: user.id, name, email };
        },
    },
});
