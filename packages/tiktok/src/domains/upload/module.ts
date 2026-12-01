/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type { RequestOptions } from 'hapic';
import { HeaderName, MethodName } from 'hapic';
import { TiktokHeaderName } from '../../constants';
import { redactClientError } from '../../utils';
import { BaseAPI } from '../base';
import type { ChunkInput, ChunkResult, UploadCallOptions } from './types';

export class UploadAPI extends BaseAPI {
    /**
     * Send one chunk to the upload URL (PUT). No token is sent, neither
     * `options.token` nor a per-call one (the upload host is no API origin),
     * and a thrown error keeps no query.
     *
     * @throws Error
     * @param uploadURL
     * @param chunk
     * @param input
     * @param options
     */
    async sendChunk(
        uploadURL: string,
        chunk: Uint8Array | ReadableStream<Uint8Array>,
        input: ChunkInput,
        options: UploadCallOptions = {},
    ): Promise<ChunkResult> {
        const request: RequestOptions<'json'> = {
            ...this.withCallOptions(options),
            method: MethodName.PUT,
            url: uploadURL,
            transform: [],
            errorTransform: redactClientError,
            headers: {
                [HeaderName.CONTENT_TYPE]: input.contentType,
                [TiktokHeaderName.CONTENT_LENGTH]: String(input.end - input.start + 1),
                [TiktokHeaderName.CONTENT_RANGE]: `bytes ${input.start}-${input.end}/${input.total}`,
            },
            body: chunk,
        };

        const response = await this.client.request(request);

        if (response.status === 201) {
            return { complete: true };
        }

        if (response.status === 206) {
            return { complete: false };
        }

        throw this.createError(request, response);
    }
}
