import { PGlite } from '@electric-sql/pglite';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import * as mutations from '@/graphQl/mutations';
import * as queries from '@/graphQl/queries';
import { schema } from '../scripts/schema';

const { db, session } = vi.hoisted(() => ({
    db: { current: null as unknown as PGlite },
    session: { email: null as string | null },
}));

vi.mock('@vercel/postgres', () => {
    const client = {
        query: (q: string, values?: unknown[]) => db.current.query(q, values),
        release: () => { },
    };
    return { createPool: () => ({ query: client.query, connect: async () => client }) };
});
vi.mock('next-auth/next', () => ({
    getServerSession: async () => session.email && { user: { email: session.email } },
}));

const routes = import.meta.glob<{ default: (req: any, res: any) => Promise<unknown> }>('../pages/api/*.ts');

const call = async (email: string | null, route: string, query: string, variables = {}) => {
    session.email = email;
    const { default: handler } = await routes[`../pages/api/${route}.ts`]();
    let body = '';
    const append = (chunk?: string) => { body += chunk ?? ''; };
    const res = { statusCode: 200, setHeader() { }, write: append, send: append, end: append, status() { return res; } };
    await handler({
        method: 'POST',
        url: `/api/${route}`,
        headers: { 'content-type': 'application/json' },
        body: { query, variables },
        query: {},
    }, res);
    return JSON.parse(body);
};

const JOHN = 'john@example.com';
const PAUL = 'paul@example.com';
const YOKO = 'yoko@example.com';
const PRIVATE = 1, BAND = 2, PUBLIC = 3;
const APPROVED = 1, PENDING = 2, DENIED = 3;

const addSong = async (email: string, input = {}) => {
    const { data } = await call(email, 'create-song', mutations.createSong, {
        input: { title: 'Help!', restrictionId: BAND, entries: [{ title: 'A', content: 'a' }, { title: 'B', content: 'b' }], ...input },
    });
    return data.addSong.id as string;
};
const addBand = async (owner: string, ...emails: string[]) => {
    const { data } = await call(owner, 'create-band', mutations.createBand, {
        input: { name: 'Beatles', members: emails.map(invitationEmail => ({ invitationEmail })) },
    });
    return data.addBand.id as string;
};
const answer = (email: string, bandId: string, invitationStatus: number) =>
    call(email, 'edit-user-invitation-band', mutations.updateUserInvitationBand, { input: { bandId, invitationStatus } });
const getSongs = async (email: string) => (await call(email, 'get-songs', queries.songsQuery)).data.songs;
const getBandsSongs = async (email: string) => (await call(email, 'get-bands-songs', queries.bandsSongsQuery)).data.bandsSongs;
const getPlaylists = async (email: string) => (await call(email, 'get-playlists', queries.playlistsQuery)).data.playlists;
const count = async (table: string) => (await db.current.query<{ n: number }>(`SELECT COUNT(*)::int AS n FROM ${table}`)).rows[0].n;

beforeAll(async () => {
    db.current = new PGlite();
    await db.current.exec(schema);
    await db.current.exec(schema); // The migration can run again.
}, 60_000);

beforeEach(async () => {
    await db.current.exec('TRUNCATE "user", song, song_entry, playlist, playlist_entry, band, user_band RESTART IDENTITY CASCADE');
    for (const [email, name] of [[JOHN, 'John'], [PAUL, 'Paul'], [YOKO, 'Yoko']]) {
        await call(email, 'create-user', mutations.createUser, { input: { name } });
    }
});

describe('users', () => {
    it('loads only the signed in user', async () => {
        const query = '{ user { name email } }';
        expect((await call(JOHN, 'get-user', query)).data.user).toEqual({ name: 'John', email: JOHN });
        expect((await call('new@example.com', 'get-user', query))).toEqual({ data: { user: null } });
        expect((await call(null, 'get-user', query)).errors).toHaveLength(1);
    });

    it('is not created twice', async () => {
        expect((await call(JOHN, 'create-user', mutations.createUser, { input: { name: 'John' } })).errors).toHaveLength(1);
        expect(await count('"user"')).toBe(3);
    });
});

describe('songs', () => {
    it('are created, loaded, edited and deleted by their owner', async () => {
        const id = await addSong(JOHN);
        const input = { id, title: 'Girl', restrictionId: PRIVATE, entries: [{ title: 'C', content: 'c' }] };
        expect((await call(JOHN, 'get-song', queries.songQuery, { id })).data.song).toMatchObject({
            title: 'Help!', ownerName: 'John', entries: [{ title: 'A' }, { title: 'B' }],
        });
        expect((await call(JOHN, 'edit-song', mutations.updateSong, { input })).errors).toBeUndefined();
        expect(await getSongs(JOHN)).toMatchObject([{ title: 'Girl', restrictionId: PRIVATE, entries: [{ content: 'c' }] }]);
        expect((await call(JOHN, 'delete-song', mutations.deleteSong, { id })).data.removeSong.msg).toContain('deleted');
        expect(await count('song') + await count('song_entry')).toBe(0);
    });

    it('cannot be read, edited or deleted by someone else', async () => {
        const id = await addSong(JOHN);
        expect((await call(YOKO, 'get-song', queries.songQuery, { id })).data.song).toBeNull();
        expect((await call(YOKO, 'edit-song', mutations.updateSong, { input: { id, title: 'Mine', restrictionId: 1 } })).errors).toHaveLength(1);
        expect((await call(YOKO, 'delete-song', mutations.deleteSong, { id })).errors).toHaveLength(1);
        expect(await getSongs(JOHN)).toMatchObject([{ title: 'Help!', entries: [{}, {}] }]);
    });

    it('report an error when nobody is signed in or the title is blank', async () => {
        const input = { title: 'Help!', restrictionId: PUBLIC };
        expect((await call(null, 'create-song', mutations.createSong, { input })).errors).toHaveLength(1);
        expect((await call(JOHN, 'create-song', mutations.createSong, { input: { ...input, title: ' ' } })).errors).toHaveLength(1);
        expect(await count('song')).toBe(0);
    });

    it('keep their lyrics when an edit fails half way', async () => {
        const log = vi.spyOn(console, 'error').mockImplementation(() => { });
        const id = await addSong(JOHN);
        const tooLong = 'x'.repeat(256);
        const input = { id, title: 'Changed', restrictionId: BAND, entries: [{ title: 'ok' }, { title: tooLong }] };
        const { errors } = await call(JOHN, 'edit-song', mutations.updateSong, { input });
        // The database error is logged, but not sent to the browser.
        expect(errors).toMatchObject([{ message: 'Something went wrong.' }]);
        expect(log).toHaveBeenCalledTimes(1);
        log.mockRestore();
        expect(await getSongs(JOHN)).toMatchObject([{ title: 'Help!', entries: [{ title: 'A' }, { title: 'B' }] }]);
    });
});

describe('bands', () => {
    it('share songs only with confirmed members, and never the private ones', async () => {
        const bandId = await addBand(JOHN, PAUL);
        await addSong(JOHN);
        await addSong(JOHN, { title: 'Secret', restrictionId: PRIVATE });
        expect(await getBandsSongs(PAUL)).toEqual([]);
        await answer(PAUL, bandId, APPROVED);
        expect(await getBandsSongs(PAUL)).toMatchObject([{ title: 'Help!' }]);
        expect(await getBandsSongs(YOKO)).toEqual([]);
        await answer(PAUL, bandId, DENIED);
        expect(await getBandsSongs(PAUL)).toEqual([]);
    });

    it('do not repeat the lyrics of people who share more than one band', async () => {
        await answer(PAUL, await addBand(JOHN, PAUL), APPROVED);
        await answer(PAUL, await addBand(JOHN, PAUL), APPROVED);
        await addSong(JOHN);
        expect((await getBandsSongs(PAUL))[0].entries).toHaveLength(2);
    });

    it('share songs between two members', async () => {
        const bandId = await addBand(JOHN, PAUL, YOKO);
        await answer(PAUL, bandId, APPROVED);
        await answer(YOKO, bandId, APPROVED);
        await addSong(PAUL);
        expect(await getBandsSongs(YOKO)).toMatchObject([{ ownerName: 'Paul' }]);
    });

    it('match invitations ignoring case, and keep the answers when edited', async () => {
        const bandId = await addBand(JOHN, 'Paul@Example.com', PAUL);
        // Invitations saved before emails were normalized.
        await db.current.query('UPDATE user_band SET user_invitation_email = $1', ['PAUL@example.com']);
        expect((await answer(PAUL, bandId, APPROVED)).errors).toBeUndefined();
        const input = { id: bandId, name: 'Wings', members: [{ invitationEmail: PAUL }, { invitationEmail: YOKO }] };
        await call(JOHN, 'edit-band', mutations.updateBand, { input });
        const { data } = await call(JOHN, 'get-user-bands', queries.bandsQuery);
        expect(data.bands).toMatchObject([{ name: 'Wings', members: [{ status: `${APPROVED}` }, { status: `${PENDING}` }] }]);
        const invitations = await call(YOKO, 'get-user-invitation-bands', queries.userInvitationBandsQuery);
        expect(invitations.data.userInvitationBands).toMatchObject([{ ownerName: 'John', members: [{ invitationEmail: YOKO }] }]);
    });

    it('cannot be joined without an invitation, or changed by others', async () => {
        const bandId = await addBand(JOHN, PAUL);
        expect((await answer(YOKO, bandId, APPROVED)).errors).toHaveLength(1);
        expect((await answer(PAUL, bandId, 99)).errors).toHaveLength(1);
        expect((await call(PAUL, 'edit-band', mutations.updateBand, { input: { id: bandId, name: 'x' } })).errors).toHaveLength(1);
        expect((await call(PAUL, 'delete-band', mutations.deleteBand, { id: bandId })).errors).toHaveLength(1);
        expect((await call(JOHN, 'delete-band', mutations.deleteBand, { id: bandId })).errors).toBeUndefined();
        expect(await count('user_band')).toBe(0);
    });
});

describe('copying songs', () => {
    it('copies shared songs with their lyrics in order', async () => {
        await answer(PAUL, await addBand(JOHN, PAUL), APPROVED);
        const ids = [Number(await addSong(JOHN))];
        expect((await call(PAUL, 'copy-songs', mutations.copySongs, { ids })).errors).toBeUndefined();
        expect(await getSongs(PAUL)).toMatchObject([{ title: 'Help!', ownerName: 'Paul', entries: [{ title: 'A' }, { title: 'B' }] }]);
    });

    it('copies nothing when one of the songs is not shared', async () => {
        await answer(PAUL, await addBand(JOHN, PAUL), APPROVED);
        const ids = [Number(await addSong(JOHN)), Number(await addSong(JOHN, { restrictionId: PRIVATE }))];
        expect((await call(PAUL, 'copy-songs', mutations.copySongs, { ids })).errors).toHaveLength(1);
        expect(await getSongs(PAUL)).toEqual([]);
    });
});

describe('playlists', () => {
    it('are shared with the band, in order, and only hold songs of their owner', async () => {
        await answer(PAUL, await addBand(JOHN, PAUL), APPROVED);
        const first = await addSong(JOHN, { title: 'First' });
        const second = await addSong(JOHN, { title: 'Second', restrictionId: PRIVATE });
        const foreign = await addSong(YOKO);
        const entries = [{ songId: second, orderIndex: 2 }, { songId: first, orderIndex: 1 }, { songId: foreign, orderIndex: 3 }, { songId: first, orderIndex: 4 }];
        const input = { name: 'Gig', restrictionId: BAND, entries };
        const { data } = await call(JOHN, 'create-playlist', mutations.createPlaylist, { input });
        const id = data.addPlaylist.id;

        const expected = [{ name: 'Gig', ownerName: 'John', entries: ['First', 'Second', 'First'].map(title => ({ song: { title, entries: [{}, {}] } })) }];
        expect(await getPlaylists(JOHN)).toMatchObject(expected);
        expect(await getPlaylists(PAUL)).toMatchObject(expected);
        expect(await getPlaylists(YOKO)).toEqual([]);

        expect((await call(JOHN, 'get-playlist', queries.playlistQuery, { id })).data.playlist.entries).toMatchObject([{ song: { id: first } }, { song: { id: second } }, { song: { id: first } }]);
        expect((await call(PAUL, 'get-playlist', queries.playlistQuery, { id })).data.playlist).toBeNull();

        const edit = { id, name: 'Solo', restrictionId: PRIVATE, entries: [{ songId: second, orderIndex: 1 }] };
        expect((await call(PAUL, 'edit-playlist', mutations.updatePlaylist, { input: edit })).errors).toHaveLength(1);
        await call(JOHN, 'edit-playlist', mutations.updatePlaylist, { input: edit });
        expect(await getPlaylists(PAUL)).toEqual([]);
        expect(await getPlaylists(JOHN)).toMatchObject([{ name: 'Solo', entries: [{ song: { title: 'Second' } }] }]);

        expect((await call(PAUL, 'delete-playlist', mutations.deletePlaylist, { id })).errors).toHaveLength(1);
        await call(JOHN, 'delete-playlist', mutations.deletePlaylist, { id });
        expect(await count('playlist_entry')).toBe(0);
    });
});
