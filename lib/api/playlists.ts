import type { Query } from '@/lib/db';
import { requireId } from '@/lib/api/validation';

interface PlaylistEntryInput {
    songId: string;
    orderIndex: number;
}

export const insertPlaylistEntries = async (
    query: Query,
    { playlistId, ownerId, entries }: { playlistId: number, ownerId: number, entries?: PlaylistEntryInput[] | null }
) => {
    for (const entry of entries ?? []) {
        // Only the user's own songs can be added, otherwise private songs of others would be readable.
        await query(`
            INSERT INTO
                playlist_entry (song_id, order_index, playlist_id)
            SELECT
                song.id, $2::int, $3::int
            FROM
                song
            WHERE
                song.id = $1 AND
                song.owner_id = $4
            `,
            [requireId(entry.songId, 'songId'), entry.orderIndex, playlistId, ownerId]
        );
    }
};
