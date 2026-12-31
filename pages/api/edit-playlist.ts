import { createGraphQLHandler } from '@/lib/api/graphql-handler';
import { insertPlaylistEntries } from '@/lib/api/playlists';
import { requireSessionUser } from '@/lib/api/session-user';
import { badInput, requireId, requireText } from '@/lib/api/validation';
import { transaction } from '@/lib/db';

export default createGraphQLHandler({
    Mutation: {
        editPlaylist: async (root, { input }, context) => {
            const user = await requireSessionUser(context);
            const { observation, entries } = input;
            const id = requireId(input.id);
            const name = requireText(input.name, 'name');
            const restrictionId = requireId(input.restrictionId, 'restrictionId');

            return transaction(async query => {
                const updated = await query(`
                    UPDATE
                        playlist
                    SET
                        name = $1,
                        observation = $2,
                        restriction_id = $3
                    WHERE
                        id = $4 AND
                        owner_id = $5
                    RETURNING id
                    `,
                    [name, observation, restrictionId, id, user.id]
                );
                // No row means it does not exist or belongs to someone else: do not touch anything related to it.
                if (!updated.length) {
                    throw badInput('User cannot update this playlist.');
                }

                await query('DELETE FROM playlist_entry WHERE playlist_id = $1', [id]);
                await insertPlaylistEntries(query, { playlistId: id, ownerId: user.id, entries });

                return { id, name, observation, restrictionId, ownerId: user.id };
            });
        },
    },
});
