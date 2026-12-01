/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import { HeaderName, MemoryTransport } from 'hapic';
import { InstagramClient, InstagramErrorCode, isInstagramError } from '../../../src';

function setup(body: unknown, options: { version?: string } = {}) {
    const transport = new MemoryTransport({
        fetch: () => ({
            status: 200,
            headers: { [HeaderName.CONTENT_TYPE]: 'application/json' },
            body: body as any,
        }),
    });

    return {
        transport,
        client: new InstagramClient({
            request: { transport },
            options: { token: 't', ...options },
        }),
    };
}

describe('src/domains/user', () => {
    it('should read me with the bearer token in the header only', async () => {
        const { transport, client } = setup({ user_id: '17841', username: 'u' });

        const me = await client.user.getMe();
        const request = transport.requests.at(-1)!;
        const url = new URL(request.url);

        expect(me.username).toBe('u');
        expect(request.method).toBe('GET');
        expect(url.pathname).toBe('/v27.0/me');
        expect(url.searchParams.get('fields')).toBe('user_id,username');
        expect(url.searchParams.has('access_token')).toBe(false);
        expect((request.headers as Headers).get('Authorization')).toBe('Bearer t');
    });

    it('should read me with the fields of the query', async () => {
        const { transport, client } = setup({ user_id: '17841', name: 'n' });

        await client.user.getMe({ fields: ['user_id', 'name'] });

        expect(new URL(transport.requests.at(-1)!.url).searchParams.get('fields')).toBe('user_id,name');
    });

    it('should read the publishing limit and unwrap data[0]', async () => {
        const { transport, client } = setup({ data: [{ quota_usage: 3, config: { quota_total: 50, quota_duration: 86400 } }] });

        const limit = await client.user.getPublishingLimit('17841', { since: 1700000000 });
        const url = new URL(transport.requests.at(-1)!.url);

        expect(limit.quota_usage).toBe(3);
        expect(limit.config?.quota_total).toBe(50);
        expect(url.pathname).toBe('/v27.0/17841/content_publishing_limit');
        expect(url.searchParams.get('fields')).toBe('quota_usage,config');
        expect(url.searchParams.get('since')).toBe('1700000000');
    });

    it('should omit since when not given', async () => {
        const { transport, client } = setup({ data: [{ quota_usage: 0 }] });

        await client.user.getPublishingLimit('17841');

        expect(new URL(transport.requests.at(-1)!.url).searchParams.has('since')).toBe(false);
    });

    it('should encode a user id in the path', async () => {
        const { transport, client } = setup({ data: [{ quota_usage: 0 }] });

        await client.user.getPublishingLimit('../x');

        expect(new URL(transport.requests.at(-1)!.url).pathname)
            .toBe('/v27.0/..%2Fx/content_publishing_limit');
    });

    it('should use options.version', async () => {
        const { transport, client } = setup({ id: '1' }, { version: 'v30.0' });

        await client.user.getMe();

        expect(new URL(transport.requests.at(-1)!.url).pathname).toBe('/v30.0/me');
    });
    it('should throw publishing_limit_missing for an answer without an entry', async () => {
        const { client } = setup({ data: [] });

        const error = await client.user.getPublishingLimit('17841').catch((e) => e);

        expect(isInstagramError(error)).toBe(true);
        expect(error.code).toBe(InstagramErrorCode.PUBLISHING_LIMIT_MISSING);
    });
});
