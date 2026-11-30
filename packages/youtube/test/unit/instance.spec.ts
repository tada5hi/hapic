/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import { HeaderName, MemoryTransport } from 'hapic';
import {
    GOOGLE_AUTHORIZATION_ENDPOINT,
    GOOGLE_TOKEN_ENDPOINT,
    YOUTUBE_API_URL,
    YoutubeClient,
    YoutubeScope,
    createClient,
    isClient,
} from '../../src';

describe('src/instance', () => {
    it('should guard its own instances', () => {
        expect(isClient(createClient())).toBe(true);
        expect(isClient({})).toBe(false);
    });

    it('should default the base URL without mutating the provided config', () => {
        const input = {};

        expect(new YoutubeClient(input).getBaseURL()).toBe(YOUTUBE_API_URL);
        expect(input).toEqual({});
    });

    it('should configure the OAuth2 client with Google endpoints', () => {
        const client = new YoutubeClient({ oauth2: { clientId: 'id', redirectUri: 'https://app/cb' } });
        const url = new URL(client.oauth2.authorize.buildURL({
            state: 's',
            access_type: 'offline',
            prompt: 'consent',
            scope: [YoutubeScope.UPLOAD],
        }));

        expect(url.origin + url.pathname).toBe(GOOGLE_AUTHORIZATION_ENDPOINT);
        expect(url.searchParams.get('access_type')).toBe('offline');
        expect(url.searchParams.get('client_id')).toBe('id');
    });

    it('should exchange a code and refresh at the token endpoint of Google', async () => {
        const transport = new MemoryTransport({
            fetch: () => ({
                status: 200,
                headers: { [HeaderName.CONTENT_TYPE]: 'application/json' },
                body: {
                    access_token: 'a',
                    token_type: 'Bearer',
                    expires_in: 3600,
                },
            }),
        });
        const client = new YoutubeClient({
            request: { transport },
            oauth2: {
                clientId: 'id',
                clientSecret: 'secret',
                redirectUri: 'https://app/cb',
            },
        });

        await client.oauth2.token.createWithAuthorizationCode({ code: 'c' });
        await client.oauth2.token.createWithRefreshToken({ refresh_token: 'r' });

        const [exchange, refresh] = transport.requests;

        expect(exchange.url).toBe(GOOGLE_TOKEN_ENDPOINT);
        expect(String(exchange.body)).toContain('grant_type=authorization_code');
        expect(refresh.url).toBe(GOOGLE_TOKEN_ENDPOINT);
        expect(String(refresh.body)).toContain('grant_type=refresh_token');
    });
});
