import { useSession } from 'next-auth/react';
import useSWRImmutable from 'swr/immutable';
import { createGraphQLClient } from '@/lib/graphql-client';
import {
  songsQuery,
  bandsSongsQuery,
  songQuery,
  playlistsQuery,
  playlistQuery,
  bandsQuery,
  userInvitationBandsQuery,
} from '@/graphQl/queries';

// Always the same array, so that consumers do not re-render while there is no data.
const NO_ITEMS: never[] = [];

// Cache keys of single records. They include the id, otherwise every record would share one cache entry.
// The API sends ids as strings and the pages use numbers, so they are converted to get the same key.
export const getSongKey = (id: number | string) => [songQuery, Number(id)] as const;
export const getPlaylistKey = (id: number | string) => [playlistQuery, Number(id)] as const;

const useList = (path: string, query: string, field: string) => {
  // Everything belongs to a user, so there is nothing to load before the sign in.
  // The status is not used because it goes back to "loading" while the session is refreshed.
  const { data: session } = useSession();
  const { data, error } = useSWRImmutable(
    session ? query : null,
    query => createGraphQLClient(path).request<any>(query)
  );
  return { items: data?.[field] ?? NO_ITEMS, isLoading: !error && !data, error };
};

const useRecord = (path: string, key: readonly [string, number], field: string) => {
  const { data, error } = useSWRImmutable(
    key,
    ([query, id]) => createGraphQLClient(path).request<any>(query, { id })
  );
  return { record: data?.[field] ?? null, isLoading: !error && !data, error };
};

export const useSongs = () => {
  const { items, isLoading, error } = useList('/api/get-songs', songsQuery, 'songs');
  return { songs: items, isLoadingSongs: isLoading, isErrorLoadingSongs: error };
};

export const useBandsSongs = () => {
  const { items, isLoading, error } = useList('/api/get-bands-songs', bandsSongsQuery, 'bandsSongs');
  return { bandsSongs: items, isLoadingBandsSongs: isLoading, isErrorLoadingBandsSongs: error };
};

export const usePlaylists = () => {
  const { items, isLoading, error } = useList('/api/get-playlists', playlistsQuery, 'playlists');
  return { playlists: items, isLoadingPlaylists: isLoading, isErrorLoadingPlaylists: error };
};

export const useUserBands = () => {
  const { items, isLoading, error } = useList('/api/get-user-bands', bandsQuery, 'bands');
  return { bands: items, isLoadingBands: isLoading, isErrorLoadingBands: error };
};

export const useUserInvitationBands = () => {
  const { items, isLoading, error } = useList('/api/get-user-invitation-bands', userInvitationBandsQuery, 'userInvitationBands');
  return { userInvitationBands: items, isLoadingUserInvitationBands: isLoading, isErrorLoadingUserInvitationBands: error };
};

export const useSong = (id: number) => {
  const { record, isLoading, error } = useRecord('/api/get-song', getSongKey(id), 'song');
  return { song: record, isLoadingSong: isLoading, isErrorLoadingSong: error };
};

export const usePlaylist = (id: number) => {
  const { record, isLoading, error } = useRecord('/api/get-playlist', getPlaylistKey(id), 'playlist');
  return { playlist: record, isLoadingPlaylist: isLoading, isErrorLoadingPlaylist: error };
};
