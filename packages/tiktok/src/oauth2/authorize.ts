/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type { AuthorizeParameters } from '@hapic/oauth2';
import { AuthorizeAPI, buildAuthorizeURL } from '@hapic/oauth2';
import { TIKTOK_AUTHORIZATION_ENDPOINT } from '../constants';
import { joinScope, resolveClientKey } from './utils';

export class TiktokAuthorizeAPI extends AuthorizeAPI {
    /**
     * Build the consent URL: the client id as `client_key` (never `client_id`),
     * comma-joined scopes, `response_type=code`, and `code_challenge_method=S256`
     * with a code challenge. Further parameters (e.g. `disable_auto_auth`) are
     * appended as they are.
     *
     * @throws TiktokError
     * @param parameters
     */
    override buildURL(parameters: Partial<AuthorizeParameters> = {}): string {
        const {
            client_id: clientId,
            client_key: clientKey,
            scope,
            ...rest
        } = parameters;

        return buildAuthorizeURL(this.options.authorizationEndpoint || TIKTOK_AUTHORIZATION_ENDPOINT, {
            ...rest,
            client_key: resolveClientKey(clientKey, clientId, this.options.clientId),
            redirect_uri: rest.redirect_uri || this.options.redirectUri,
            scope: joinScope(scope) ?? joinScope(this.options.scope),
            response_type: 'code',
            code_challenge_method: rest.code_challenge ?
                rest.code_challenge_method || 'S256' :
                undefined,
        });
    }
}
