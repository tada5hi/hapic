/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type { RequestBaseOptions } from 'hapic';
import type { RequestCallOptions } from '../types';
import type { Video } from '../video';

export type UploadCallOptions = RequestCallOptions & Pick<RequestBaseOptions, 'onUploadProgress'>;

export type VideoInsertResource = {
    snippet?: {
        title: string,
        description?: string,
        tags?: string[],
        categoryId?: string,
    },
    status?: {
        privacyStatus?: 'public' | 'private' | 'unlisted',
        selfDeclaredMadeForKids?: boolean,
        containsSyntheticMedia?: boolean,
        publishAt?: string,
    },
    paidProductPlacementDetails?: {
        hasPaidProductPlacement: boolean,
    },
};

export type UploadSessionInput = {
    part: string | string[],
    resource: VideoInsertResource,
    contentLength: number,
    contentType: string,
    notifySubscribers?: boolean,
};

export type UploadBodyInput = {
    contentLength: number,
    contentType: string,
};

export type UploadStatus = {
    complete: true,
    video: Video,
} | {
    complete: false,
    received: number,
};
