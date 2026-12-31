import type { Query } from '@/lib/db';

interface SongEntryInput {
    title?: string | null;
    content?: string | null;
}

export const SONG_COLUMNS = `
    song.id,
    song.title,
    song.artist,
    song.category,
    song.observation,
    song.restriction_id,
    song.owner_id,
    song_entry.id AS entry_id,
    song_entry.title AS entry_title,
    song_entry.content AS entry_content,
    "user".name AS owner_name
`;

// Turns the song/song_entry join (one row per entry) into songs that hold their entries.
export const groupSongs = (rows: any[]) => {
    const songs = new Map<number, any>();
    for (const row of rows) {
        let song = songs.get(row.id);
        if (!song) {
            song = {
                id: row.id,
                title: row.title,
                artist: row.artist,
                category: row.category,
                observation: row.observation,
                restrictionId: row.restriction_id,
                ownerId: row.owner_id,
                ownerName: row.owner_name,
                entries: [],
            };
            songs.set(row.id, song);
        }
        if (row.entry_id) {
            song.entries.push({ id: row.entry_id, title: row.entry_title, content: row.entry_content });
        }
    }
    return [...songs.values()];
};

export const insertSongEntries = async (query: Query, songId: number, entries?: SongEntryInput[] | null) => {
    for (const entry of entries ?? []) {
        await query(
            'INSERT INTO song_entry (title, content, song_id) VALUES ($1, $2, $3)',
            [entry.title, entry.content, songId]
        );
    }
};
