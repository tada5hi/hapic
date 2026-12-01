/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type {
    TokenAuthorizationCodeGrantParameters,
    TokenBaseOptions,
    TokenExtensionParameters,
} from '@hapic/oauth2';
import { TokenAPI } from '@hapic/oauth2';
import type {
    RequestOptions,
    Response,
    ResponseData,
    ResponseType,
} from 'hapic';
import { isObject } from 'hapic';
import type { InstagramTokenAnswer } from './types';
import { unwrapTokenAnswer } from './utils';

export class InstagramTokenAPI extends TokenAPI {
    /**
     * Exchange a code for a short-lived token; the answer is unwrapped
     * from its `data` array.
     *
     * @param parameters
     * @param options
     */
    override async createWithAuthorizationCode<
        EXTENSION extends TokenExtensionParameters = Record<never, never>,
    >(
        parameters: Omit<TokenAuthorizationCodeGrantParameters, 'grant_type'> & EXTENSION,
        options: TokenBaseOptions = {},
    ): Promise<InstagramTokenAnswer> {
        const token = await super.createWithAuthorizationCode<EXTENSION>(parameters, options);

        return token as InstagramTokenAnswer;
    }

    /**
     * Send a request through BaseAPI.call (any status outside 200 to 299
     * throws) and unwrap an answer `{ data: [ ... ] }` to its first entry.
     * A 2xx answer without a non-empty `access_token` (e.g. an empty `data`
     * array) throws an HttpResponseError too.
     *
     * @param options
     */
    protected override async call<
        T = any,
        RT extends `${ResponseType}` = `${ResponseType.JSON}`,
    >(options: RequestOptions<RT>): Promise<Response<ResponseData<RT, T>>> {
        const response = await super.call<T, RT>(options);

        const data = unwrapTokenAnswer(response.data);

        if (
            !isObject(data) ||
            typeof data.access_token !== 'string' ||
            data.access_token.length === 0
        ) {
            throw this.createError(options, response);
        }

        response.data = data as ResponseData<RT, T>;

        return response;
    }
}
