/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import { HeaderName, MethodName } from 'hapic';
import { BaseAPI } from '../base';
import { JSON_CONTENT_TYPE } from '../constants';
import type { RequestCallOptions } from '../types';
import type { CreatorInfo } from './types';

export class CreatorAPI extends BaseAPI {
    /**
     * Query the creator info (POST /v2/post/publish/creator_info/query/).
     *
     * @throws Error
     * @param options
     */
    async getInfo(options: RequestCallOptions = {}): Promise<CreatorInfo> {
        const response = await this.call<{ data: CreatorInfo }>({
            ...this.withCallOptions(options),
            method: MethodName.POST,
            url: 'v2/post/publish/creator_info/query/',
            headers: { [HeaderName.CONTENT_TYPE]: JSON_CONTENT_TYPE },
        });

        return (response.data as { data: CreatorInfo }).data;
    }
}
