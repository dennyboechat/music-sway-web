import { ApolloServer } from 'apollo-server-micro';
import { typeDefs } from '@/graphQl/type-definitions';
import { query } from '@/lib/db';
import { getServerSession } from 'next-auth/next';
import { getSession } from 'next-auth/react';
import { authOptions } from './auth/[...nextauth]';
import { getUserByEmail } from '@/lib/utils';
import { NextApiRequest, NextApiResponse } from 'next';

const resolvers = {
    Mutation: {
        addSongs: async (root: any, { ids }: { ids: number[] }, context: any) => {
            const user = await getUserByEmail({ context, query });
            if (!user) {
                return null;
            }

            if (!ids || !Array.isArray(ids)) {
                console.error('`ids` is required and must be an array.');
                return null;
            }

            // Same rule as get-bands-songs: own songs, or band/public songs of someone in the user's bands.
            const allowedSongs = await query(
                `
                SELECT
                    song.id
                FROM
                    song
                WHERE
                    song.id = ANY($1::int[]) AND
                    (
                        song.owner_id = $2 OR
                        (
                            song.restriction_id IN (2, 3) AND
                            EXISTS (
                                SELECT 1
                                FROM band
                                WHERE
                                    (
                                        band.owner_id = song.owner_id OR
                                        EXISTS (
                                            SELECT 1
                                            FROM user_band
                                            WHERE
                                                user_band.band_id = band.id AND
                                                user_band.band_user_status_id = 1 AND
                                                user_band.user_id = song.owner_id
                                        )
                                    ) AND
                                    (
                                        band.owner_id = $2 OR
                                        EXISTS (
                                            SELECT 1
                                            FROM user_band
                                            WHERE
                                                user_band.band_id = band.id AND
                                                user_band.band_user_status_id = 1 AND
                                                user_band.user_id = $2
                                        )
                                    )
                            )
                        )
                    )
                `,
                [ids, user.id]
            );
            if (allowedSongs.length !== new Set(ids).size) {
                throw new Error('User cannot copy these songs.');
            }

            for (const songId of ids) {
                // Insert the song and get the new ID
                const songResult = await query(
                    `
                    INSERT INTO
                        song (title, artist, category, observation, restriction_id, owner_id)
                    SELECT
                        title,
                        artist,
                        category,
                        observation,
                        restriction_id,
                        $1
                    FROM
                        song
                    WHERE
                        id = $2
                    RETURNING id
                    `,
                    [user.id, songId]
                );

                if (songResult && songResult.length > 0) {
                    const newSongId = songResult[0].id;
                    
                    // Copy all song entries for this song
                    await query(
                        `
                        INSERT INTO
                            song_entry (title, content, song_id)
                        SELECT
                            title,
                            content,
                            $1
                        FROM
                            song_entry
                        WHERE
                            song_id = $2
                        `,
                        [newSongId, songId]
                    );
                }
            }

            return { msg: `Songs ${ids} copied.` };
        }
    }
};

const apolloServerConfig = {
    typeDefs,
    resolvers,
    context: async ({ req, res }: { req: NextApiRequest, res: NextApiResponse }): Promise<any> => {
        let session = null;
        try {
            session = await getServerSession(req, res, authOptions);
        } catch (error) {
            session = await getSession({ req });
        }
        return { session };
    },
};

const server = new ApolloServer(apolloServerConfig);

export const config = {
    api: {
        bodyParser: false,
    },
};

export default async function graphqlHandler(req: any, res: any) {
    if (!(server as any).startedPromise) {
        (server as any).startedPromise = server.start();
    }
    await (server as any).startedPromise;
    
    const handler = server.createHandler({ path: '/api/copy-songs' });
    return handler(req, res);
}
