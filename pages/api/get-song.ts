import { createGraphQLHandler } from '@/lib/api/graphql-handler';
import { getSessionUser } from '@/lib/api/session-user';
import { groupSongs, SONG_COLUMNS } from '@/lib/api/songs';
import { requireId } from '@/lib/api/validation';
import { query } from '@/lib/db';

export default createGraphQLHandler({
    Query: {
        song: async (root, args, context) => {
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
                    song.id = $1 AND
                    song.owner_id = $2
                ORDER BY
                    song_entry.id
                `,
                [requireId(args.id), user.id]
            );
            return groupSongs(rows)[0] ?? null;
        },
    },
});
