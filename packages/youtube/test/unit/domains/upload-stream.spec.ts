/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import { inspect } from 'node:util';
import { isHttpResponseError, isNetworkError } from 'hapic';
import { YoutubeClient } from '../../../src';
import type { FakeServer } from '../../utils/fake-server';
import { createFakeServer } from '../../utils/fake-server';

describe('src/domains/upload (real fetch)', () => {
    const servers: FakeServer[] = [];

    afterEach(async () => {
        await Promise.all(servers.splice(0).map((server) => server.close()));
    });

    async function setup() {
        const server = await createFakeServer(() => ({
            status: 201,
            headers: { 'Content-Type': 'application/json' },
            body: '{"id":"v1"}',
        }));

        servers.push(server);

        const client = new YoutubeClient({
            request: { baseURL: server.url },
            options: { token: 't', uploadURL: server.url },
        });

        return {
            server,
            client,
            session: `${server.url}session?upload_id=u1`,
        };
    }

    it('should upload a Uint8Array as raw bytes', async () => {
        const {
            server,
            client,
            session,
        } = await setup();

        const video = await client.upload.send(
            session,
            new Uint8Array([0, 1, 2, 255]),
            { contentLength: 4, contentType: 'video/mp4' },
        );

        expect(video).toEqual({ id: 'v1' });

        const request = server.requests.at(-1)!;

        expect(request.method).toBe('PUT');
        expect(request.body).toEqual(Buffer.from([0, 1, 2, 255]));
        expect(request.headers['content-type']).toBe('video/mp4');
        expect(request.headers.authorization).toBe('Bearer t');
    });

    it('should stream a ReadableStream with its Content-Length', async () => {
        const {
            server,
            client,
            session,
        } = await setup();

        let index = 0;
        const stream = new ReadableStream<Uint8Array>({
            pull(controller) {
                if (index >= 3) {
                    controller.close();

                    return;
                }

                controller.enqueue(new Uint8Array(4).fill(index));
                index++;
            },
        });

        const video = await client.upload.send(
            session,
            stream,
            { contentLength: 12, contentType: 'video/mp4' },
        );

        expect(video).toEqual({ id: 'v1' });

        const { headers, body } = server.requests.at(-1)!;

        expect(headers['content-length']).toBe('12');
        expect(headers['transfer-encoding']).toBeUndefined();
        expect(body.length).toBe(12);
        expect(body).toEqual(Buffer.from([0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2]));
    });

    it('should reject when the body stream errors', async () => {
        const { client, session } = await setup();

        let sent = false;
        const stream = new ReadableStream<Uint8Array>({
            pull(controller) {
                if (!sent) {
                    sent = true;
                    controller.enqueue(new Uint8Array(4));

                    return;
                }

                controller.error(new Error('boom'));
            },
        });

        const error = await client.upload.send(
            session,
            stream,
            { contentLength: 12, contentType: 'video/mp4' },
        ).catch((e) => e);

        expect(isNetworkError(error)).toBe(true);
    });

    it('should keep the session credential out of a failed answer\'s response', async () => {
        const server = await createFakeServer(() => ({
            status: 404,
            headers: { 'Content-Type': 'application/json' },
            body: '{"error":{"code":404}}',
        }));

        servers.push(server);

        const client = new YoutubeClient({
            request: { baseURL: server.url },
            options: { token: 't', uploadURL: server.url },
        });
        const session = `${server.url}session?upload_id=u1`;

        const runs = [
            () => client.upload.send(session, new Uint8Array(1), { contentLength: 1, contentType: 'video/mp4' }),
            () => client.upload.getStatus(session, 1),
        ];

        for (const run of runs) {
            const error = await run().catch((e) => e);

            expect(isHttpResponseError(error)).toBe(true);
            expect(error.response.status).toBe(404);
            expect(error.response.data).toEqual({ error: { code: 404 } });
            expect(error.response.url).toBe(`${server.url}session`);
            expect(error.request.url).toBe(`${server.url}session`);
            expect(inspect(error, { depth: 5 })).not.toContain('upload_id');
        }
    });
});
