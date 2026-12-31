import { ApolloServer } from 'apollo-server-micro';
import { typeDefs } from '@/graphQl/type-definitions';
import { query } from '@/lib/db';
import { getServerSession } from 'next-auth/next';
import { getSession } from 'next-auth/react';
import { authOptions } from './auth/[...nextauth]';
import { getUserByEmail } from '@/lib/utils';

const resolvers = {
    Mutation: {
        editBand: async (root, { input: { id, name, members } }, context) => {

            const user = await getUserByEmail({ context, query });
            if (!user) {
                return null;
            }

            if (!id || !name || !name.trim().length) {
                console.error('`id` and `name` are required.');
                return null;
            }

            let band = {
                id: id,
                name: name,
                ownerId: user.id,
            }

            const results = await query(`
                UPDATE 
                    band 
                SET 
                    name = $1
                WHERE 
                    id = $2 AND
                    owner_id = $3
                RETURNING id
                `,
                [
                    band.name,
                    band.id,
                    user.id
                ]
            );

            // No row means it does not exist or belongs to someone else: do not touch anything related to it.
            if (!results.length) {
                throw new Error('User cannot update this band.');
            }

            // Members who stay keep their row, because it holds their link to the band and their answer.
            const emails = (members || []).map(member => member.invitationEmail);
            await query(`
                DELETE FROM 
                    user_band
                WHERE 
                    band_id = $1 AND
                    user_invitation_email <> ALL($2::varchar[])
                `,
                [band.id, emails]
            );

            const pendingStatusId = 2;
            for (const email of emails) {
                await query(`
                    INSERT INTO 
                        user_band (band_id, user_invitation_email, band_user_status_id)
                    SELECT
                        $1::int, $2::varchar, $3::int
                    WHERE NOT EXISTS (
                        SELECT 1 FROM user_band WHERE band_id = $1 AND user_invitation_email = $2
                    )
                    `,
                    [band.id, email, pendingStatusId]
                );
            }

            return band;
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
    
    const handler = server.createHandler({ path: '/api/edit-band' });
    return handler(req, res);
}