import React from 'react';
import Container from '@mui/material/Container';
import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import Header from '@/components/header';
import HeaderPanel from '@/components/header/header-panel';
import styles from '@/styles/general.module.css';

// TODO: set the public contact address before publishing this page.
const CONTACT_EMAIL = '[CONTACT EMAIL]';
const LAST_UPDATED = 'December 31, 2026';

const Section = ({ title, children }: { title: string, children: React.ReactNode }) => (
    <section>
        <Typography component="h2" variant="h6" color="primary" sx={{ mt: 3 }}>
            {title}
        </Typography>
        {children}
    </section>
);

const ExternalLink = ({ href, children }: { href: string, children: React.ReactNode }) => (
    <Link href={href} target="_blank" rel="noopener noreferrer">{children}</Link>
);

const PrivacyPage = () => (
    <>
        <Header titleSuffix="- Privacy Policy" />
        <HeaderPanel />
        <Container maxWidth="md" className={styles.content_container}>
            <Typography component="h1" variant="h4">{'Privacy Policy'}</Typography>
            <Typography variant="caption" color="textSecondary">{`Last updated: ${LAST_UPDATED}`}</Typography>

            <p>
                Music Sway is a web app for managing songs, lyrics and playlists, run by Denny Boechat.
                This page explains what information it keeps, why, and what you can ask us to do with it.
            </p>

            <Section title="What we collect">
                <ul>
                    <li>
                        <strong>From Google, when you sign in:</strong> your name, email address and profile
                        photo. We never see your Google password, and we do not ask for access to your Gmail,
                        Drive, contacts or calendar.
                    </li>
                    <li>
                        <strong>Your account:</strong> we store your email address and the name you choose when
                        you sign up. Your photo is not saved in our database. It is only kept in your sign-in
                        cookie, so we can show it to you.
                    </li>
                    <li>
                        <strong>What you add:</strong> songs, lyrics, notes, playlists and bands.
                    </li>
                    <li>
                        <strong>Band invitations:</strong> the email address of each person you invite, and
                        whether they accepted. Please only invite people who are happy for you to share their
                        address with us.
                    </li>
                    <li>
                        <strong>Technical logs:</strong> our hosting provider records details such as IP address,
                        browser and time of each request.
                    </li>
                </ul>
            </Section>

            <Section title="How we use it">
                <p>
                    We use this information only to sign you in, show and save your music, share it with your
                    bands, and keep the app working and secure. We do not sell it, show ads, or use it to train
                    AI models.
                </p>
                <p>
                    Music Sway&apos;s use of information received from Google APIs follows the{' '}
                    <ExternalLink href="https://developers.google.com/terms/api-services-user-data-policy">
                        Google API Services User Data Policy
                    </ExternalLink>
                    , including the Limited Use requirements.
                </p>
            </Section>

            <Section title="Who can see your content">
                <ul>
                    <li><strong>Private songs</strong> are listed only for you.</li>
                    <li>
                        <strong>Band and Public songs</strong> can be seen and copied by people in your bands,
                        together with your name. Public songs may be shown to other Music Sway users too.
                    </li>
                    <li>
                        <strong>Playlists shared with a band</strong> show that band every song in them, including
                        songs you marked as private.
                    </li>
                    <li>
                        <strong>Invitations:</strong> a band&apos;s owner can see the email addresses they invited and
                        each person&apos;s answer. People you invite can see your name and the band&apos;s name.
                    </li>
                </ul>
                <p>If someone copies one of your songs, their copy stays in their account even if you delete yours.</p>
            </Section>

            <Section title="Services we rely on">
                <ul>
                    <li><ExternalLink href="https://policies.google.com/privacy">Google</ExternalLink>: sign-in and profile photos.</li>
                    <li><ExternalLink href="https://vercel.com/legal/privacy-policy">Vercel</ExternalLink>: hosts the app and its logs.</li>
                    <li><ExternalLink href="https://neon.com/privacy-policy">Neon</ExternalLink>: hosts our database, in the United States.</li>
                    <li>
                        <ExternalLink href="https://www.tiny.cloud/legal/privacy/">Tiny</ExternalLink>: provides the lyrics
                        editor. Your browser loads it from Tiny&apos;s servers, so they receive your IP address.
                    </li>
                </ul>
                <p>
                    Your information may therefore be processed outside your country. We may also share it if the
                    law requires us to.
                </p>
            </Section>

            <Section title="Cookies">
                <p>
                    We only use the cookies needed to sign you in and keep you signed in, for up to 30 days after
                    your last visit. We do not use advertising or analytics cookies.
                </p>
            </Section>

            <Section title="Keeping and deleting your information">
                <p>
                    We keep your information while you have an account. You can delete songs, playlists and bands in
                    the app at any time, and we remove them from our database straight away. Our database provider
                    may keep backups for a short time after that.
                </p>
                <p>
                    To delete your account and everything stored with it, or to get a copy of your information or
                    correct it, email us at the address below. We will reply within 30 days. You can also remove
                    Music Sway&apos;s access in your{' '}
                    <ExternalLink href="https://myaccount.google.com/connections">Google Account settings</ExternalLink>.
                </p>
            </Section>

            <Section title="Children">
                <p>Music Sway is not meant for children under 13, and we do not knowingly collect their information.</p>
            </Section>

            <Section title="Changes and contact">
                <p>If this policy changes, we will update this page and the date at the top.</p>
                <p>{`Questions or requests: ${CONTACT_EMAIL}`}</p>
            </Section>
        </Container>
    </>
);

export default PrivacyPage;
