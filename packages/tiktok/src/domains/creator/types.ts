/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type { PrivacyLevel } from '../publish';

export type CreatorInfo = {
    creator_avatar_url?: string,
    creator_username?: string,
    creator_nickname?: string,
    privacy_level_options?: `${PrivacyLevel}`[],
    comment_disabled?: boolean,
    duet_disabled?: boolean,
    stitch_disabled?: boolean,
    max_video_post_duration_sec?: number,
};
