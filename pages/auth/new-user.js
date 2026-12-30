import React from 'react';
import Router from 'next/router';
import { useAuthProvider } from '@/lib/auth-provider';
import HeaderPanel from '@/components/header/header-panel';
import TextField from '@mui/material/TextField';
import Container from '@mui/material/Container';
import Grid from '@mui/material/Grid';
import Avatar from '@mui/material/Avatar';
import FloatingButton from '@/components/floating-button';
import SaveIcon from '@mui/icons-material/Save';
import styles from '@/styles/general.module.css';
import { createUser } from '@/graphQl/mutations';
import { createGraphQLClient } from '@/lib/graphql-client';
import { useMessageState } from '@/lib/message-store';
import { songsQuery, userInvitationBandsQuery, bandsQuery } from '@/graphQl/queries';
import { validateUser } from '@/lib/utils';
import { useSWRConfig } from 'swr';
import { useSession } from 'next-auth/react';

const NewUserForm = ({ user }) => {
    const { update: refreshSession } = useSession();
    const { setAlertMessage } = useMessageState();
    const [userName, setUserName] = React.useState(user.name || '');
    const [hasErrors, setHasErrors] = React.useState(false);
    const [saving, setSaving] = React.useState(false);
    const { mutate } = useSWRConfig();

    const onSave = () => async () => {
        const invalidMessages = validateUser({ userName });
        if (invalidMessages.length) {
            setHasErrors(true);
            setAlertMessage({ message: `Yoo fill mandatory fields: ${invalidMessages.join(', ')}`, severity: 'error' });
            return;
        }

        setSaving(true);

        let variables = {
            input: {
                name: userName,
            }
        }

        try {
            const graphQLClient = createGraphQLClient('/api/create-user');
            const { addUser } = await graphQLClient.request(createUser, variables);
            if (!addUser) {
                throw new Error('User was not created.');
            }
        } catch (error) {
            console.error(error);
            setAlertMessage({ message: `Damn it! Some error occurred.`, severity: 'error' });
            setSaving(false);
            return;
        }
        // Makes AuthProvider load the user that was just created.
        await refreshSession();
        mutate(songsQuery);
        mutate(bandsQuery);
        mutate(userInvitationBandsQuery);
        setAlertMessage({ message: `${userName} was saved.`, severity: 'success' });
        setSaving(false);
        Router.push('/');
    };

    const disabled = saving;

    return (
        <>
            <HeaderPanel showSignInButton={false} />
            <Container className={styles.content_container}>
                <Grid
                    container
                    size={{
                        xs: 12,
                        lg: 6
                    }}>
                    {user.photo &&
                        <Avatar
                            id="user_avatar"
                            src={user.photo}
                            sx={{ width: 56, height: 56 }}
                            className="default_bottom_margin"
                        />
                    }
                    <TextField
                        id="userName"
                        label="Your Name"
                        value={userName}
                        onChange={e => setUserName(e.target.value)}
                        required
                        fullWidth
                        autoFocus
                        autoComplete="off"
                        className="default_bottom_margin"
                        error={hasErrors}
                        helperText={hasErrors ? "I know, I know, but we need to know your name." : null}
                        slotProps={{
                            htmlInput: { maxLength: 255 }
                        }}
                    />
                    <TextField
                        id="email"
                        label="Email"
                        value={user.email || ''}
                        fullWidth
                        className="default_bottom_margin"
                        disabled
                    />
                </Grid>
                <div className={styles.fab_buttons}>
                    <FloatingButton
                        id="saveNewUserButton"
                        aria-label="save"
                        disabled={disabled}
                        label={saving ? 'Saving' : 'Save'}
                        icon={<SaveIcon />}
                        onClick={onSave()}
                    />
                </div>
            </Container>
        </>
    );
}

const NewUserPage = () => {
    const { newUser } = useAuthProvider();

    if (!newUser) {
        return null;
    }

    return <NewUserForm user={newUser.user} />;
}

export default NewUserPage;