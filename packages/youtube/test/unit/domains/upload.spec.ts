/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import { HeaderName, MemoryTransport, isHttpResponseError } from 'hapic';
import { YoutubeClient, YoutubeErrorCode, isYoutubeError } from '../../../src';

const SESSION = 'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&upload_id=u1';

function setup(answer: {
    status: number,
    headers?: Record<string, string>,
    body?: unknown
}) {
    const transport = new MemoryTransport({
        fetch: () => ({
            status: answer.status,
            headers: { [HeaderName.CONTENT_TYPE]: 'application/json', ...answer.headers },
            body: (answer.status === 204 ? null : (answer.body ?? {})) as any,
        }),
    });

    return {
        transport,
        client: new YoutubeClient({ request: { transport }, options: { token: 't' } }),
    };
}

describe('src/domains/upload', () => {
    it('should open a session with the metadata and the upload headers', async () => {
        const { transport, client } = setup({ status: 200, headers: { Location: SESSION } });

        const location = await client.upload.createSession({
            part: ['snippet', 'status'],
            resource: { snippet: { title: 'T' } },
            contentLength: 3,
            contentType: 'video/mp4',
        });

        expect(location).toContain('upload_id=u1');

        const request = transport.requests.at(-1)!;
        const url = new URL(request.url);
        const headers = new Headers(request.headers);

        expect(request.method).toBe('POST');
        expect(url.pathname).toBe('/upload/youtube/v3/videos');
        expect(url.searchParams.get('uploadType')).toBe('resumable');
        expect(url.searchParams.get('part')).toBe('snippet,status');
        expect(headers.get('x-upload-content-length')).toBe('3');
        expect(headers.get('x-upload-content-type')).toBe('video/mp4');
        expect(headers.get('content-type')).toBe('application/json; charset=UTF-8');
        expect(headers.get('authorization')).toBe('Bearer t');
        expect(JSON.parse(String(request.body))).toEqual({ snippet: { title: 'T' } });
    });

    it('should throw session_url_missing for a 2xx without Location', async () => {
        const { client } = setup({ status: 200 });

        const error = await client.upload.createSession({
            part: 'snippet',
            resource: {},
            contentLength: 1,
            contentType: 'video/mp4',
        }).catch((e) => e);

        expect(isYoutubeError(error)).toBe(true);
        expect(error.code).toBe(YoutubeErrorCode.SESSION_URL_MISSING);
    });

    it('should throw session_url_invalid for a Location of another origin', async () => {
        const { client } = setup({ status: 200, headers: { Location: 'https://evil.test/x?upload_id=u' } });

        const error = await client.upload.createSession({
            part: 'snippet',
            resource: {},
            contentLength: 1,
            contentType: 'video/mp4',
        }).catch((e) => e);

        expect(isYoutubeError(error)).toBe(true);
        expect(error.code).toBe(YoutubeErrorCode.SESSION_URL_INVALID);
    });

    it('should refuse a session URL of another origin before sending', async () => {
        const { transport, client } = setup({ status: 200 });

        const error = await client.upload.send(
            'https://evil.test/upload?upload_id=u',
            new Uint8Array([1]),
            { contentLength: 1, contentType: 'video/mp4' },
        ).catch((e) => e);

        expect(isYoutubeError(error)).toBe(true);
        expect(error.code).toBe(YoutubeErrorCode.SESSION_URL_INVALID);
        expect(transport.requests).toHaveLength(0);
    });

    it('should report a 308 status with its Range as the bytes received', async () => {
        const { transport, client } = setup({ status: 308, headers: { Range: 'bytes=0-41' } });

        const status = await client.upload.getStatus(SESSION, 100);

        expect(status).toEqual({ complete: false, received: 42 });

        const headers = new Headers(transport.requests.at(-1)!.headers);

        expect(transport.requests.at(-1)!.method).toBe('PUT');
        expect(headers.get('content-range')).toBe('bytes */100');
        expect(headers.get('content-length')).toBe('0');
    });

    it('should report a 308 without Range as nothing received', async () => {
        const { client } = setup({ status: 308 });

        expect(await client.upload.getStatus(SESSION, 100)).toEqual({ complete: false, received: 0 });
    });

    it('should report a finished upload as complete with its video', async () => {
        const { client } = setup({ status: 200, body: { id: 'v1' } });

        expect(await client.upload.getStatus(SESSION, 100)).toEqual({
            complete: true,
            video: { id: 'v1' },
        });
    });

    it('should throw for an expired session (404)', async () => {
        const { client } = setup({ status: 404, body: { error: { code: 404 } } });

        const error = await client.upload.getStatus(SESSION, 100).catch((e) => e);

        expect(isHttpResponseError(error)).toBe(true);
        expect(error.response.status).toBe(404);
        expect(error.request.url).not.toContain('upload_id');
    });

    it('should throw an HttpResponseError from send for a 308', async () => {
        const { client } = setup({ status: 308 });

        const error = await client.upload.send(
            SESSION,
            new Uint8Array([1]),
            { contentLength: 1, contentType: 'video/mp4' },
        ).catch((e) => e);

        expect(isHttpResponseError(error)).toBe(true);
        expect(error.response.status).toBe(308);
        expect(error.request.url).not.toContain('upload_id');
    });

    it('should redact the session URL in an error thrown by send', async () => {
        const { client } = setup({ status: 500, body: { error: { code: 500 } } });

        const error = await client.upload.send(
            SESSION,
            new Uint8Array([1]),
            { contentLength: 1, contentType: 'video/mp4' },
        ).catch((e) => e);

        expect(isHttpResponseError(error)).toBe(true);
        expect(error.message).not.toContain('upload_id');
        expect(error.request.url).not.toContain('upload_id');
        expect(JSON.stringify(error.request)).not.toContain('Bearer');
    });

    it('should throw from send for a 204', async () => {
        const { client } = setup({ status: 204 });

        const error = await client.upload.send(
            SESSION,
            new Uint8Array([1]),
            { contentLength: 1, contentType: 'video/mp4' },
        ).catch((e) => e);

        expect(isHttpResponseError(error)).toBe(true);
        expect(error.response.status).toBe(204);
        expect(error.request.url).not.toContain('upload_id');
    });

    it('should keep the session URL query out of a network error of send', async () => {
        const transport = new MemoryTransport({
            fetch: () => {
                throw new Error(`connect failed ${SESSION}`);
            },
        });
        const client = new YoutubeClient({ request: { transport }, options: { token: 't' } });

        const error = await client.upload.send(
            SESSION,
            new Uint8Array([1]),
            { contentLength: 1, contentType: 'video/mp4' },
        ).catch((e) => e);

        expect(error).toBeInstanceOf(Error);
        expect(error.message).not.toContain('upload_id');
        expect(error.request.url).not.toContain('upload_id');
    });
    it.each([
        'http://127.0.0.1:4000',
        'http://127.0.0.1:4000/',
    ])('should join the upload URL %s with videos and keep its origin', async (uploadURL) => {
        const session = 'http://127.0.0.1:4000/videos?uploadType=resumable&upload_id=u1';
        const transport = new MemoryTransport({
            fetch: (request) => ({
                status: request.method === 'POST' ? 200 : 308,
                headers: { [HeaderName.CONTENT_TYPE]: 'application/json', Location: session },
                body: {} as any,
            }),
        });
        const client = new YoutubeClient({ request: { transport }, options: { token: 't', uploadURL } });

        const location = await client.upload.createSession({
            part: 'snippet',
            resource: {},
            contentLength: 1,
            contentType: 'video/mp4',
        });
        const url = new URL(transport.requests.at(-1)!.url);

        expect(url.origin + url.pathname).toBe('http://127.0.0.1:4000/videos');
        expect(location).toBe(session);
        expect(await client.upload.getStatus(location, 1)).toEqual({ complete: false, received: 0 });
        expect(new Headers(transport.requests.at(-1)!.headers).get('authorization')).toBe('Bearer t');
    });
});
