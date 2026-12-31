import { shareBandSql } from '@/lib/api/bands';
import { createGraphQLHandler } from '@/lib/api/graphql-handler';
import { getSessionUser } from '@/lib/api/session-user';
import { groupSongs, SONG_COLUMNS } from '@/lib/api/songs';
import { query } from '@/lib/db';
import Restriction from '@/lib/restriction';

export default createGraphQLHandler({
    Query: {
        bandsSongs: async (root, args, context) => {
            const user = await getSessionUser(context);
            if (!user) {
                return null;
            }

            const rows = await query(`
                SELECT ${SONG_COLUMNS}
                FROM
                    song
                INNER JOIN
                    "user" ON "user".id = song.owner_id
                LEFT JOIN
                    song_entry ON song_entry.song_id = song.id
                WHERE
                    song.owner_id <> $1 AND
                    song.restriction_id IN (${Restriction.BAND.id}, ${Restriction.PUBLIC.id}) AND
                    ${shareBandSql('song.owner_id', '$1')}
                ORDER BY
                    song.id DESC,
                    song_entry.id
                `,
                [user.id]
            );
            return groupSongs(rows);
        },
    },
});
