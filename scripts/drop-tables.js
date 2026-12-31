require('dotenv').config({ path: '.env.local', quiet: true });
const { createPool } = require('@vercel/postgres');

const dropTables = async () => {
  // .env.local may point at the live database, so its name has to be typed to go ahead.
  if (!process.env.POSTGRES_URL) {
    throw new Error('POSTGRES_URL is not set.');
  }
  const { hostname, pathname } = new URL(process.env.POSTGRES_URL);
  const database = pathname.slice(1);
  if (!database || process.argv[2] !== database) {
    throw new Error(
      `This deletes ALL data in "${database}" on ${hostname}. ` +
      'To go ahead: npm run drop-tables -- <database name>'
    );
  }

  const pool = createPool();
  try {
    await pool.query(`
      DROP TABLE IF EXISTS
        playlist_entry,
        playlist,
        song_entry,
        song,
        song_restriction,
        user_band,
        band,
        band_user_status,
        "user"
    `);
    console.log('Drop tables ran successfully.');
  } finally {
    await pool.end();
  }
};

dropTables().catch((error) => {
  console.error('Could not run drop tables script.', error.message);
  process.exitCode = 1;
});
