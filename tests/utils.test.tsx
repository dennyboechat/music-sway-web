// @vitest-environment jsdom
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import HtmlParser from '@/components/html-parser';
import { filterSongs, isSameEmail, validateBand, validatePlaylist, validateSong } from '@/lib/utils';

const song = (id: number, fields: object) => ({
    id, title: '', artist: '', category: '', observation: '', entries: [], restrictionId: 1, ...fields,
}) as any;

describe('validation', () => {
    it('rejects names that only have spaces', () => {
        expect(validateSong({ songTitle: '  ', songRestrictionId: 1 })).toEqual(['Title']);
        expect(validatePlaylist({ playlistName: '  ', playlistRestrictionId: 1 })).toEqual(['Playlist Name']);
        expect(validateBand({ bandName: '  ' })).toEqual(['Band Name']);
        expect(validateSong({ songTitle: 'Help!', songRestrictionId: 1 })).toEqual([]);
    });

    it('compares emails ignoring case', () => {
        expect(isSameEmail('Ringo@Example.com', 'ringo@example.com')).toBe(true);
        expect(isSameEmail(undefined, undefined)).toBe(false);
    });
});

describe('filterSongs', () => {
    const songs = [
        song(1, { entries: [{ content: '<p><strong>Cora&ccedil;&atilde;o</strong> vagabundo</p>' }] }),
        song(2, { title: 'Meu Coração' }),
        song(3, { title: 'Coração' }),
        song(4, { title: 'Yesterday' }),
    ];
    const search = (songsFilterValue: string) => filterSongs({ songs, songsFilterValue }).map(({ id }) => id);

    it('sorts by relevance and ignores accents on both sides', () => {
        expect(search('coração')).toEqual([3, 2, 1]);
        expect(search('CORACAO')).toEqual([3, 2, 1]);
    });

    it('matches phrases across formatting, spaces and lines', () => {
        const content = '<p>Hey <strong>Ju</strong>de,&nbsp;don\'t</p><p>make it bad</p>';
        const find = (songsFilterValue: string) => filterSongs({ songs: [song(1, { entries: [{ content }] })], songsFilterValue });
        expect(find("hey jude, don't make")).toHaveLength(1);
        expect(find("don'tmake")).toHaveLength(0);
    });

    it('does not match HTML tags', () => {
        expect(search('strong')).toEqual([]);
    });

    it('returns everything without a filter and never changes the songs', () => {
        const before = structuredClone(songs);
        expect(search('')).toEqual([1, 2, 3, 4]);
        search('coração');
        expect(songs).toEqual(before);
    });
});

describe('HtmlParser', () => {
    it('keeps the formatting and removes anything that can run code', () => {
        const html = renderToStaticMarkup(
            <HtmlParser content={'<p style="color: red;">Hey <b>Jude</b></p><iframe srcdoc="<script>alert(1)</script>"></iframe><img src="x" onerror="alert(1)"><style>body{display:none}</style><form><input></form>'} />
        );
        expect(html).toContain('<p style="color:red">Hey <b>Jude</b></p>');
        expect(html).not.toMatch(/iframe|script|onerror|<style|form|input/);
    });
});
