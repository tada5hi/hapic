/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

export const TIKTOK_API_URL = 'https://open.tiktokapis.com/';

export const TIKTOK_AUTHORIZATION_ENDPOINT = 'https://www.tiktok.com/v2/auth/authorize/';

export const TIKTOK_TOKEN_ENDPOINT = 'https://open.tiktokapis.com/v2/oauth/token/';

export const TIKTOK_REVOCATION_ENDPOINT = 'https://open.tiktokapis.com/v2/oauth/revoke/';

export enum TiktokScope {
    USER_INFO_BASIC = 'user.info.basic',
    VIDEO_PUBLISH = 'video.publish',
    VIDEO_UPLOAD = 'video.upload',
}

export enum TiktokHeaderName {
    CONTENT_LENGTH = 'content-length',
    CONTENT_RANGE = 'content-range',
}
