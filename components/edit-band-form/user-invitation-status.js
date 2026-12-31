import ThumbUpOffAltIcon from '@mui/icons-material/ThumbUpOffAlt';
import ThumbDownOffAltIcon from '@mui/icons-material/ThumbDownOffAlt';
import TimerIcon from '@mui/icons-material/Timer';
import Tooltip from '@mui/material/Tooltip';
import BandUserStatus, { getBandUserStatusById } from '@/lib/band-user-status';

const UserInvitationStatus = ({ member }) => {
    const memberStatus = getBandUserStatusById(member.status);

    if (!memberStatus) {
        return null;
    }
    
    let icon;
    switch (memberStatus.name) {
        case BandUserStatus.APPROVED.name:
            icon = <ThumbUpOffAltIcon />;
            break;
        case BandUserStatus.DENIED.name:
            icon = <ThumbDownOffAltIcon />;
            break;
        case BandUserStatus.PENDING.name:
            icon = <TimerIcon />;
            break;
    }
    return (
        <Tooltip title={memberStatus.label}>
            {icon}
        </Tooltip>
    );
};

export default UserInvitationStatus;