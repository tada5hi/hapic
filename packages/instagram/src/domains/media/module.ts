/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import { MethodName } from 'hapic';
import { BaseAPI } from '../base';
import type { RequestCallOptions } from '../types';
import type {
    Media,
    MediaListQuery,
    MediaListResponse,
    MediaQuery,
} from './types';

export class MediaAPI extends BaseAPI {
    /**
     * Publish a finished container (POST <user>/media_publish).
     *
     * @throws Error
     * @param userId
     * @param creationId
     * @param options
     */
    async publish(
        userId: string,
        creationId: string,
        options: RequestCallOptions = {},
    ): Promise<{ id: string }> {
        const response = await this.call<{ id: string }>({
            ...this.withCallOptions(options),
            method: MethodName.POST,
            url: this.path(userId, 'media_publish'),
            body: { creation_id: creationId },
        });

        return response.data as { id: string };
    }

    /**
     * Read one media object (GET <media>).
     *
     * @throws Error
     * @param mediaId
     * @param query
     * @param options
     */
    async getOne(
        mediaId: string,
        query: MediaQuery = {},
        options: RequestCallOptions = {},
    ): Promise<Media> {
        const { fields = ['id', 'permalink'] } = query;

        const response = await this.call<Media>({
            ...this.withCallOptions(options),
            method: MethodName.GET,
            url: this.path(mediaId),
            params: { fields: fields.join(',') },
        });

        return response.data as Media;
    }

    /**
     * List the media of a user (GET <user>/media).
     *
     * @throws Error
     * @param userId
     * @param query
     * @param options
     */
    async getMany(
        userId: string,
        query: MediaListQuery = {},
        options: RequestCallOptions = {},
    ): Promise<MediaListResponse> {
        const { fields = ['id', 'caption', 'timestamp', 'permalink', 'media_type'], ...rest } = query;
        const params: Record<string, string | number> = { fields: fields.join(',') };

        (['limit', 'after', 'before', 'since', 'until'] as const).forEach((key) => {
            if (typeof rest[key] !== 'undefined') {
                params[key] = rest[key] as string | number;
            }
        });

        const response = await this.call<MediaListResponse>({
            ...this.withCallOptions(options),
            method: MethodName.GET,
            url: this.path(userId, 'media'),
            params,
        });

        return response.data as MediaListResponse;
    }
}
