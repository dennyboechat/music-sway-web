import Typography from '@mui/material/Typography';
import Header from '@/components/header';
import HeaderPanel from '@/components/header/header-panel';
import Button from '@mui/material/Button';
import Alert from '@mui/material/Alert';
import Image from 'next/image';
import { useRouter } from 'next/router';
import { signIn } from 'next-auth/react';
import { useAuthProvider } from '@/lib/auth-provider';
import styles from '@/styles/general.module.css';

const useSignInError = (): string | null => {
    const { query } = useRouter();
    const { status, userLoadFailed } = useAuthProvider();

    if (userLoadFailed) {
        return 'You are signed in, but we could not load your account. Please reload the page.';
    }
    if (query.error && status === 'unauthenticated') {
        // Only show codes that look like NextAuth ones, never arbitrary text from the URL.
        const code = /^[A-Za-z]{1,40}$/.test(String(query.error)) ? ` (${query.error})` : '';
        return `Sign in with Spotify failed. Please try again.${code}`;
    }
    return null;
};

const HomePage = () => {
    const signInError = useSignInError();

    return (
        <>
            <Header />
            <div className={styles.home_page_wrapper}>
                <HeaderPanel />
                {signInError && <Alert id="signInError" severity="error">{signInError}</Alert>}
                <div className={styles.home_page_hero}>
                    <h1>{'Easy Music Management'}</h1>
                    <h4>{'Perfect for all musicians, whether you are a beginner or a pro.'}</h4>
                    <ul>
                        <li>{'Create/copy lyrics and playlists with ease.'}</li>
                        <li>{'Hands-free to play instruments without interruption.'}</li>
                        <li>{'Keep songs/playlists private or shared.'}</li>
                        <li>{'Great in mobiles, tablets and laptops.'}</li>
                    </ul>
                    <Button
                        id={'startNowButton'}
                        onClick={() => { signIn('spotify', { callbackUrl: '/' }) }}
                        variant="outlined"
                        startIcon={
                            <Image
                                src="/spotify_logo.png"
                                height={20}
                                width={20}
                                alt=""
                            />
                        }
                    >
                        {'Start Now'}
                    </Button>
                </div>
                <div className={styles.home_page_footer}>
                    <Typography variant="caption" gutterBottom color="textSecondary" sx={{
                        display: "block"
                    }}>
                        Developed by Denny Boechat
                    </Typography>
                </div>
            </div>
        </>
    );
};

export default HomePage;