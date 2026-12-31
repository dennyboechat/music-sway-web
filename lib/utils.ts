import { v4 } from 'uuid';
import Restriction from '@/lib/restriction';
import { orderBy } from 'lodash';
import type { NewSongEntry, NewSong, Song, NewPlaylist } from '../types';

let scroll: ReturnType<typeof setInterval>;

export const getNewSongEntry = (): NewSongEntry => {
    return {
        uuid: v4(),
        id: null,
        title: '',
        content: '',
    }
}

export const getNewSong = ({ addEntry }: { addEntry: boolean }): NewSong => {
    const entries = [];
    if (addEntry) {
        entries.push(getNewSongEntry());
    }
    return {
        id: null,
        title: '',
        artist: '',
        category: '',
        observation: '',
        entries,
        restrictionId: Restriction.PUBLIC.id,
    };
}

export const getNewPlaylist = (): NewPlaylist => {
    return {
        id: null,
        name: '',
        observation: '',
        restrictionId: Restriction.BAND.id,
        entries: [],
    };
}

export const validateSong = ({ songTitle, songRestrictionId }: { songTitle: string, songRestrictionId: number }): string[] => {
    const invalidMessages = [];
    if (!songTitle?.trim()) {
        invalidMessages.push('Title');
    }
    if (!songRestrictionId) {
        invalidMessages.push('Restriction');
    }
    return invalidMessages;
}

export const validatePlaylist = ({ playlistName, playlistRestrictionId }: { playlistName: string, playlistRestrictionId?: number }): string[] => {
    const invalidMessages = [];
    if (!playlistName?.trim()) {
        invalidMessages.push('Playlist Name');
    }
    if (!playlistRestrictionId) {
        invalidMessages.push('Restriction');
    }
    return invalidMessages;
}

export const validateBand = ({ bandName }: { bandName: string }): string[] => {
    const invalidMessages = [];
    if (!bandName?.trim()) {
        invalidMessages.push('Band Name');
    }
    return invalidMessages;
}

export const validateUser = ({ userName }: { userName: string }): string[] => {
    const invalidMessages = [];
    if (!userName || !userName.trim()) {
        invalidMessages.push('Your Name');
    }
    return invalidMessages;
}

export const getParsedCharacterText = ({ text }: { text?: string | null }): string => {
    if (text) {
        return text.toLowerCase()
            .replace(/[àáâãäå]/g, 'a')
            .replace(/æ/g, 'ae')
            .replace(/ç/g, 'c')
            .replace(/[èéêë]/g, 'e')
            .replace(/[ìíîï]/g, 'i')
            .replace(/ñ/g, 'n')
            .replace(/[òóôõö]/g, 'o')
            .replace(/œ/g, 'oe')
            .replace(/[ùúûü]/g, 'u')
            .replace(/[ýÿ]/g, 'y');
    }
    return '';
}

export const scrollToPageTop = (): void => {
    window.scrollTo({
        top: 0,
    });
}

export const autoPageScrollDownStart = (speed = 100): void => {
    scroll = setInterval(
        () => { window.scrollBy(0, 1); },
        speed
    );
}

export const autoPageScrollDownStop = (): void => {
    clearInterval(scroll);
}

// The editor stores accents as entities ("&ccedil;"), so read the text the way it is displayed.
const getHtmlText = (html?: string | null): string => {
    if (!html) {
        return '';
    }
    // Keeps words of different lines apart, but not the parts of a word that is formatted half way.
    const spacedHtml = html.replace(/<(?=\/?(?:p|div|br|hr|h[1-6]|ul|ol|li|blockquote)\b)/gi, ' <');
    const text = new DOMParser().parseFromString(spacedHtml, 'text/html').body.textContent ?? '';
    return text.replace(/\s+/g, ' ');
}

// Position in the results, from the best match to the worst. Null when the song does not match.
const getFilterOrder = (song: Song, filterText: string): number | null => {
    const matches = (text?: string | null) => getParsedCharacterText({ text }).includes(filterText);

    if (getParsedCharacterText({ text: song.title }).startsWith(filterText)) return 1;
    if (matches(song.title)) return 2;
    if (matches(song.artist)) return 3;
    if (matches(song.category)) return 4;
    if (matches(song.observation)) return 5;
    if (song.entries?.some(entry => matches(entry.title))) return 6;
    if (song.entries?.some(entry => matches(getHtmlText(entry.content)))) return 7;
    return null;
}

export const filterSongs = ({ songs, songsFilterValue }: { songs?: Song[] | null, songsFilterValue?: string }): Song[] => {
    if (!songs) {
        return [];
    }
    const filterText = getParsedCharacterText({ text: songsFilterValue });
    if (!filterText) {
        return songs;
    }
    const matchingSongs = songs
        .map(song => ({ song, order: getFilterOrder(song, filterText) }))
        .filter(({ order }) => order !== null);
    return orderBy(matchingSongs, ['order']).map(({ song }) => song);
}

export const isSameEmail = (email?: string | null, otherEmail?: string | null): boolean => {
    return !!email && !!otherEmail && email.trim().toLowerCase() === otherEmail.trim().toLowerCase();
}

export const validateEmail = ({ email }: { email: string }): string | null => {
    if (email && email.trim().length) {
        const regexExp = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/gi;
        if (!regexExp.test(email.trim())) {
            return `Email ${email} is invalid.`;
        }
    }
    return null;
}

export const focusLastElement = ({ rootElemRef, elementRef }: { rootElemRef: string, elementRef: string }): void => {
    const rootElem = document.querySelector(rootElemRef);
    if (rootElem) {
        const foundElements = rootElem.querySelectorAll(elementRef) as NodeListOf<HTMLElement>;
        if (foundElements && foundElements.length > 0) {
            foundElements[foundElements.length - 1].focus();
        }
    }
}
