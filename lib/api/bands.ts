import type { Query } from '@/lib/db';
import BandUserStatus from '@/lib/band-user-status';

interface BandMemberInput {
    invitationEmail: string;
}

const isInBand = (userId: string) => `
    (
        band.owner_id = ${userId} OR
        EXISTS (
            SELECT 1
            FROM user_band
            WHERE
                user_band.band_id = band.id AND
                user_band.band_user_status_id = ${BandUserStatus.APPROVED.id} AND
                user_band.user_id = ${userId}
        )
    )
`;

/**
 * SQL condition: both users own, or are confirmed members of, the same band.
 * Takes SQL expressions (a column or a `$n` placeholder), never values.
 */
export const shareBandSql = (userId: string, otherUserId: string) => `
    EXISTS (
        SELECT 1
        FROM band
        WHERE ${isInBand(userId)} AND ${isInBand(otherUserId)}
    )
`;

// Emails are compared ignoring case, because Google and whoever sends the invitation may write them differently.
export const getInvitationEmails = (members?: BandMemberInput[] | null): string[] => {
    const emails = (members ?? []).map(member => member.invitationEmail.trim().toLowerCase());
    return [...new Set(emails)].filter(Boolean);
};

export const inviteMembers = async (query: Query, bandId: number, emails: string[]) => {
    for (const email of emails) {
        await query(`
            INSERT INTO
                user_band (band_id, user_invitation_email, band_user_status_id)
            SELECT
                $1::int, $2::varchar, $3::int
            WHERE NOT EXISTS (
                SELECT 1 FROM user_band WHERE band_id = $1 AND LOWER(user_invitation_email) = $2
            )
            `,
            [bandId, email, BandUserStatus.PENDING.id]
        );
    }
};

export const groupBands = (rows: any[]) => {
    const bands = new Map<number, any>();
    for (const row of rows) {
        let band = bands.get(row.id);
        if (!band) {
            band = {
                id: row.id,
                name: row.name,
                ownerId: row.owner_id,
                ownerName: row.owner_name,
                members: [],
            };
            bands.set(row.id, band);
        }
        if (row.member_id) {
            band.members.push({
                id: row.member_id,
                invitationEmail: row.member_invitation_email,
                status: row.member_status_id,
            });
        }
    }
    return [...bands.values()];
};
