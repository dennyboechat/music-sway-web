// Safe to run more than once: nothing that already exists is changed.
const schema = `
  CREATE TABLE IF NOT EXISTS "user" (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255),
    email VARCHAR(255) NOT NULL UNIQUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS song_restriction (
    id INT PRIMARY KEY,
    name VARCHAR(255) NOT NULL
  );

  INSERT INTO song_restriction (id, name)
  SELECT new.id, new.name
  FROM (VALUES (1, 'Private'), (2, 'Band'), (3, 'Public')) AS new (id, name)
  WHERE NOT EXISTS (SELECT 1 FROM song_restriction WHERE song_restriction.id = new.id);

  CREATE TABLE IF NOT EXISTS song (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    artist VARCHAR(255),
    category VARCHAR(255),
    observation VARCHAR(2550),
    owner_id INT NOT NULL REFERENCES "user" (id) ON DELETE CASCADE,
    restriction_id INT NOT NULL REFERENCES song_restriction (id),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS song_entry (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255),
    content TEXT,
    song_id INT NOT NULL REFERENCES song (id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS playlist (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    observation VARCHAR(2550),
    owner_id INT NOT NULL REFERENCES "user" (id) ON DELETE CASCADE,
    restriction_id INT NOT NULL REFERENCES song_restriction (id),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS playlist_entry (
    id SERIAL PRIMARY KEY,
    playlist_id INT NOT NULL REFERENCES playlist (id) ON DELETE CASCADE,
    song_id INT NOT NULL REFERENCES song (id) ON DELETE CASCADE,
    order_index INT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS band (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    owner_id INT NOT NULL REFERENCES "user" (id) ON DELETE CASCADE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS band_user_status (
    id INT PRIMARY KEY,
    name VARCHAR(255) NOT NULL
  );

  INSERT INTO band_user_status (id, name)
  SELECT new.id, new.name
  FROM (VALUES (1, 'Approved'), (2, 'Pending'), (3, 'Denied')) AS new (id, name)
  WHERE NOT EXISTS (SELECT 1 FROM band_user_status WHERE band_user_status.id = new.id);

  CREATE TABLE IF NOT EXISTS user_band (
    id SERIAL PRIMARY KEY,
    user_id INT REFERENCES "user" (id) ON DELETE CASCADE,
    band_id INT NOT NULL REFERENCES band (id) ON DELETE CASCADE,
    band_user_status_id INT NOT NULL REFERENCES band_user_status (id),
    user_invitation_email VARCHAR(255)
  );
`;

module.exports = { schema };
