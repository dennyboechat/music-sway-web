import React from 'react';
import Skeleton from '@mui/material/Skeleton';
import Container from '@mui/material/Container';
import Grid from '@mui/material/Grid';
import styles from '@/styles/general.module.css';

const LoadingPlaylist = () => {
    return (
        <Container className={styles.content_container}>
            <Grid container rowSpacing={1}>
                <Grid
                    size={{
                        xs: 12,
                        lg: 6
                    }}>
                    <Skeleton variant="rectangular" height={60} />
                </Grid>
                <Grid
                    size={{
                        xs: 12,
                        lg: 6
                    }}>
                    <div />
                </Grid>
                <Grid
                    size={{
                        xs: 12,
                        lg: 6
                    }}>
                    <Skeleton variant="rectangular" height={60} />
                </Grid>
                <Grid
                    size={{
                        xs: 12,
                        lg: 6
                    }}>
                    <div />
                </Grid>
                <Grid
                    size={{
                        xs: 12,
                        lg: 6
                    }}>
                    <div />
                </Grid>
            </Grid>
            <Grid container columnSpacing={1}>
                <Grid
                    container
                    rowSpacing={0.5}
                    size={{
                        xs: 12,
                        lg: 6
                    }}>
                    <Grid size={12}>
                        <Skeleton variant="rectangular" height={60} />
                    </Grid>
                    <Grid size={12}>
                        <Skeleton variant="rectangular" height={60} />
                    </Grid>
                    <Grid size={12}>
                        <Skeleton variant="rectangular" height={60} />
                    </Grid>
                    <Grid size={12}>
                        <Skeleton variant="rectangular" height={60} />
                    </Grid>
                    <Grid size={12}>
                        <Skeleton variant="rectangular" height={60} />
                    </Grid>
                    <Grid size={12}>
                        <Skeleton variant="rectangular" height={60} />
                    </Grid>
                </Grid>
                <Grid
                    container
                    rowSpacing={0.5}
                    size={{
                        xs: 12,
                        lg: 6
                    }}>
                    <Grid size={12}>
                        <div style={{ height: '60px' }} />
                    </Grid>
                    <Grid size={12}>
                        <Skeleton variant="rectangular" height={60} />
                    </Grid>
                    <Grid size={12}>
                        <Skeleton variant="rectangular" height={60} />
                    </Grid>
                    <Grid size={12}>
                        <Skeleton variant="rectangular" height={60} />
                    </Grid>
                    <Grid size={12}>
                        <Skeleton variant="rectangular" height={60} />
                    </Grid>
                    <Grid size={12}>
                        <Skeleton variant="rectangular" height={60} />
                    </Grid>
                </Grid>
            </Grid>
        </Container>
    );
}

export default LoadingPlaylist;