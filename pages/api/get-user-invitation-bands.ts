import { groupBands } from '@/lib/api/bands';
import { createGraphQLHandler } from '@/lib/api/graphql-handler';
import { getSessionUser } from '@/lib/api/session-user';
import { query } from '@/lib/db';

export default createGraphQLHandler({
    Query: {
        userInvitationBands: async (root, args, context) => {
            const user = await getSessionUser(context);
            if (!user) {
                return null;
            }

            const rows = await query(`
                SELECT
                    band.id,
                    band.name,
                    band.owner_id,
                    "user".name AS owner_name,
                    user_band.id AS member_id,
                    user_band.user_invitation_email AS member_invitation_email,
                    user_band.band_user_status_id AS member_status_id
                FROM
                    band
                INNER JOIN
                    "user" ON "user".id = band.owner_id
                INNER JOIN
                    user_band ON user_band.band_id = band.id
                WHERE
                    LOWER(user_band.user_invitation_email) = LOWER($1)
                ORDER BY
                    band.id,
                    user_band.id
                `,
                [user.email]
            );
            return groupBands(rows);
        },
    },
});
