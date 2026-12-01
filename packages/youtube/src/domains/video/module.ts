/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import { MethodName } from 'hapic';
import { BaseAPI } from '../base';
import type { ListResponse, RequestCallOptions } from '../types';
import type { Video, VideoListQuery } from './types';

export class VideoAPI extends BaseAPI {
    /**
     * List videos by id (GET videos).
     *
     * @throws Error
     * @param query
     * @param options
     */
    async getMany(
        query: VideoListQuery,
        options: RequestCallOptions = {},
    ): Promise<ListResponse<Video>> {
        const response = await this.call<ListResponse<Video>>({
            ...this.withCallOptions(options),
            method: MethodName.GET,
            url: 'videos',
            params: this.joinQuery(query),
        });

        return response.data as ListResponse<Video>;
    }
}
