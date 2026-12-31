import { createGraphQLHandler } from '@/lib/api/graphql-handler';
import { getSessionUser } from '@/lib/api/session-user';
import { requireId } from '@/lib/api/validation';
import { query } from '@/lib/db';

export default createGraphQLHandler({
    Query: {
        playlist: async (root, args, context) => {
            const user = await getSessionUser(context);
            if (!user) {
                return null;
            }

            const id = requireId(args.id);
            const [playlist] = await query(
                'SELECT id, name, observation, restriction_id, owner_id FROM playlist WHERE id = $1 AND owner_id = $2',
                [id, user.id]
            );
            if (!playlist) {
                return null;
            }

            const entries = await query(
                'SELECT id, song_id, order_index FROM playlist_entry WHERE playlist_id = $1 ORDER BY order_index, id',
                [id]
            );
            return {
                id: playlist.id,
                name: playlist.name,
                observation: playlist.observation,
                restrictionId: playlist.restriction_id,
                ownerId: playlist.owner_id,
                entries: entries.map(entry => ({
                    id: entry.id,
                    orderIndex: entry.order_index,
                    song: { id: entry.song_id },
                })),
            };
        },
    },
});
