/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import { MemoryTransport, createClient } from 'hapic';
import { TokenAPI } from '../../../../src';

function setup(answer: Record<string, unknown> = { access_token: 'a', expires_in: 7200 }) {
    const transport = new MemoryTransport({
        fetch: () => ({
            status: 200,
            headers: { 'content-type': 'application/json' },
            body: answer,
        }),
    });

    const api = new TokenAPI({
        client: createClient({ transport }),
        options: { tokenEndpoint: 'https://example.com/token', clientSecret: 'secret' },
    });

    const body = () => new URLSearchParams(String(transport.requests.at(-1)!.body));

    return { api, body };
}

describe('src/domains/token extension parameters', () => {
    it('sends extension parameters with the authorization code grant', async () => {
        const { api, body } = setup();

        await api.createWithAuthorizationCode({
            code: 'c',
            client_key: 'key',
            redirect_uri: 'https://app/cb',
        });

        expect(body().get('client_key')).toBe('key');
        expect(body().get('client_secret')).toBe('secret');
        expect(body().get('client_id')).toBeNull();
        expect(body().get('grant_type')).toBe('authorization_code');
    });

    it('sends extension parameters with the refresh token grant', async () => {
        const { api, body } = setup();

        await api.createWithRefreshToken({ refresh_token: 'r', client_key: 'key' });

        expect(body().get('client_key')).toBe('key');
        expect(body().get('grant_type')).toBe('refresh_token');
    });

    it('sends extension parameters with a revocation', async () => {
        const { api, body } = setup();

        await api.revoke({
            token: 't',
            client_key: 'key',
            client_secret: 'secret',
        });

        expect(Object.fromEntries(body())).toEqual({
            token: 't',
            client_key: 'key',
            client_secret: 'secret',
        });
    });

    it('keeps the extra fields of a token answer', async () => {
        const { api } = setup({
            access_token: 'a',
            expires_in: 7200,
            open_id: 'o',
            scope: 'video.upload',
            refresh_expires_in: 86400,
        });

        const token = await api.createWithAuthorizationCode({ code: 'c' });

        expect(token).toEqual({
            access_token: 'a',
            expires_in: 7200,
            token_type: 'Bearer',
            open_id: 'o',
            scope: 'video.upload',
            refresh_expires_in: 86400,
        });
    });

    it('drops known fields of a token answer with a wrong type', async () => {
        const { api } = setup({
            access_token: 'a',
            expires_in: 7200,
            refresh_token: '',
            refresh_token_expires_in: '86400',
            id_token: null,
        });

        const token = await api.createWithAuthorizationCode({ code: 'c' });

        expect(token).toEqual({
            access_token: 'a',
            expires_in: 7200,
            token_type: 'Bearer',
        });
    });

    it('drops a scope that is not a string', async () => {
        const { api } = setup({
            access_token: 'a',
            expires_in: 7200,
            scope: ['x', 'y'],
        });

        const token = await api.createWithAuthorizationCode({ code: 'c' });

        expect(token).toEqual({
            access_token: 'a',
            expires_in: 7200,
            token_type: 'Bearer',
        });
    });

    it('types the extra fields of a token answer by the result type', async () => {
        const { api } = setup({
            access_token: 'a',
            expires_in: 7200,
            open_id: 'o',
        });

        const token = await api.createWithAuthorizationCode<
            Record<never, never>,
            { open_id: string }
        >({ code: 'c' });
        const openId: string | undefined = token.open_id;

        expect(openId).toBe('o');
    });

    it('drops a refresh token that is not a string', async () => {
        const { api } = setup({
            access_token: 'a',
            expires_in: 7200,
            refresh_token: 42,
        });

        const token = await api.createWithAuthorizationCode({ code: 'c' });

        expect(token).toEqual({
            access_token: 'a',
            expires_in: 7200,
            token_type: 'Bearer',
        });
    });
});
