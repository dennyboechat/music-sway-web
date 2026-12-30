import React from 'react';
import Grid from '@mui/material/Grid';
import Autocomplete from '@mui/material/Autocomplete';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import { useMediaQuery, Theme } from '@mui/material';
import { RichTextEditor } from '@/components/rich-text-editor';
import ConfirmButtonGroup from '@/components/confirm-buttons/confirmButtonGroup';
import DeleteIcon from '@mui/icons-material/Delete';
import { useSongsState } from '@/lib/songs-store';
import { uniq, map, forEach, without, orderBy } from 'lodash';
import styles from '@/styles/general.module.css';
import { SongEntry, SongEntryTitle } from '@/components/types/SongProps';
import classnames from 'classnames';

const SongEntryForm = ({
    entry,
    onValueChanged,
    onRemoveSong,
    disabledButtons = false
}:
    {
        entry: SongEntry,
        onValueChanged: ({ field, value, entry }: { field: string, value: string, entry: SongEntry }) => {},
        onRemoveSong: ({ entry }: { entry: SongEntry }) => void,
        disabledButtons: boolean
    }) => {
    const { songs } = useSongsState();
    const [wrapperClassName, setWrapperClassName] = React.useState<undefined | string>(undefined);
    const [showDeleteConfirmation, setShowDeleteConfirmation] = React.useState(false);
    const isLgResolution = useMediaQuery((theme: Theme) => theme.breakpoints.up('lg'));

    let entryTitles: (null | undefined | SongEntryTitle)[] = [];
    if (songs && songs.length) {
        forEach(songs, s => {
            entryTitles = map(s.entries, e => { return e.title; });
        })
        entryTitles = uniq(without(entryTitles, null, undefined, ''));
        entryTitles = orderBy(entryTitles);
    }

    const onMouseOverDeleteButton = () => {
        setWrapperClassName('song_entry_form_wrapper_highlighted');
    };

    const onMouseOutDeleteButton = () => {
        setWrapperClassName(undefined);
    };

    const onDeleteEntry = () => {
        setShowDeleteConfirmation(true);
    };

    const onCancelDeleteEntry = () => {
        setShowDeleteConfirmation(false);
        setWrapperClassName('');
    };

    const onConfirmDeleteEntry = () => {
        onRemoveSong({ entry });
    }

    const className = classnames('default_bottom_margin', wrapperClassName);
    const columnDirection = isLgResolution ? 'row' : 'column-reverse';

    let deleteEntryButton;
    if (showDeleteConfirmation) {
        deleteEntryButton = (
            <ConfirmButtonGroup
                onConfirm={onConfirmDeleteEntry}
                onCancel={onCancelDeleteEntry}
                disabled={disabledButtons}
            />
        );
    } else {
        deleteEntryButton = (
            <Button
                id="deleteEntry"
                onClick={() => onDeleteEntry()}
                onMouseOver={() => onMouseOverDeleteButton()}
                onMouseOut={() => onMouseOutDeleteButton()}
                variant="outlined"
                startIcon={<DeleteIcon />}
                disabled={disabledButtons}
            >
                {'Delete Section'}
            </Button>
        );
    }

    return (
        <div key={entry.uuid} className={className}>
            <Grid container sx={{ flexDirection: columnDirection }}>
                <Grid
                    className="default_half_bottom_margin"
                    size={{
                        xs: 12,
                        lg: 6
                    }}>
                    <Autocomplete
                        id="entryTitleAutoComplete"
                        freeSolo
                        options={entryTitles}
                        inputValue={entry.title}
                        onInputChange={(e: React.SyntheticEvent, value: string) => onValueChanged({ field: 'title', value, entry })}
                        fullWidth
                        className="default_bottom_margin"
                        renderInput={(params) => (
                            <TextField
                                {...params}
                                id="entryTitle"
                                label="Section Header"
                                slotProps={{
                                    ...params.slotProps,
                                    htmlInput: { ...params.slotProps.htmlInput, maxLength: 255 },
                                }}
                            />
                        )}
                    />
                </Grid>
                <Grid
                    className={styles.text_align_right}
                    size={{
                        xs: 12,
                        lg: 6
                    }}>
                    {deleteEntryButton}
                </Grid>
            </Grid>
            <RichTextEditor
                value={entry.content}
                onChange={(value) => onValueChanged({ field: 'content', value, entry })}
                className="song_entry_rich_text_editor_wrapper"
            />
        </div>
    );
}

export default SongEntryForm;