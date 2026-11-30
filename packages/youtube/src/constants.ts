/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

export const YOUTUBE_API_URL = 'https://www.googleapis.com/youtube/v3/';

export const YOUTUBE_UPLOAD_URL = 'https://www.googleapis.com/upload/youtube/v3/';

export const GOOGLE_AUTHORIZATION_ENDPOINT = 'https://accounts.google.com/o/oauth2/v2/auth';

export const GOOGLE_TOKEN_ENDPOINT = 'https://oauth2.googleapis.com/token';

export const GOOGLE_REVOCATION_ENDPOINT = 'https://oauth2.googleapis.com/revoke';

export enum YoutubeScope {
    UPLOAD = 'https://www.googleapis.com/auth/youtube.upload',
    READONLY = 'https://www.googleapis.com/auth/youtube.readonly',
    YOUTUBE = 'https://www.googleapis.com/auth/youtube',
}

export enum YoutubeHeaderName {
    API_KEY = 'x-goog-api-key',
    CONTENT_LENGTH = 'content-length',
    CONTENT_RANGE = 'content-range',
    LOCATION = 'location',
    RANGE = 'range',
    UPLOAD_CONTENT_LENGTH = 'X-Upload-Content-Length',
    UPLOAD_CONTENT_TYPE = 'X-Upload-Content-Type',
}
