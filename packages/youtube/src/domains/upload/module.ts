/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type { RequestOptions, Response } from 'hapic';
import { HeaderName as HapicHeaderName, MethodName } from 'hapic';
import { YOUTUBE_UPLOAD_URL, YoutubeHeaderName } from '../../constants';
import { YoutubeError, YoutubeErrorCode } from '../../error';
import { redactClientError } from '../../utils';
import { BaseAPI } from '../base';
import type { RequestCallOptions } from '../types';
import type { Video } from '../video';
import type {
    UploadBodyInput,
    UploadCallOptions,
    UploadSessionInput,
    UploadStatus,
} from './types';

export class UploadAPI extends BaseAPI {
    /**
     * Start a resumable upload session (POST videos?uploadType=resumable)
     * and return the session URL of the Location header.
     *
     * @throws Error
     * @param input
     * @param options
     */
    async createSession(
        input: UploadSessionInput,
        options: RequestCallOptions = {},
    ): Promise<string> {
        const response = await this.perform<unknown>({
            ...this.withCallOptions(options),
            method: MethodName.POST,
            url: `${this.getUploadURL().replace(/\/+$/, '')}/videos`,
            params: {
                uploadType: 'resumable',
                part: Array.isArray(input.part) ? input.part.join(',') : input.part,
                ...(typeof input.notifySubscribers !== 'undefined' ?
                    { notifySubscribers: input.notifySubscribers } :
                    {}),
            },
            headers: {
                [YoutubeHeaderName.UPLOAD_CONTENT_LENGTH]: String(input.contentLength),
                [YoutubeHeaderName.UPLOAD_CONTENT_TYPE]: input.contentType,
                [HapicHeaderName.CONTENT_TYPE]: 'application/json; charset=UTF-8',
            },
            body: input.resource,
        });

        const location = response.headers.get(YoutubeHeaderName.LOCATION);

        if (!location) {
            throw new YoutubeError({
                message: 'The upload session answer carries no Location.',
                code: YoutubeErrorCode.SESSION_URL_MISSING,
            });
        }

        this.assertSessionURL(location);

        return location;
    }

    /**
     * Send the bytes of the video to the session URL (PUT).
     *
     * @throws Error
     * @param sessionURL
     * @param body
     * @param input
     * @param options
     */
    async send(
        sessionURL: string,
        body: Uint8Array | ReadableStream<Uint8Array>,
        input: UploadBodyInput,
        options: UploadCallOptions = {},
    ): Promise<Video> {
        this.assertSessionURL(sessionURL);

        const response = await this.perform<Video>({
            ...this.withCallOptions(options),
            method: MethodName.PUT,
            url: sessionURL,
            transform: [],
            headers: {
                [YoutubeHeaderName.CONTENT_LENGTH]: String(input.contentLength),
                [HapicHeaderName.CONTENT_TYPE]: input.contentType,
            },
            body,
        }, [200, 201]);

        return response.data as Video;
    }

    /**
     * Ask how much of the video the session has received
     * (PUT with Content-Range: bytes STAR/length).
     *
     * @throws Error
     * @param sessionURL
     * @param contentLength
     * @param options
     */
    async getStatus(
        sessionURL: string,
        contentLength: number,
        options: RequestCallOptions = {},
    ): Promise<UploadStatus> {
        this.assertSessionURL(sessionURL);

        const request: RequestOptions<'json'> = {
            ...this.withCallOptions(options),
            method: MethodName.PUT,
            url: sessionURL,
            transform: [],
            errorTransform: redactClientError,
            headers: {
                [YoutubeHeaderName.CONTENT_LENGTH]: '0',
                [YoutubeHeaderName.CONTENT_RANGE]: `bytes */${contentLength}`,
            },
        };

        const response = await this.client.request<Video>(request);

        if (response.status === 200 || response.status === 201) {
            return { complete: true, video: response.data as Video };
        }

        if (response.status === 308) {
            const range = response.headers.get(YoutubeHeaderName.RANGE);
            const match = range ? /^bytes=0-(\d+)$/.exec(range.trim()) : null;

            return { complete: false, received: match ? Number(match[1]) + 1 : 0 };
        }

        throw this.createError(request, response);
    }

    // -----------------------------------------------------------------------------------

    protected getUploadURL(): string {
        return this.options.uploadURL || YOUTUBE_UPLOAD_URL;
    }

    /**
     * A session URL must stay on the upload origin, as the token is sent along.
     */
    protected assertSessionURL(url: string): void {
        let origin: string | undefined;

        try {
            origin = new URL(url).origin;
        } catch {
            // invalid
        }

        if (!origin || origin !== new URL(this.getUploadURL()).origin) {
            throw new YoutubeError({
                message: 'The upload session URL is invalid.',
                code: YoutubeErrorCode.SESSION_URL_INVALID,
            });
        }
    }

    /**
     * Send a request whose URL carries a credential and throw an HttpResponseError
     * for a status outside the accepted ones (default: 200 to 299). A thrown error
     * keeps no query and no header.
     */
    protected async perform<T>(
        options: RequestOptions<'json'>,
        accepted?: number[],
    ): Promise<Response<T>> {
        const request = { ...options, errorTransform: redactClientError };

        if (!accepted) {
            return this.call<T>(request);
        }

        const response = await this.client.request<T>(request);

        if (!accepted.includes(response.status)) {
            throw this.createError(request, response);
        }

        return response;
    }
}
