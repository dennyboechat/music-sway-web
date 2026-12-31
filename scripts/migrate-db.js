require('dotenv').config({ path: '.env.local', quiet: true });
const { createPool } = require('@vercel/postgres');
const { schema } = require('./schema');

const migrate = async () => {
  const pool = createPool();
  try {
    await pool.query(schema);
    console.log('Migration ran successfully.');
  } finally {
    await pool.end();
  }
};

migrate().catch((error) => {
  console.error('Could not run migration.', error);
  process.exitCode = 1;
});
