import { createGraphQLHandler } from '@/lib/api/graphql-handler';
import { requireSessionUser } from '@/lib/api/session-user';
import { insertSongEntries } from '@/lib/api/songs';
import { badInput, requireId, requireText } from '@/lib/api/validation';
import { transaction } from '@/lib/db';

export default createGraphQLHandler({
    Mutation: {
        editSong: async (root, { input }, context) => {
            const user = await requireSessionUser(context);
            const { artist, category, observation, entries } = input;
            const id = requireId(input.id);
            const title = requireText(input.title, 'title');
            const restrictionId = requireId(input.restrictionId, 'restrictionId');

            return transaction(async query => {
                const updated = await query(`
                    UPDATE
                        song
                    SET
                        title = $1,
                        artist = $2,
                        category = $3,
                        observation = $4,
                        restriction_id = $5
                    WHERE
                        id = $6 AND
                        owner_id = $7
                    RETURNING id
                    `,
                    [title, artist, category, observation, restrictionId, id, user.id]
                );
                // No row means it does not exist or belongs to someone else: do not touch anything related to it.
                if (!updated.length) {
                    throw badInput('User cannot update this song.');
                }

                await query('DELETE FROM song_entry WHERE song_id = $1', [id]);
                await insertSongEntries(query, id, entries);

                return { id, title, artist, category, observation, restrictionId, ownerId: user.id };
            });
        },
    },
});
