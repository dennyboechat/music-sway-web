import React from 'react';
import Router from 'next/router';
import Header from '@/components/header';
import SongEntryForm from '@/components/song-form/song-entry-form';
import RestrictionSelection from '@/components/restriction-selection';
import ConfirmButtonFab from '@/components/confirm-buttons/confirmButtonFab';
import Container from '@mui/material/Container';
import TextField from '@mui/material/TextField';
import Grid from '@mui/material/Grid';
import Autocomplete from '@mui/material/Autocomplete';
import Button from '@mui/material/Button';
import FloatingButton from '@/components/floating-button';
import AddIcon from '@mui/icons-material/Add';
import SaveIcon from '@mui/icons-material/Save';
import SaveAsIcon from '@mui/icons-material/SaveAs';
import HighlightOffIcon from '@mui/icons-material/HighlightOff';
import DeleteIcon from '@mui/icons-material/Delete';
import { useMediaQuery, Theme } from '@mui/material';
import { useSongsState } from '@/lib/songs-store';
import { useMessageState } from '@/lib/message-store';
import styles from '@/styles/general.module.css';
import { v4 } from 'uuid';
import { uniqBy, map, without, pick, orderBy } from 'lodash';
import { getNewSongEntry, validateSong } from '@/lib/utils';
import Restriction, { getRestrictionByName } from '@/lib/restriction';
import { createSong, updateSong, deleteSong } from '@/graphQl/mutations';
import { createGraphQLClient } from '@/lib/graphql-client';
import { useSWRConfig } from 'swr';
import { songsQuery, playlistsQuery } from '@/graphQl/queries';
import { getSongKey } from '@/lib/swr-hooks';
import { Song, SongArtist, SongCategory, SongEntry } from '@/components/types/SongProps';

const SongForm = ({ song, apiEndpoint }: { song: Song, apiEndpoint: string }) => {
    const { songs } = useSongsState();
    const [songTitle, setSongTitle] = React.useState(song?.title);
    const [songArtist, setSongArtist] = React.useState(song?.artist);
    const [songCategory, setSongCategory] = React.useState(song?.category);
    const [songObservation, setSongObservation] = React.useState(song?.observation);
    const [songRestrictionId, setSongRestrictionId] = React.useState(song?.restrictionId);
    const [songEntries, setSongEntries] = React.useState<SongEntry[]>(() => (song?.entries || []).map(entry => ({ ...entry, uuid: entry.uuid || v4() })));
    const [saving, setSaving] = React.useState(false);
    const [savingAndAddingNew, setSavingAndAddingNew] = React.useState(false);
    const [deleting, setDeleting] = React.useState(false);
    const [canceling, setCanceling] = React.useState(false);
    const [showDeleteConfirmation, setShowDeleteConfirmation] = React.useState(false);
    const [hasErrors, setHasErrors] = React.useState(false);
    const { setAlertMessage } = useMessageState();
    const isLgResolution = useMediaQuery((theme: Theme) => theme.breakpoints.up('lg'));
    const { mutate } = useSWRConfig();

    if (!song) {
        return null;
    }

    // The form starts from the cached song, so an outdated one must not be there the next time it opens.
    const forgetCachedSong = () => {
        if (song.id) {
            mutate(getSongKey(song.id), undefined, { revalidate: true });
        }
    }

    const addEntry = () => {
        let entries = [...songEntries];
        entries.push(getNewSongEntry());
        setSongEntries(entries);
    }

    const onSave = ({ addsNew }: { addsNew: boolean }) => async () => {
        const invalidMessages = validateSong({ songTitle, songRestrictionId });
        if (invalidMessages.length) {
            setAlertMessage({ message: `Yoo forgot mandatory fields: ${invalidMessages.join(', ')}`, severity: 'error' });
            setHasErrors(true);
            return;
        }

        if (addsNew) {
            setSavingAndAddingNew(true);
        } else {
            setSaving(true);
        }

        const entries = songEntries.map(obj => pick(obj, ['title', 'content']));

        let variables = {
            input: {
                ...(song.id && { id: song.id }), // Only include id if it exists (for updates)
                title: songTitle.trim(),
                artist: songArtist ? songArtist.trim() : null,
                category: songCategory ? songCategory.trim() : null,
                observation: songObservation,
                restrictionId: songRestrictionId,
                entries: entries,
            }
        }

        try {
            const graphQLClient = createGraphQLClient(apiEndpoint);
            await graphQLClient.request(song.id ? updateSong : createSong, variables);
        } catch (error) {
            console.error(error);
            // Stay in the form, so that nothing the user typed is lost.
            setAlertMessage({ message: `${songTitle} could not be saved. Please try again.`, severity: 'error' });
            setSaving(false);
            setSavingAndAddingNew(false);
            return;
        }

        mutate(songsQuery);
        mutate(playlistsQuery);
        setAlertMessage({ message: `${songTitle} was saved.`, severity: 'success' });

        if (addsNew) {
            await Router.push('/song/new');

            setSongTitle('');
            setSongArtist('');
            setSongCategory('');
            setSongObservation('');
            setSongRestrictionId(Restriction.PUBLIC.id);
            setSongEntries([getNewSongEntry()]);

            setSavingAndAddingNew(false);
        } else {
            await Router.push('/');
            setSaving(false);
        }
        forgetCachedSong();
    };

    const onDelete = () => {
        setShowDeleteConfirmation(true);
    };

    const onCancelDelete = () => {
        setShowDeleteConfirmation(false);
    };

    const onConfirmDelete = async () => {
        setDeleting(true);
        try {
            const graphQLClient = createGraphQLClient('/api/delete-song');
            await graphQLClient.request(deleteSong, { id: song.id });
        } catch (error) {
            console.error(error);
            setAlertMessage({ message: `${songTitle} could not be deleted. Please try again.`, severity: 'error' });
            setDeleting(false);
            return;
        }
        mutate(songsQuery);
        mutate(playlistsQuery);
        await Router.push('/');
        forgetCachedSong();
        setAlertMessage({ message: `${songTitle} is gone forever.`, severity: 'success' });
        setDeleting(false);
    };

    const onCancel = async () => {
        setCanceling(true);
        Router.push('/');
    }

    const onSongEntryValueChanged = ({ field, value, entry }: { field: string, value: string, entry: SongEntry }) => {
        setSongEntries(entries => entries.map(obj => obj.uuid === entry.uuid ? { ...obj, [field]: value } : obj));
    };

    const onRemoveSongEntry = ({ entry }: { entry: SongEntry }) => {
        setSongEntries(entries => entries.filter(e => e.uuid !== entry.uuid));
    };

    let artists: (null | undefined | SongArtist)[] = [];
    let categories: (null | undefined | SongCategory)[] = [];
    if (songs && songs.length) {
        artists = without(map(uniqBy(songs, s => { return s.artist; }), 'artist'), null, undefined, '');
        artists = orderBy(artists);
        categories = without(map(uniqBy(songs, s => { return s.category; }), 'category'), null, undefined, '');
        categories = orderBy(categories);
    }

    const handleSetSongRestrictionId = (name: string) => {
        const restriction = getRestrictionByName(name);
        setSongRestrictionId(restriction ? restriction.id : Restriction.PUBLIC.id);
    }

    const disabled = saving || savingAndAddingNew || deleting || canceling;

    let saveAndAddNewButton;
    if (!showDeleteConfirmation) {
        let buttonLabel;
        if (savingAndAddingNew) {
            buttonLabel = 'Saving';
        } else {
            buttonLabel = (
                <div className={styles.button_label_wrapper}>
                    {'Save'}
                    <div className={styles.button_caption_text}>
                        {'& Add New'}
                    </div>
                </div>
            );
        }
        saveAndAddNewButton = (
            <FloatingButton
                id="saveAndAddNewSongButton"
                ariaLabel="saveAndAddNew"
                disabled={disabled}
                label={buttonLabel}
                icon={<SaveAsIcon />}
                onClick={onSave({ addsNew: true })}
                size={undefined}
                title={undefined}
                href={undefined}
            />
        );
    }

    let deleteButton;
    if (song.id) {
        if (showDeleteConfirmation) {
            deleteButton = (
                <ConfirmButtonFab
                    onConfirm={onConfirmDelete}
                    onCancel={onCancelDelete}
                    disabled={disabled}
                />
            );
        } else {
            deleteButton = (
                <FloatingButton
                    id="deleteSongButton"
                    color="secondary"
                    ariaLabel="delete"
                    disabled={disabled}
                    label='Delete'
                    icon={<DeleteIcon />}
                    onClick={onDelete}
                    size={undefined}
                    title={undefined}
                    href={undefined}
                />
            );
        }
    }

    const songTitleHeader = songTitle ? `- ${songTitle}` : '';
    const columnDirection = isLgResolution ? 'row' : 'column-reverse';

    return (
        <form>
            <Header titleSuffix={songTitleHeader} />
            <Container className={styles.content_container}>
                <Grid container sx={{ flexDirection: columnDirection }}>
                    <Grid
                        size={{
                            xs: 12,
                            lg: 6
                        }}>
                        <TextField
                            id="songTitle"
                            label="Song Title"
                            value={songTitle || ''}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSongTitle(e.target.value)}
                            required
                            fullWidth
                            autoFocus
                            autoComplete="off"
                            className="default_bottom_margin"
                            error={hasErrors}
                            helperText={hasErrors ? "Add a Song Title dude!" : null}
                            slotProps={{
                                htmlInput: { maxLength: 255 }
                            }}
                        />
                    </Grid>
                    <Grid
                        className={styles.text_align_right}
                        size={{
                            xs: 12,
                            lg: 6
                        }}>
                        <RestrictionSelection
                            id="song_restriction"
                            selectedRestrictionId={songRestrictionId}
                            onChange={handleSetSongRestrictionId}
                            options={[Restriction.PUBLIC, Restriction.PRIVATE, Restriction.BAND]}
                        />
                    </Grid>
                </Grid>
                <Grid
                    container
                    size={{
                        xs: 12,
                        lg: 6
                    }}>
                    <Autocomplete
                        id="artistAutocomplete"
                        freeSolo
                        options={artists}
                        inputValue={songArtist || ''}
                        onInputChange={(e: React.SyntheticEvent, value: string) => setSongArtist(value)}
                        fullWidth
                        className="default_bottom_margin"
                        renderInput={(params) => (
                            <TextField
                                {...params}
                                id="artist"
                                label="Artist"
                                slotProps={{
                                    ...params.slotProps,
                                    htmlInput: { ...params.slotProps.htmlInput, maxLength: 255 },
                                }}
                            />
                        )}
                    />
                </Grid>
                <Grid
                    container
                    size={{
                        xs: 12,
                        lg: 6
                    }}>
                    <Autocomplete
                        id="categoryAutocomplete"
                        freeSolo
                        options={categories}
                        inputValue={songCategory || ''}
                        onInputChange={(e: React.SyntheticEvent, value: string) => setSongCategory(value)}
                        fullWidth
                        className="default_bottom_margin"
                        renderInput={(params) => (
                            <TextField
                                {...params}
                                id="category"
                                label="Category"
                                slotProps={{
                                    ...params.slotProps,
                                    htmlInput: { ...params.slotProps.htmlInput, maxLength: 255 },
                                }}
                            />
                        )}
                    />
                </Grid>
                <Grid
                    container
                    size={{
                        xs: 12,
                        lg: 6
                    }}>
                    <TextField
                        id="songObservation"
                        label="Observation"
                        value={songObservation || ''}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSongObservation(e.target.value)}
                        fullWidth
                        multiline
                        autoComplete="off"
                        className="default_bottom_margin"
                        slotProps={{
                            htmlInput: { maxLength: 2550 }
                        }}
                    />
                </Grid>
                <Grid size={12}>
                    {
                        songEntries.map(entry => (
                            <SongEntryForm
                                key={entry.uuid}
                                onValueChanged={onSongEntryValueChanged}
                                onRemoveSong={onRemoveSongEntry}
                                entry={entry}
                                disabledButtons={disabled}
                            />
                        ))
                    }
                </Grid>
                <Grid className={styles.text_align_right} size={12}>
                    <Button
                        id="addEntry"
                        onClick={addEntry}
                        variant="outlined"
                        startIcon={<AddIcon />}
                        disabled={disabled}
                    >
                        {'Add Section'}
                    </Button>
                </Grid>
                <div className={styles.fab_buttons}>
                    {deleteButton}
                    {!showDeleteConfirmation &&
                        <FloatingButton
                            id="saveSongButton"
                            ariaLabel="save"
                            disabled={disabled}
                            label={saving ? 'Saving' : 'Save'}
                            icon={<SaveIcon />}
                            onClick={onSave({ addsNew: false })}
                            size={undefined}
                            title={undefined}
                            href={undefined}
                        />
                    }
                    {saveAndAddNewButton}
                    {!showDeleteConfirmation &&
                        <FloatingButton
                            id="cancelSongButton"
                            color="secondary"
                            ariaLabel="cancel"
                            disabled={disabled}
                            label='Cancel'
                            icon={<HighlightOffIcon />}
                            onClick={onCancel}
                            size={undefined}
                            title={undefined}
                            href={undefined}
                        />
                    }
                </div>
            </Container>
        </form>
    );
}

export default SongForm;