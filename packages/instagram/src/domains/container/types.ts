/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

export enum ContainerStatus {
    EXPIRED = 'EXPIRED',
    ERROR = 'ERROR',
    FINISHED = 'FINISHED',
    IN_PROGRESS = 'IN_PROGRESS',
    PUBLISHED = 'PUBLISHED',
}

export type ReelContainerInput = {
    video_url: string,
    caption?: string,
    share_to_feed?: boolean,
    cover_url?: string,
    thumb_offset?: number,
};

export type ContainerStatusAnswer = {
    id: string,
    status_code: `${ContainerStatus}`,
};
