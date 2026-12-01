/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import {
    HeaderName,
    HookName,
    MemoryTransport,
    isHttpResponseError,
} from 'hapic';
import { TiktokClient, chunkPlan } from '../../../src';

function setup(status: number, data: unknown, error: unknown = {
    code: 'ok',
    message: '',
    log_id: 'l',
}) {
    const transport = new MemoryTransport({
        fetch: () => ({
            status,
            headers: { [HeaderName.CONTENT_TYPE]: 'application/json' },
            body: { data, error } as any,
        }),
    });

    return {
        transport,
        client: new TiktokClient({ request: { transport }, options: { token: 't' } }),
    };
}

function bodyOf(transport: MemoryTransport) {
    const { body } = transport.requests.at(-1)!;

    return typeof body === 'string' ? JSON.parse(body) : body;
}

describe('src/domains/publish', () => {
    it('inits a direct post from a file', async () => {
        const { transport, client } = setup(200, { publish_id: 'p1', upload_url: 'https://up/x?token=s' });
        const plan = chunkPlan(30_000_000);
        const input = {
            post_info: { privacy_level: 'SELF_ONLY' as const, title: 't' },
            source_info: {
                source: 'FILE_UPLOAD' as const,
                video_size: plan.video_size,
                chunk_size: plan.chunk_size,
                total_chunk_count: plan.total_chunk_count,
            },
        };

        const init = await client.publish.initDirectPost(input);

        expect(init).toEqual({ publish_id: 'p1', upload_url: 'https://up/x?token=s' });

        const request = transport.requests.at(-1)!;

        expect(request.url).toBe('https://open.tiktokapis.com/v2/post/publish/video/init/');
        expect(request.method).toBe('POST');
        expect(bodyOf(transport)).toEqual(input);
        expect(new Headers(request.headers as any).get('content-type')).toBe('application/json; charset=UTF-8');
        expect(new Headers(request.headers as any).get('authorization')).toBe('Bearer t');
    });

    it('inits an inbox upload from a URL', async () => {
        const { transport, client } = setup(200, { publish_id: 'p2' });
        const source_info = { source: 'PULL_FROM_URL' as const, video_url: 'https://cdn/v.mp4' };

        const init = await client.publish.initInboxUpload({ source_info });

        expect(init).toEqual({ publish_id: 'p2' });
        expect(transport.requests.at(-1)!.url).toBe('https://open.tiktokapis.com/v2/post/publish/inbox/video/init/');
        expect(bodyOf(transport)).toEqual({ source_info });
    });

    it('fetches a publish status', async () => {
        const data = { status: 'PUBLISH_COMPLETE', publicaly_available_post_id: [123] };
        const { transport, client } = setup(200, data);

        const status = await client.publish.getStatus('p1');

        expect(status).toEqual({ status: 'PUBLISH_COMPLETE', publicaly_available_post_id: ['123'] });
        expect(transport.requests.at(-1)!.url).toBe('https://open.tiktokapis.com/v2/post/publish/status/fetch/');
        expect(bodyOf(transport)).toEqual({ publish_id: 'p1' });
    });

    it('reads post ids above 2^53 digit for digit', async () => {
        const raw = '{"data":{"status":"PUBLISH_COMPLETE","publicaly_available_post_id":[9007199254740993, "7400000000000000001"]},"error":{"code":"ok","message":"","log_id":"l"}}';
        const transport = new MemoryTransport({
            fetch: () => ({
                status: 200,
                headers: { [HeaderName.CONTENT_TYPE]: 'application/json' },
                body: raw,
            }),
        });
        const client = new TiktokClient({ request: { transport }, options: { token: 't' } });

        const status = await client.publish.getStatus('p1');

        expect(status.publicaly_available_post_id).toEqual(['9007199254740993', '7400000000000000001']);
    });

    it('rejects a status answer with an error, its body decoded', async () => {
        const cases = [
            [200, {
                code: 'invalid_publish_id',
                message: 'm',
                log_id: 'l',
            }],
            [400, {
                code: 'invalid_params',
                message: 'm',
                log_id: 'l',
            }],
        ] as const;

        for (const [code, error] of cases) {
            const { client } = setup(code, {}, error);

            const thrown = await client.publish.getStatus('p1').catch((e) => e);

            expect(isHttpResponseError(thrown)).toBe(true);
            expect(thrown.response.status).toBe(code);
            expect(thrown.response.data.error.code).toBe(error.code);
        }
    });

    it('gives hooks and the client\'s transformers the decoded status answer, so a 401 can be retried by its body', async () => {
        let call = 0;
        const transport = new MemoryTransport({
            fetch: () => (call++ === 0 ?
                {
                    status: 401,
                    headers: { [HeaderName.CONTENT_TYPE]: 'application/json' },
                    body: '{"error":{"code":"access_token_invalid","message":"m","log_id":"l"}}',
                } :
                {
                    status: 200,
                    headers: { [HeaderName.CONTENT_TYPE]: 'application/json' },
                    body: '{"data":{"status":"PUBLISH_COMPLETE","publicaly_available_post_id":[9007199254740993]},"error":{"code":"ok"}}',
                }),
        });
        const seen: unknown[] = [];
        const client = new TiktokClient({
            request: {
                transport,
                responseTransform: (data: unknown) => {
                    seen.push(data);

                    return data;
                },
            },
            options: { token: 'expired' },
        });

        client.on(HookName.RESPONSE_ERROR, (error) => {
            if ((error.response?.data as any)?.error?.code !== 'access_token_invalid') {
                throw error;
            }

            return { ...error.request, bearerToken: 'refreshed' };
        });

        const status = await client.publish.getStatus('p1');

        expect(status.publicaly_available_post_id).toEqual(['9007199254740993']);
        expect(transport.requests).toHaveLength(2);
        expect((transport.requests[1].headers as Headers).get('Authorization')).toBe('Bearer refreshed');
        expect(seen.every((data) => typeof data === 'object')).toBe(true);
        expect(seen).toHaveLength(2);
    });

    it('rejects a 403 with the response kept', async () => {
        const { client } = setup(403, {}, {
            code: 'unaudited_client_can_only_post_to_private_accounts',
            message: 'm',
            log_id: 'l',
        });

        const error = await client.publish.initDirectPost({
            post_info: { privacy_level: 'PUBLIC_TO_EVERYONE' },
            source_info: { source: 'PULL_FROM_URL', video_url: 'https://cdn/v.mp4' },
        }).catch((e) => e);

        expect(isHttpResponseError(error)).toBe(true);
        expect(error.response.status).toBe(403);
        expect(error.response.data.error.code).toBe('unaudited_client_can_only_post_to_private_accounts');
    });

    it('keeps the post out of a thrown 200 error', async () => {
        const { client } = setup(200, {}, {
            code: 'spam_risk_too_many_posts',
            message: 'm',
            log_id: 'l',
        });

        const error = await client.publish.initDirectPost({
            post_info: { privacy_level: 'SELF_ONLY', title: 'the-secret-title' },
            source_info: { source: 'PULL_FROM_URL', video_url: 'https://cdn.test/secret-video.mp4' },
        }).catch((e) => e);

        expect(isHttpResponseError(error)).toBe(true);
        expect(error.response.status).toBe(200);
        expect(error.request.url).toBe('https://open.tiktokapis.com/v2/post/publish/video/init/');
        expect(error.message).toContain('(POST https://open.tiktokapis.com/v2/post/publish/video/init/)');
        expect(error.request.body).toBeUndefined();
        expect(error.request.headers).toBeUndefined();
        expect(JSON.stringify(error)).not.toContain('the-secret-title');
        expect(JSON.stringify(error)).not.toContain('secret-video');
    });
});
