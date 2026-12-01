/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import { OAuth2Client } from '@hapic/oauth2';
import type { TransportRequest } from 'hapic';
import { HeaderName, MemoryTransport, isHttpResponseError } from 'hapic';
import type { Options } from '../../src';
import {
    GOOGLE_AUTHORIZATION_ENDPOINT,
    GOOGLE_REVOCATION_ENDPOINT,
    GOOGLE_TOKEN_ENDPOINT,
    YoutubeClient,
    YoutubeScope,
} from '../../src';

const SESSION = 'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&upload_id=u1';

function createTransport(status = 200, extra: Record<string, string> = {}) {
    return new MemoryTransport({
        fetch: () => ({
            status,
            headers: { [HeaderName.CONTENT_TYPE]: 'application/json', ...extra },
            body: status >= 200 && status < 300 ? {
                items: [], 
                access_token: 'a', 
                expires_in: 1, 
            } : { error: { code: status } },
        }),
    });
}

function authorizationOf(request: TransportRequest) {
    return (request.headers as Headers).get('Authorization');
}

function sleep(ms: number) {
    return new Promise<void>((resolve) => {
        setTimeout(resolve, ms);
    });
}

describe('src/module', () => {
    describe('token', () => {
        it('should send options.token to the API origins only', async () => {
            const transport = createTransport(200, { Location: SESSION });
            const client = new YoutubeClient({ request: { transport }, options: { token: 't' } });

            await client.channel.getMany({ part: 'id', mine: true });
            await client.upload.createSession({
                part: 'snippet',
                resource: {},
                contentLength: 1,
                contentType: 'video/mp4',
            });
            await client.get('https://elsewhere.test/x');

            expect(transport.requests.map(authorizationOf)).toEqual(['Bearer t', 'Bearer t', null]);
        });

        it('should call a token function per request', async () => {
            const transport = createTransport();
            const tokens = ['a', 'b'];
            const client = new YoutubeClient({
                request: { transport },
                options: { token: async () => tokens.shift() as string },
            });

            await client.channel.getMany({ part: 'id', mine: true });
            await client.channel.getMany({ part: 'id', mine: true });

            expect(transport.requests.map(authorizationOf)).toEqual(['Bearer a', 'Bearer b']);
        });

        it('should set and unset the token', async () => {
            const transport = createTransport();
            const client = new YoutubeClient({ request: { transport } });

            client.setToken('set');
            expect(client.options.token).toBe('set');
            await client.video.getMany({ part: 'id', id: 'v1' });

            client.setToken(() => 'fn');
            await client.video.getMany({ part: 'id', id: 'v1' });

            client.unsetToken();
            expect(client.options.token).toBeUndefined();
            await client.video.getMany({ part: 'id', id: 'v1' });

            expect(transport.requests.map(authorizationOf)).toEqual(['Bearer set', 'Bearer fn', null]);
        });

        it('should prefer a per-call token on every domain method and keep options.token', async () => {
            const transport = new MemoryTransport({
                fetch: (request) => ({
                    status: request.method === 'PUT' ? 308 : 200,
                    headers: { [HeaderName.CONTENT_TYPE]: 'application/json', Location: SESSION },
                    body: { items: [] } as any,
                }),
            });
            const client = new YoutubeClient({ request: { transport }, options: { token: 'default' } });

            await client.channel.getMany({ part: 'id', mine: true }, { token: 'c' });
            await client.playlistItem.getMany({ part: 'id', playlistId: 'p' }, { token: () => 'p' });
            await client.video.getMany({ part: 'id', id: 'v1' }, { token: async () => 'v' });
            await client.upload.createSession({
                part: 'snippet',
                resource: {},
                contentLength: 1,
                contentType: 'video/mp4',
            }, { token: 's' });
            await client.upload.getStatus(SESSION, 1, { token: 'g' });
            await client.upload.send(SESSION, new Uint8Array([1]), {
                contentLength: 1,
                contentType: 'video/mp4',
            }, { token: 'u' }).catch(() => undefined);
            await client.channel.getMany({ part: 'id', mine: true });

            expect(transport.requests.map(authorizationOf)).toEqual([
                'Bearer c',
                'Bearer p',
                'Bearer v',
                'Bearer s',
                'Bearer g',
                'Bearer u',
                'Bearer default',
            ]);
            expect(client.options.token).toBe('default');
            expect(transport.requests.every((request) => !('token' in request) && !('bearerToken' in request))).toBe(true);
        });

        it('should keep concurrent per-call tokens of one client apart', async () => {
            const transport = createTransport();
            const client = new YoutubeClient({ request: { transport }, options: { token: 'default' } });

            await Promise.all([
                client.video.getMany({ part: 'id', id: 'slow' }, {
                    token: async () => {
                        await sleep(20);

                        return 'user-a';
                    },
                }),
                client.video.getMany({ part: 'id', id: 'fast' }, { token: 'user-b' }),
                client.video.getMany({ part: 'id', id: 'none' }),
            ]);

            const byId = Object.fromEntries(transport.requests.map((request) => [
                new URL(request.url).searchParams.get('id'),
                authorizationOf(request),
            ]));

            expect(byId).toEqual({
                slow: 'Bearer user-a',
                fast: 'Bearer user-b',
                none: 'Bearer default',
            });
            expect(client.options.token).toBe('default');
        });

        it('should send the API key header next to an own Authorization header', async () => {
            const transport = createTransport();
            const client = new YoutubeClient({ request: { transport }, options: { token: 't', apiKey: 'k' } });

            await client.get('channels', { headers: { Authorization: 'Bearer own' } });
            await client.get('https://elsewhere.test/x');

            const [own, foreign] = transport.requests;

            expect(authorizationOf(own)).toBe('Bearer own');
            expect((own.headers as Headers).get('x-goog-api-key')).toBe('k');
            expect(authorizationOf(foreign)).toBeNull();
            expect((foreign.headers as Headers).get('x-goog-api-key')).toBeNull();
        });

        it('should strip the Authorization header from a thrown error', async () => {
            const transport = createTransport(403);
            const client = new YoutubeClient({ request: { transport }, options: { token: 't' } });

            const error = await client.channel.getMany({ part: 'id', mine: true }, { token: 'per-call' }).catch((e) => e);

            expect(isHttpResponseError(error)).toBe(true);
            expect(error.response.status).toBe(403);
            expect(JSON.stringify(error)).not.toContain('per-call');
        });
    });

    describe('options', () => {
        it('should share the passed options object with the client and all domains', () => {
            const options: Options = {};
            const client = new YoutubeClient({ options });

            expect(client.options).toBe(options);

            client.channel.setOption('apiKey', 'k');
            expect(options.apiKey).toBe('k');

            client.setToken('t');
            expect(options.token).toBe('t');
        });

        it('should create an options object when none is passed', () => {
            const client = new YoutubeClient();

            client.playlistItem.setOption('apiKey', 'k');
            expect(client.options.apiKey).toBe('k');
        });
    });

    describe('oauth2', () => {
        it('should build the consent URL at Google with access_type and prompt', () => {
            const client = new YoutubeClient({ options: { oauth2: { clientId: 'id', redirectUri: 'https://app/cb' } } });
            const url = new URL(client.oauth2.authorize.buildURL({
                state: 's',
                access_type: 'offline',
                prompt: 'consent',
                scope: [YoutubeScope.UPLOAD, YoutubeScope.READONLY],
            }));

            expect(url.origin + url.pathname).toBe(GOOGLE_AUTHORIZATION_ENDPOINT);
            expect(url.searchParams.get('access_type')).toBe('offline');
            expect(url.searchParams.get('prompt')).toBe('consent');
            expect(url.searchParams.get('client_id')).toBe('id');
            expect(url.searchParams.get('redirect_uri')).toBe('https://app/cb');
            expect(url.searchParams.get('scope')).toBe(`${YoutubeScope.UPLOAD} ${YoutubeScope.READONLY}`);
        });

        it('should exchange, refresh and revoke at the endpoints of Google', async () => {
            const transport = createTransport();
            const client = new YoutubeClient({
                request: { transport },
                options: {
                    token: 'api-token',
                    oauth2: {
                        clientId: 'id',
                        clientSecret: 'secret',
                        redirectUri: 'https://app/cb',
                    },
                },
            });

            const token = await client.oauth2.token.createWithAuthorizationCode({ code: 'c' });

            await client.oauth2.token.createWithRefreshToken({ refresh_token: 'r' });
            await client.oauth2.token.revoke({ token: 'r' });

            const [exchange, refresh, revoke] = transport.requests;

            expect(token.access_token).toBe('a');
            expect(exchange.url).toBe(GOOGLE_TOKEN_ENDPOINT);
            expect(String(exchange.body)).toContain('grant_type=authorization_code');
            expect(refresh.url).toBe(GOOGLE_TOKEN_ENDPOINT);
            expect(String(refresh.body)).toContain('grant_type=refresh_token');
            expect(revoke.url).toBe(GOOGLE_REVOCATION_ENDPOINT);
            expect(transport.requests.map(authorizationOf)).toEqual([null, null, null]);
        });

        it('should keep the request defaults on the inner client', () => {
            const client = new YoutubeClient({ request: { headers: { 'x-a': '1' } } });

            expect(client.oauth2.defaults.redirect).toBe('manual');
            expect(client.oauth2.getHeader('x-a')).toBeNull();
            expect(client.oauth2.getBaseURL()).toBeUndefined();
        });

        it('should keep no redirect for an explicit undefined redirect', () => {
            const client = new YoutubeClient({ request: { redirect: undefined, errorTransform: undefined } });

            expect(client.defaults.redirect).toBe('manual');
            expect(client.defaults.errorTransform).toBeDefined();
            expect(client.oauth2.defaults.redirect).toBe('manual');
        });

        it.each([
            ['token', (client: YoutubeClient) => client.oauth2.token.createWithRefreshToken({ refresh_token: 'r' })],
            ['revocation', (client: YoutubeClient) => client.oauth2.token.revoke({ token: 'r' })],
        ])('should reject a 302 of the %s endpoint', async (_name, run) => {
            const transport = createTransport(302, { Location: 'https://elsewhere.test/x' });
            const client = new YoutubeClient({
                request: { transport },
                options: { oauth2: { clientId: 'id', clientSecret: 'the-secret' } },
            });

            const error = await run(client).catch((e) => e);

            expect(isHttpResponseError(error)).toBe(true);
            expect(error.response.status).toBe(302);
            expect(JSON.stringify(error)).not.toContain('the-secret');
            expect(transport.requests).toHaveLength(1);
        });

        it('should use a passed OAuth2Client as it is', () => {
            const oauth2 = new OAuth2Client({ options: { clientId: 'own' } });
            const client = new YoutubeClient({ options: { oauth2 } });

            expect(client.oauth2).toBe(oauth2);
        });
    });
});
