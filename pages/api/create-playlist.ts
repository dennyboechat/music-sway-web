import { createGraphQLHandler } from '@/lib/api/graphql-handler';
import { insertPlaylistEntries } from '@/lib/api/playlists';
import { requireSessionUser } from '@/lib/api/session-user';
import { requireId, requireText } from '@/lib/api/validation';
import { transaction } from '@/lib/db';

export default createGraphQLHandler({
    Mutation: {
        addPlaylist: async (root, { input }, context) => {
            const user = await requireSessionUser(context);
            const { observation, entries } = input;
            const name = requireText(input.name, 'name');
            const restrictionId = requireId(input.restrictionId, 'restrictionId');

            return transaction(async query => {
                const [playlist] = await query(`
                    INSERT INTO
                        playlist (name, observation, restriction_id, owner_id)
                    VALUES
                        ($1, $2, $3, $4)
                    RETURNING id
                    `,
                    [name, observation, restrictionId, user.id]
                );
                await insertPlaylistEntries(query, { playlistId: playlist.id, ownerId: user.id, entries });

                return { id: playlist.id, name, observation, restrictionId, ownerId: user.id };
            });
        },
    },
});
