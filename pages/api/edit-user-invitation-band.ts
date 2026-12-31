import { createGraphQLHandler } from '@/lib/api/graphql-handler';
import { requireSessionUser } from '@/lib/api/session-user';
import { badInput, requireId } from '@/lib/api/validation';
import BandUserStatus from '@/lib/band-user-status';
import { query } from '@/lib/db';

const ANSWERS: number[] = [BandUserStatus.APPROVED.id, BandUserStatus.DENIED.id];

export default createGraphQLHandler({
    Mutation: {
        editUserInvitationBand: async (root, { input }, context) => {
            const user = await requireSessionUser(context);
            const bandId = requireId(input.bandId, 'bandId');
            const invitationStatus = requireId(input.invitationStatus, 'invitationStatus');
            if (!ANSWERS.includes(invitationStatus)) {
                throw badInput('An invitation can only be confirmed or denied.');
            }

            const updated = await query(`
                UPDATE
                    user_band
                SET
                    user_id = $1,
                    band_user_status_id = $2
                WHERE
                    band_id = $3 AND
                    LOWER(user_invitation_email) = LOWER($4)
                RETURNING id
                `,
                [user.id, invitationStatus, bandId, user.email]
            );
            if (!updated.length) {
                throw badInput('User cannot update this band invitation.');
            }

            return { bandId, userId: user.id, invitationStatus };
        },
    },
});
