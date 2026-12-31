import { shareBandSql } from '@/lib/api/bands';
import { createGraphQLHandler } from '@/lib/api/graphql-handler';
import { getSessionUser } from '@/lib/api/session-user';
import { groupSongs, SONG_COLUMNS } from '@/lib/api/songs';
import { query } from '@/lib/db';
import Restriction from '@/lib/restriction';

export default createGraphQLHandler({
    Query: {
        playlists: async (root, args, context) => {
            const user = await getSessionUser(context);
            if (!user) {
                return null;
            }

            const playlists = await query(`
                SELECT
                    playlist.id,
                    playlist.name,
                    playlist.observation,
                    playlist.restriction_id,
                    playlist.owner_id,
                    "user".name AS owner_name
                FROM
                    playlist
                INNER JOIN
                    "user" ON "user".id = playlist.owner_id
                WHERE
                    playlist.owner_id = $1 OR
                    (
                        playlist.restriction_id = ${Restriction.BAND.id} AND
                        ${shareBandSql('playlist.owner_id', '$1')}
                    )
                ORDER BY
                    playlist.name,
                    playlist.id
                `,
                [user.id]
            );
            if (!playlists.length) {
                return [];
            }

            const playlistIds = playlists.map(playlist => playlist.id);
            const [entries, songRows] = await Promise.all([
                query(`
                    SELECT id, playlist_id, song_id, order_index
                    FROM playlist_entry
                    WHERE playlist_id = ANY($1::int[])
                    ORDER BY order_index, id
                    `,
                    [playlistIds]
                ),
                // Sharing a playlist shares every song in it, whatever the song's own restriction is.
                query(`
                    SELECT ${SONG_COLUMNS}
                    FROM
                        song
                    INNER JOIN
                        "user" ON "user".id = song.owner_id
                    LEFT JOIN
                        song_entry ON song_entry.song_id = song.id
                    WHERE
                        song.id IN (SELECT song_id FROM playlist_entry WHERE playlist_id = ANY($1::int[]))
                    ORDER BY
                        song_entry.id
                    `,
                    [playlistIds]
                ),
            ]);
            const songs = new Map(groupSongs(songRows).map(song => [song.id, song]));

            return playlists.map(playlist => ({
                id: playlist.id,
                name: playlist.name,
                observation: playlist.observation,
                restrictionId: playlist.restriction_id,
                ownerId: playlist.owner_id,
                ownerName: playlist.owner_name,
                entries: entries
                    .filter(entry => entry.playlist_id === playlist.id && songs.has(entry.song_id))
                    .map(entry => ({
                        id: entry.id,
                        orderIndex: entry.order_index,
                        song: songs.get(entry.song_id),
                    })),
            }));
        },
    },
});
