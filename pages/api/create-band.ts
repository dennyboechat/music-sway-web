import { getInvitationEmails, inviteMembers } from '@/lib/api/bands';
import { createGraphQLHandler } from '@/lib/api/graphql-handler';
import { requireSessionUser } from '@/lib/api/session-user';
import { requireText } from '@/lib/api/validation';
import { transaction } from '@/lib/db';

export default createGraphQLHandler({
    Mutation: {
        addBand: async (root, { input }, context) => {
            const user = await requireSessionUser(context);
            const name = requireText(input.name, 'name');

            return transaction(async query => {
                const [band] = await query(
                    'INSERT INTO band (name, owner_id) VALUES ($1, $2) RETURNING id',
                    [name, user.id]
                );
                await inviteMembers(query, band.id, getInvitationEmails(input.members));

                return { id: band.id, name, ownerId: user.id };
            });
        },
    },
});
