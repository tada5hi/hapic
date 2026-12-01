/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type { RequestOptions, Response } from 'hapic';
import {
    HeaderName,
    MethodName,
    isHttpResponseError,
    isObject,
} from 'hapic';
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
        const request: RequestOptions<'text'> = {
            ...this.withCallOptions(options),
            method: MethodName.POST,
            url: 'v2/post/publish/status/fetch/',
            headers: { [HeaderName.CONTENT_TYPE]: JSON_CONTENT_TYPE },
            body: { publish_id: publishId },
            responseType: 'text',
        };

        let response: Response<any>;

        try {
            response = await this.call<string, 'text'>(request);
        } catch (error) {
            // a 4xx or 5xx keeps its body decoded, as every other method's
            if (isHttpResponseError(error) && error.response && typeof error.response.data === 'string') {
                error.response.data = parseStatusAnswer(error.response.data) ?? error.response.data;
            }

            throw error;
        }

        const data = parseStatusAnswer(response.data);

        response.data = data ?? response.data;

        if (
            !isObject(data) ||
            (isObject(data.error) && data.error.code !== 'ok') ||
            !isObject(data.data)
        ) {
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
