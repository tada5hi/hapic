/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import { MethodName } from 'hapic';
import { BaseAPI } from '../base';
import type { ListResponse, RequestCallOptions } from '../types';
import type { PlaylistItem, PlaylistItemListQuery } from './types';

export class PlaylistItemAPI extends BaseAPI {
    /**
     * List the items of a playlist (GET playlistItems).
     *
     * @throws Error
     * @param query
     * @param options
     */
    async getMany(
        query: PlaylistItemListQuery,
        options: RequestCallOptions = {},
    ): Promise<ListResponse<PlaylistItem>> {
        const response = await this.call<ListResponse<PlaylistItem>>({
            ...this.withCallOptions(options),
            method: MethodName.GET,
            url: 'playlistItems',
            params: this.joinQuery(query),
        });

        return response.data as ListResponse<PlaylistItem>;
    }
}
