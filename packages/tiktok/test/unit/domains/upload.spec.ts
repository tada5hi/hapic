/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import { inspect } from 'node:util';
import { isHttpResponseError } from 'hapic';
import { TiktokClient } from '../../../src';
import type { FakeServer } from '../../utils/fake-server';
import { createFakeServer } from '../../utils/fake-server';

describe('src/domains/upload (real fetch)', () => {
    const servers: FakeServer[] = [];

    afterEach(async () => {
        await Promise.all(servers.splice(0).map((server) => server.close()));
    });

    async function setup(status = 206) {
        const server = await createFakeServer(() => ({ status }));

        servers.push(server);

        // the upload host is a second origin to the API's (an unreachable one)
        const client = new TiktokClient({
            request: { baseURL: 'http://127.0.0.1:1/' },
            options: { token: 't' },
        });

        return {
            server,
            client,
            uploadURL: `${server.url}upload?upload_token=secret`,
        };
    }

    it('sends the bytes of the range', async () => {
        const {
            server,
            client,
            uploadURL,
        } = await setup();

        const result = await client.upload.sendChunk(
            uploadURL,
            new Uint8Array([0, 1, 2, 255]),
            {
                start: 0,
                end: 3,
                total: 8,
                contentType: 'video/mp4',
            },
        );

        expect(result).toEqual({ complete: false });

        const request = server.requests.at(-1)!;

        expect(request.method).toBe('PUT');
        expect(request.body).toEqual(Buffer.from([0, 1, 2, 255]));
        expect(request.headers['content-range']).toBe('bytes 0-3/8');
        expect(request.headers['content-length']).toBe('4');
        expect(request.headers['content-type']).toBe('video/mp4');
    });

    it('streams a chunk with its Content-Length', async () => {
        const {
            server,
            client,
            uploadURL,
        } = await setup(201);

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

        const result = await client.upload.sendChunk(
            uploadURL,
            stream,
            {
                start: 12,
                end: 23,
                total: 24,
                contentType: 'video/webm',
            },
        );

        expect(result).toEqual({ complete: true });

        const { headers, body } = server.requests.at(-1)!;

        expect(headers['content-length']).toBe('12');
        expect(headers['transfer-encoding']).toBeUndefined();
        expect(headers['content-range']).toBe('bytes 12-23/24');
        expect(body).toEqual(Buffer.from([0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2]));
    });

    it('sends no Authorization header', async () => {
        const {
            server,
            client,
            uploadURL,
        } = await setup();

        await client.upload.sendChunk(
            uploadURL,
            new Uint8Array(2),
            {
                start: 0,
                end: 1,
                total: 4,
                contentType: 'video/mp4',
            },
        );

        expect(server.requests.at(-1)!.headers.authorization).toBeUndefined();
    });

    it('sends none of the API client\'s default headers, an Authorization among them', async () => {
        const server = await createFakeServer(() => ({ status: 206 }));

        servers.push(server);

        const client = new TiktokClient({ request: { baseURL: 'http://127.0.0.1:1/', headers: { Authorization: 'Bearer default', 'x-default': '1' } } });

        await client.upload.sendChunk(
            `${server.url}upload?upload_token=secret`,
            new Uint8Array(2),
            {
                start: 0,
                end: 1,
                total: 4,
                contentType: 'video/mp4',
            },
        );

        expect(server.requests.at(-1)!.headers.authorization).toBeUndefined();
        expect(server.requests.at(-1)!.headers['x-default']).toBeUndefined();
        expect(client.getHeader('Authorization')).toBe('Bearer default');
    });

    it('sends no per-call token to the upload host', async () => {
        const {
            server,
            client,
            uploadURL,
        } = await setup();

        await client.upload.sendChunk(
            uploadURL,
            new Uint8Array(2),
            {
                start: 0,
                end: 1,
                total: 4,
                contentType: 'video/mp4',
            },
            { token: 'per-call' },
        );

        expect(server.requests.at(-1)!.headers.authorization).toBeUndefined();
        expect(client.options.token).toBe('t');
    });

    it('throws for a status other than 201 and 206', async () => {
        const { client, uploadURL } = await setup(200);

        const error = await client.upload.sendChunk(
            uploadURL,
            new Uint8Array(2),
            {
                start: 0,
                end: 1,
                total: 4,
                contentType: 'video/mp4',
            },
        ).catch((e) => e);

        expect(isHttpResponseError(error)).toBe(true);
        expect(error.response.status).toBe(200);
        expect(error.request.url).not.toContain('secret');
    });

    it('redacts the upload URL in a thrown error', async () => {
        const { client, uploadURL } = await setup(416);

        const error = await client.upload.sendChunk(
            uploadURL,
            new Uint8Array(2),
            {
                start: 0,
                end: 1,
                total: 4,
                contentType: 'video/mp4',
            },
        ).catch((e) => e);

        expect(isHttpResponseError(error)).toBe(true);
        expect(error.response.status).toBe(416);
        expect(error.message).not.toContain('secret');
        expect(error.request.url).not.toContain('secret');
        expect(JSON.stringify(error.request)).not.toContain('secret');
        expect(error.response.url).toBe(uploadURL.split('?')[0]);
        expect(inspect(error, { depth: 5 })).not.toContain('secret');
    });
});
