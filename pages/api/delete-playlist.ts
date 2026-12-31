import { createGraphQLHandler } from '@/lib/api/graphql-handler';
import { requireSessionUser } from '@/lib/api/session-user';
import { badInput, requireId } from '@/lib/api/validation';
import { query } from '@/lib/db';

export default createGraphQLHandler({
    Mutation: {
        removePlaylist: async (root, args, context) => {
            const user = await requireSessionUser(context);
            const id = requireId(args.id);

            // The tables have no cascading deletes, so remove the related rows in the same statement.
            const removed = await query(`
                WITH removed AS (
                    DELETE FROM playlist WHERE id = $1 AND owner_id = $2 RETURNING id
                ),
                removed_playlist_entry AS (
                    DELETE FROM playlist_entry WHERE playlist_id IN (SELECT id FROM removed)
                )
                SELECT id FROM removed
                `,
                [id, user.id]
            );
            if (!removed.length) {
                throw badInput('User cannot delete this playlist.');
            }

            return { msg: `Playlist ${id} deleted.` };
        },
    },
});
