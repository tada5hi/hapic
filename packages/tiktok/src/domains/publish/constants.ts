/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

export enum PrivacyLevel {
    PUBLIC_TO_EVERYONE = 'PUBLIC_TO_EVERYONE',
    MUTUAL_FOLLOW_FRIENDS = 'MUTUAL_FOLLOW_FRIENDS',
    FOLLOWER_OF_CREATOR = 'FOLLOWER_OF_CREATOR',
    SELF_ONLY = 'SELF_ONLY',
}

export enum SourceType {
    FILE_UPLOAD = 'FILE_UPLOAD',
    PULL_FROM_URL = 'PULL_FROM_URL',
}

export enum PublishStatus {
    PROCESSING_UPLOAD = 'PROCESSING_UPLOAD',
    PROCESSING_DOWNLOAD = 'PROCESSING_DOWNLOAD',
    SEND_TO_USER_INBOX = 'SEND_TO_USER_INBOX',
    PUBLISH_COMPLETE = 'PUBLISH_COMPLETE',
    FAILED = 'FAILED',
}
