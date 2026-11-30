/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

export const INSTAGRAM_GRAPH_URL = 'https://graph.instagram.com/';

export const INSTAGRAM_GRAPH_VERSION = 'v27.0';

export const INSTAGRAM_AUTHORIZATION_ENDPOINT = 'https://www.instagram.com/oauth/authorize';

export const INSTAGRAM_TOKEN_ENDPOINT = 'https://api.instagram.com/oauth/access_token';

export enum InstagramScope {
    BUSINESS_BASIC = 'instagram_business_basic',
    BUSINESS_CONTENT_PUBLISH = 'instagram_business_content_publish',
    BUSINESS_MANAGE_COMMENTS = 'instagram_business_manage_comments',
    BUSINESS_MANAGE_MESSAGES = 'instagram_business_manage_messages',
}
