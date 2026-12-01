/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type { RequestOptions } from 'hapic';
import { HeaderName, MethodName, isObject } from 'hapic';
import { parseStatusAnswer } from '../../utils';
import { BaseAPI } from '../base';
import { JSON_CONTENT_TYPE } from '../constants';
import type { RequestCallOptions } from '../types';
import type {
    DirectPostInput,
    InboxUploadInput,
    PublishInit,
    PublishStatusResult,
} from './types';

export class PublishAPI extends BaseAPI {
    /**
     * Start a direct post (POST /v2/post/publish/video/init/).
     *
     * @throws Error
     * @param input
     * @param options
     */
    async initDirectPost(
        input: DirectPostInput,
        options: RequestCallOptions = {},
    ): Promise<PublishInit> {
        return this.post<PublishInit>('v2/post/publish/video/init/', input, options);
    }

    /**
     * Start an upload to the creator's inbox (POST /v2/post/publish/inbox/video/init/).
     *
     * @throws Error
     * @param input
     * @param options
     */
    async initInboxUpload(
        input: InboxUploadInput,
        options: RequestCallOptions = {},
    ): Promise<PublishInit> {
        return this.post<PublishInit>('v2/post/publish/inbox/video/init/', input, options);
    }

    /**
     * Read the status of a post (POST /v2/post/publish/status/fetch/).
     *
     * @throws Error
     * @param publishId
     * @param options
     */
    async getStatus(
        publishId: string,
        options: RequestCallOptions = {},
    ): Promise<PublishStatusResult> {
        const { responseTransform: transforms = [] } = this.client.defaults;

        const request: RequestOptions<'text'> = {
            ...this.withCallOptions(options),
            method: MethodName.POST,
            url: 'v2/post/publish/status/fetch/',
            headers: { [HeaderName.CONTENT_TYPE]: JSON_CONTENT_TYPE },
            body: { publish_id: publishId },
            // The body is read as text and parsed with the post ids as strings
            // while it is decoded, so hooks and the client's own transformers
            // (run after it) see the decoded answer, as for every other method.
            responseType: 'text',
            responseTransform: [
                (data: unknown) => (typeof data === 'string' ? parseStatusAnswer(data) ?? data : data),
                ...(Array.isArray(transforms) ? transforms : [transforms]),
            ],
        };

        const response = await this.call<unknown, 'text'>(request);
        const data = response.data as unknown;

        if (!isObject(data) || !isObject(data.data)) {
            throw this.createError(request, response);
        }

        return data.data as PublishStatusResult;
    }

    // -----------------------------------------------------------------------------------

    protected async post<T>(
        url: string,
        body: Record<string, any>,
        options: RequestCallOptions,
    ): Promise<T> {
        const response = await this.call<{ data: T }>({
            ...this.withCallOptions(options),
            method: MethodName.POST,
            url,
            headers: { [HeaderName.CONTENT_TYPE]: JSON_CONTENT_TYPE },
            body,
        });

        return (response.data as { data: T }).data;
    }
}
