/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type { RequestBaseOptions } from 'hapic';
import { HeaderName, MemoryTransport, isHttpResponseError } from 'hapic';
import { CreatorAPI, TiktokClient } from '../../../src';

function setup(status: number, body: unknown) {
    const transport = new MemoryTransport({
        fetch: () => ({
            status,
            headers: { [HeaderName.CONTENT_TYPE]: 'application/json' },
            body: body as any,
        }),
    });

    return {
        transport,
        client: new TiktokClient({ request: { transport }, options: { token: 't' } }),
    };
}

describe('src/domains/creator', () => {
    it('queries the creator info', async () => {
        const info = {
            creator_avatar_url: 'https://a/b.png',
            creator_username: 'u',
            creator_nickname: 'n',
            privacy_level_options: ['PUBLIC_TO_EVERYONE', 'SELF_ONLY'],
            comment_disabled: false,
            duet_disabled: true,
            stitch_disabled: false,
            max_video_post_duration_sec: 600,
        };
        const { transport, client } = setup(200, {
            data: info,
            error: {
                code: 'ok',
                message: '',
                log_id: 'l',
            },
        });

        const result = await client.creator.getInfo();

        expect(result).toEqual(info);

        const request = transport.requests.at(-1)!;

        expect(request.url).toBe('https://open.tiktokapis.com/v2/post/publish/creator_info/query/');
        expect(request.method).toBe('POST');
        expect(new Headers(request.headers as any).get('authorization')).toBe('Bearer t');
        expect(new Headers(request.headers as any).get('content-type')).toBe('application/json; charset=UTF-8');
    });

    it('throws an HttpResponseError for a 200 answer whose error.code is not ok', async () => {
        const { client } = setup(200, {
            data: {},
            error: {
                code: 'spam_risk_too_many_posts',
                message: 'm',
                log_id: 'l',
            },
        });

        const error = await client.creator.getInfo().catch((e) => e);

        expect(isHttpResponseError(error)).toBe(true);
        expect(error.response.status).toBe(200);
        expect(error.response.data.error.code).toBe('spam_risk_too_many_posts');
    });

    it('sends the token of a standalone domain API to the API origin only', async () => {
        const { transport } = setup(200, { data: {}, error: { code: 'ok' } });
        const api = new CreatorAPI({
            client: { transport } as RequestBaseOptions,
            options: { token: 'configured' },
        });

        await api.getInfo();
        await api.getInfo({ token: 'per-call' });
        await (api as any).client.get('https://elsewhere.test/x');

        const [first, second, foreign] = transport.requests.map((request) => new Headers(request.headers as any));

        expect(new URL(transport.requests[0].url).origin).toBe('https://open.tiktokapis.com');
        expect(first.get('authorization')).toBe('Bearer configured');
        expect(second.get('authorization')).toBe('Bearer per-call');
        expect(foreign.get('authorization')).toBeNull();
    });
});
