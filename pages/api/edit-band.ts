import { getInvitationEmails, inviteMembers } from '@/lib/api/bands';
import { createGraphQLHandler } from '@/lib/api/graphql-handler';
import { requireSessionUser } from '@/lib/api/session-user';
import { badInput, requireId, requireText } from '@/lib/api/validation';
import { transaction } from '@/lib/db';

export default createGraphQLHandler({
    Mutation: {
        editBand: async (root, { input }, context) => {
            const user = await requireSessionUser(context);
            const id = requireId(input.id);
            const name = requireText(input.name, 'name');
            const emails = getInvitationEmails(input.members);

            return transaction(async query => {
                const updated = await query(
                    'UPDATE band SET name = $1 WHERE id = $2 AND owner_id = $3 RETURNING id',
                    [name, id, user.id]
                );
                // No row means it does not exist or belongs to someone else: do not touch anything related to it.
                if (!updated.length) {
                    throw badInput('User cannot update this band.');
                }

                // Members who stay keep their row, because it holds their link to the band and their answer.
                await query(`
                    DELETE FROM
                        user_band
                    WHERE
                        band_id = $1 AND
                        LOWER(user_invitation_email) <> ALL($2::varchar[])
                    `,
                    [id, emails]
                );
                await inviteMembers(query, id, emails);

                return { id, name, ownerId: user.id };
            });
        },
    },
});
