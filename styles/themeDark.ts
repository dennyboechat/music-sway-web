import { createTheme } from '@mui/material/styles';

const themeDark = createTheme({
    palette: {
        mode: 'dark',
        background: {
            default: "#000",
        },
        primary: {
            main: '#00BFFF',
        },
        secondary: {
            main: '#FFF',
        },
    },
    breakpoints: {
        values: {
            xs: 0,
            sm: 600,
            md: 900,
            lg: 1200,
            xl: 1536,
        },
    },
    components: {
        MuiContainer: {
            styleOverrides: {
                // Grid items size themselves from variables set by a parent Grid container.
                // These defaults keep sizes working for Grids placed directly in a Container.
                root: {
                    '--Grid-parent-columns': 12,
                    '--Grid-parent-columnSpacing': '0px',
                },
            },
        },
    },
});

export default themeDark;