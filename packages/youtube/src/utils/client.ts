/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type { ClientOptionsInput, IClient } from 'hapic';
import {
    HookName,
    createBearerTokenHook,
    stripClientError,
} from 'hapic';
import type { Options } from '../config';
import {
    YOUTUBE_API_URL,
    YOUTUBE_UPLOAD_URL,
    YoutubeHeaderName,
} from '../constants';

/**
 * The request defaults of a client the package builds: no redirect is
 * followed, a thrown error keeps no headers or body, and the base URL is
 * the Data API's unless given.
 *
 * @param input
 */
export function buildRequestOptions(input: ClientOptionsInput = {}): ClientOptionsInput {
    const output: ClientOptionsInput = { ...input };

    // an explicit undefined keeps the default too
    output.redirect ??= 'manual';
    output.errorTransform ??= stripClientError;

    output.baseURL ||= YOUTUBE_API_URL;

    return output;
}

/**
 * Send the token (per call, else `options.token`) and the API key to the
 * client's base URL and the upload URL only. The options are read on every
 * request.
 *
 * @param client
 * @param options
 */
export function registerTokenHook(client: IClient, options: () => Options): void {
    client.on(HookName.REQUEST, createBearerTokenHook({
        options: {
            get token() {
                return options().token;
            },
        },
        origins: () => [
            client.getBaseURL(),
            options().uploadURL || YOUTUBE_UPLOAD_URL,
        ],
        headers: (): Record<string, string> => {
            const { apiKey } = options();

            return apiKey ? { [YoutubeHeaderName.API_KEY]: apiKey } : {};
        },
    }));
}
