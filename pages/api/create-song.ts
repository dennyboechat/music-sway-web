import { createGraphQLHandler } from '@/lib/api/graphql-handler';
import { requireSessionUser } from '@/lib/api/session-user';
import { insertSongEntries } from '@/lib/api/songs';
import { requireId, requireText } from '@/lib/api/validation';
import { transaction } from '@/lib/db';

export default createGraphQLHandler({
    Mutation: {
        addSong: async (root, { input }, context) => {
            const user = await requireSessionUser(context);
            const { artist, category, observation, entries } = input;
            const title = requireText(input.title, 'title');
            const restrictionId = requireId(input.restrictionId, 'restrictionId');

            return transaction(async query => {
                const [song] = await query(`
                    INSERT INTO
                        song (title, artist, category, observation, restriction_id, owner_id)
                    VALUES
                        ($1, $2, $3, $4, $5, $6)
                    RETURNING id
                    `,
                    [title, artist, category, observation, restrictionId, user.id]
                );
                await insertSongEntries(query, song.id, entries);

                return { id: song.id, title, artist, category, observation, restrictionId, ownerId: user.id };
            });
        },
    },
});
