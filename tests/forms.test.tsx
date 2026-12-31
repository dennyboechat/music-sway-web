// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { ThemeProvider } from '@mui/material/styles';
import Router from 'next/router';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { mutate } from 'swr';
import { userInvitationBandsQuery } from '@/graphQl/queries';
import AlertMessage from '@/components/alert';
import EditSongForm from '@/components/edit-song-form';
import RestrictionSelection from '@/components/restriction-selection';
import SongForm from '@/components/song-form';
import { MessageStateProvider } from '@/lib/message-store';
import Restriction from '@/lib/restriction';
import { useUserInvitationBands } from '@/lib/swr-hooks';
import themeDark from '@/styles/themeDark';

vi.mock('next/router', () => ({ default: { push: vi.fn(async () => true) } }));
vi.mock('next-auth/react', () => ({ useSession: () => session.current }));
vi.mock('@/components/rich-text-editor', () => ({ RichTextEditor: () => null }));
vi.mock('@/components/header/header-panel', () => ({ default: () => null }));

const session = vi.hoisted(() => ({ current: { data: null, status: 'unauthenticated' } as any }));
const request = vi.hoisted(() => vi.fn());
vi.mock('@/lib/graphql-client', () => ({ createGraphQLClient: () => ({ request }) }));

const MessageProvider = MessageStateProvider as React.FC<React.PropsWithChildren>;
const Provider = ({ children }: React.PropsWithChildren) => (
    <ThemeProvider theme={themeDark}><MessageProvider>{children}</MessageProvider></ThemeProvider>
);
const song = { id: 1, title: 'Help!', restrictionId: Restriction.PRIVATE.id, entries: [{ title: 'A', content: 'a' }] };

beforeEach(() => {
    vi.clearAllMocks();
    session.current = { data: null, status: 'unauthenticated' };
    vi.spyOn(console, 'error').mockImplementation(() => { });
});
afterEach(cleanup);

it('keeps the restriction when the selected option is clicked again', () => {
    const onChange = vi.fn();
    render(
        <RestrictionSelection
            id="restriction"
            selectedRestrictionId={Restriction.PRIVATE.id}
            onChange={onChange}
            options={[Restriction.PUBLIC, Restriction.PRIVATE, Restriction.BAND]}
        />
    );
    fireEvent.click(document.querySelector('button[value="PRIVATE"]')!);
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(document.querySelector('button[value="BAND"]')!);
    expect(onChange).toHaveBeenCalledWith('BAND');
});

it('stays in the song form and shows an error when saving fails', async () => {
    request.mockRejectedValue(new Error('offline'));
    render(<Provider><SongForm song={song} apiEndpoint="/api/edit-song" /><AlertMessage /></Provider>);
    fireEvent.click(document.querySelector('#saveSongButton')!);
    await screen.findByText(/could not be saved/);
    expect(Router.push).not.toHaveBeenCalled();
    expect(document.querySelector<HTMLButtonElement>('#saveSongButton')!.disabled).toBe(false);
});

it('leaves the song form when saving works', async () => {
    request.mockResolvedValue({});
    render(<Provider><SongForm song={song} apiEndpoint="/api/edit-song" /><AlertMessage /></Provider>);
    fireEvent.click(document.querySelector('#saveSongButton')!);
    await waitFor(() => expect(Router.push).toHaveBeenCalledWith('/'));
    await screen.findByText(/was saved/);
});

it('opens the song that was asked for, not the one opened before', async () => {
    request.mockImplementation(async (query, { id }) => ({ song: id === 3 ? null : { ...song, id, title: `Song ${id}` } }));
    const { rerender } = render(<Provider><EditSongForm songId={1} /></Provider>);
    await screen.findByDisplayValue('Song 1');
    rerender(<Provider><EditSongForm songId={2} /></Provider>);
    await screen.findByDisplayValue('Song 2');
    rerender(<Provider><EditSongForm songId={1} /></Provider>);
    await screen.findByDisplayValue('Song 1');
    rerender(<Provider><EditSongForm songId={3} /></Provider>);
    await screen.findByText(/Song not found/);
});

it('loads lists only when signed in, and can reload them while the session is refreshed', async () => {
    request.mockResolvedValue({ userInvitationBands: null });
    const { result, rerender } = renderHook(() => useUserInvitationBands());
    expect(request).not.toHaveBeenCalled();
    session.current = { data: { user: {} }, status: 'authenticated' };
    rerender();
    await waitFor(() => expect(result.current.isLoadingUserInvitationBands).toBe(false));

    // What happens after a new user is saved.
    session.current = { ...session.current, status: 'loading' };
    rerender();
    request.mockResolvedValue({ userInvitationBands: [{ id: 1 }] });
    await act(() => mutate(userInvitationBandsQuery));
    expect(result.current.userInvitationBands).toEqual([{ id: 1 }]);
});

it('loads the song again when it is reopened after being saved', async () => {
    // The API sends ids as strings, while the page reads a number from the URL.
    let title = 'Before';
    request.mockImplementation(async (query, { id }) => ({ song: { ...song, id: `${id}`, title } }));
    const { unmount } = render(<Provider><EditSongForm songId={7} /></Provider>);
    await screen.findByDisplayValue('Before');

    title = 'After';
    vi.mocked(Router.push).mockImplementationOnce(async () => { unmount(); return true; });
    request.mockImplementationOnce(async () => ({}));
    fireEvent.click(document.querySelector('#saveSongButton')!);
    await waitFor(() => expect(Router.push).toHaveBeenCalledWith('/'));

    render(<Provider><EditSongForm songId={7} /></Provider>);
    await screen.findByDisplayValue('After');
});
