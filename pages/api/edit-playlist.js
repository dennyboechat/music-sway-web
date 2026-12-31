import { ApolloServer } from 'apollo-server-micro';
import { typeDefs } from '@/graphQl/type-definitions';
import { query } from '@/lib/db';
import { getServerSession } from 'next-auth/next';
import { getSession } from 'next-auth/react';
import { authOptions } from './auth/[...nextauth]';
import { getUserByEmail } from '@/lib/utils';

const resolvers = {
    Mutation: {
        editPlaylist: async (root, { input: { id, name, observation, restrictionId, entries } }, context) => {

            const user = await getUserByEmail({ context, query });
            if (!user) {
                return null;
            }

            if (!id || !name || !name.trim().length) {
                console.error('`id` and `name` are required.');
                return null;
            }

            let playlist = {
                id: id,
                name: name,
                observation: observation,
                restrictionId: restrictionId,
            }

            let results = await query(`
                UPDATE 
                    playlist 
                SET 
                    name = $1, 
                    observation = $2,
                    restriction_id = $3
                WHERE 
                    id = $4 AND
                    owner_id = $5
                RETURNING id
                `,
                [
                    playlist.name,
                    playlist.observation,
                    playlist.restrictionId,
                    playlist.id,
                    user.id
                ]
            );

            // No row means it does not exist or belongs to someone else: do not touch anything related to it.
            if (!results.length) {
                throw new Error('User cannot update this playlist.');
            }

            results = await query(`
                DELETE FROM 
                    playlist_entry
                WHERE 
                    playlist_id = $1
                `,
                [playlist.id]
            );

            if (entries && entries.length) {
                for (let i = 0; i < entries.length; i++) {
                    const entry = entries[i];
                    // Only the user's own songs can be added, otherwise private songs of others would be readable.
                    await query(`
                        INSERT INTO 
                            playlist_entry (song_id, order_index, playlist_id)
                        SELECT
                            song.id, $2::int, $3::int
                        FROM
                            song
                        WHERE
                            song.id = $1 AND
                            song.owner_id = $4
                        `,
                        [entry.songId, entry.orderIndex, playlist.id, user.id]
                    );
                }
            }

            return playlist;
        }
    }
};

export const config = {
    api: {
        bodyParser: false,
    },
}

const server = new ApolloServer({
    typeDefs,
    resolvers,
    context: async ({ req, res }) => {
        let session = null;
        try {
            session = await getServerSession(req, res, authOptions);
        } catch (error) {
            session = await getSession({ req });
        }
        return { session };
    },
});

export default async function graphqlHandler(req, res) {
    if (!server.startedPromise) {
        server.startedPromise = server.start();
    }
    await server.startedPromise;
    
    const handler = server.createHandler({ path: '/api/edit-playlist' });
    return handler(req, res);
}