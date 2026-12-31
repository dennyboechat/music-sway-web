import { shareBandSql } from '@/lib/api/bands';
import { createGraphQLHandler } from '@/lib/api/graphql-handler';
import { requireSessionUser } from '@/lib/api/session-user';
import { badInput, requireId } from '@/lib/api/validation';
import { transaction } from '@/lib/db';
import Restriction from '@/lib/restriction';

export default createGraphQLHandler({
    Mutation: {
        addSongs: async (root, args: { ids: unknown[] }, context) => {
            const user = await requireSessionUser(context);
            const ids = [...new Set(args.ids.map(id => requireId(id, 'ids')))];

            await transaction(async query => {
                // Same rule as get-bands-songs: own songs, or band/public songs of someone in the user's bands.
                const allowedSongs = await query(`
                    SELECT
                        song.id
                    FROM
                        song
                    WHERE
                        song.id = ANY($1::int[]) AND
                        (
                            song.owner_id = $2 OR
                            (
                                song.restriction_id IN (${Restriction.BAND.id}, ${Restriction.PUBLIC.id}) AND
                                ${shareBandSql('song.owner_id', '$2')}
                            )
                        )
                    `,
                    [ids, user.id]
                );
                if (allowedSongs.length !== ids.length) {
                    throw badInput('User cannot copy these songs.');
                }

                for (const songId of ids) {
                    const [copy] = await query(`
                        INSERT INTO
                            song (title, artist, category, observation, restriction_id, owner_id)
                        SELECT
                            title, artist, category, observation, restriction_id, $1::int
                        FROM
                            song
                        WHERE
                            id = $2
                        RETURNING id
                        `,
                        [user.id, songId]
                    );
                    await query(`
                        INSERT INTO
                            song_entry (title, content, song_id)
                        SELECT
                            title, content, $1::int
                        FROM
                            song_entry
                        WHERE
                            song_id = $2
                        ORDER BY
                            id
                        `,
                        [copy.id, songId]
                    );
                }
            });

            return { msg: `Songs ${ids} copied.` };
        },
    },
});
