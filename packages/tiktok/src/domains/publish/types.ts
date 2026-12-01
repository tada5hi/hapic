/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type { PrivacyLevel, PublishStatus, SourceType } from './constants';

export type PostInfo = {
    privacy_level: `${PrivacyLevel}`,
    /**
     * Up to 2200 UTF-16 units.
     */
    title?: string,
    disable_duet?: boolean,
    disable_stitch?: boolean,
    disable_comment?: boolean,
    video_cover_timestamp_ms?: number,
    brand_content_toggle?: boolean,
    brand_organic_toggle?: boolean,
    is_aigc?: boolean,
};

export type SourceInfo = {
    source: `${SourceType.FILE_UPLOAD}`,
    video_size: number,
    chunk_size: number,
    total_chunk_count: number,
} | {
    source: `${SourceType.PULL_FROM_URL}`,
    video_url: string,
};

export type DirectPostInput = {
    post_info: PostInfo,
    source_info: SourceInfo,
};

export type InboxUploadInput = {
    source_info: SourceInfo,
};

export type PublishInit = {
    publish_id: string,
    /**
     * FILE_UPLOAD only, valid for one hour.
     */
    upload_url?: string,
};

export type PublishStatusResult = {
    status: `${PublishStatus}`,
    fail_reason?: string,
    /**
     * TikTok's spelling. TikTok sends the ids as JSON numbers, which may lie
     * above 2^53: they are read from the answer's text as strings, digit for digit.
     */
    publicaly_available_post_id?: string[],
    uploaded_bytes?: number,
    downloaded_bytes?: number,
};
