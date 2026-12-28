/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import { inspect } from 'node:util';
import {
    Client,
    ErrorCode,
    HookName,
    HttpResponseError,
    MemoryTransport,
    NetworkError,
    cloneClientError,
    isClientError,
    isClientErrorDueNetworkIssue,
    isClientErrorWithStatusCode,
    isHapicError,
    isHttpResponseError,
    isNetworkError,
    stripClientError,
} from '../../../src';
import type { ClientError, ClientOptionsInput } from '../../../src';

const TOKEN = 'secret-token-123';
const QUERY = 'q=private-query';
const SECRET = 'body-secret-456';

function createResponse(status: number, statusText: string, body: unknown, url: string) {
    const response = new Response(JSON.stringify(body), {
        status,
        statusText,
        headers: { 'content-type': 'application/json' },
    });

    // a real fetch response carries the final url
    Object.defineProperty(response, 'url', { value: url, configurable: true });

    return response;
}

function createNotFoundClient(options: ClientOptionsInput = {}) {
    const transport = new MemoryTransport({ fetch: (request) => createResponse(404, 'Not Found', { message: 'missing' }, request.url) });

    const client = new Client({
        baseURL: 'https://auth.example/', 
        transport, 
        ...options, 
    });

    client.setAuthorizationHeader({ type: 'Bearer', token: TOKEN });

    return { client, transport };
}

function createFailingClient(options: ClientOptionsInput = {}) {
    const transport = new MemoryTransport({
        fetch: (request) => {
            throw new TypeError(`fetch failed for ${request.url}`);
        },
    });

    const client = new Client({
        baseURL: 'https://auth.example/', 
        transport, 
        ...options, 
    });

    client.setAuthorizationHeader({ type: 'Bearer', token: TOKEN });

    return { client, transport };
}

async function catchError(promise: Promise<unknown>) : Promise<ClientError> {
    try {
        await promise;
    } catch (e) {
        return e as ClientError;
    }

    throw new Error('expected the request to fail');
}

function expectNoLeak(error: ClientError) {
    const surfaces = [
        JSON.stringify(error),
        error.message,
        error.stack || '',
        JSON.stringify(error.request),
        inspect(error, { depth: 5 }),
    ];

    for (const surface of surfaces) {
        expect(surface).not.toContain(TOKEN);
        expect(surface).not.toContain(SECRET);
    }
}

describe('src/error/redaction', () => {
    describe('default', () => {
        it('should keep the request and the url in the message', async () => {
            const { client } = createNotFoundClient();

            const error = await catchError(client.get(`roles/1?${QUERY}`));

            expect(error.message).toContain('https://auth.example/roles/1');
            expect(error.request.url).toContain(QUERY);
        });
    });

    describe('errorTransform: stripClientError', () => {
        it('should throw an http response error without headers and body', async () => {
            const { client } = createNotFoundClient({ errorTransform: stripClientError });

            const error = await catchError(client.post(`roles/1?${QUERY}`, { secret: SECRET }));

            expectNoLeak(error);

            expect(error).toBeInstanceOf(HttpResponseError);
            expect(isHttpResponseError(error)).toBe(true);
            expect(isClientError(error)).toBe(true);
            expect(isHapicError(error)).toBe(true);
            expect(isClientErrorWithStatusCode(error, 404)).toBe(true);

            expect(error.message).toBe(`404 Not Found (POST https://auth.example/roles/1?${QUERY})`);
            expect(error.request).toEqual({ method: 'POST', url: `https://auth.example/roles/1?${QUERY}` });
            expect(error.status).toBe(404);
            expect(error.statusText).toBe('Not Found');
            expect(error.response!.status).toBe(404);
            expect(error.response!.data).toEqual({ message: 'missing' });
            expect(error.response!.headers.get('content-type')).toBe('application/json');
            expect(error.response!.url).toContain(QUERY);
        });

        it('should keep the cause when only the request is replaced', async () => {
            const { client } = createFailingClient({ errorTransform: (e) => cloneClientError(e, { request: { method: e.request.method, url: e.request.url } as ClientError['request'] }) });

            const error = await catchError(client.get(`roles/1?${QUERY}`));

            expect(error.cause).toBeInstanceOf(TypeError);
        });

        it('should throw a network error without headers and body', async () => {
            const { client } = createFailingClient({ errorTransform: stripClientError });

            const error = await catchError(client.post(`roles?${QUERY}`, { secret: SECRET }));

            expectNoLeak(error);

            expect(error).toBeInstanceOf(NetworkError);
            expect(isNetworkError(error)).toBe(true);
            expect(isClientErrorDueNetworkIssue(error)).toBe(true);
            expect(error.code).toBe(ErrorCode.CONNECTION_CLOSED);
            expect(error.request).toEqual({ method: 'POST', url: `https://auth.example/roles?${QUERY}` });
            expect(error.response).toBeUndefined();
            expect(error.cause).toBeUndefined();
        });

        it('should keep the cause of a network error when asked', async () => {
            const { client } = createFailingClient({ errorTransform: (e) => stripClientError(e, { cause: true }) });

            const error = await catchError(client.post(`roles?${QUERY}`, { secret: SECRET }));

            expectNoLeak(error);

            expect(isNetworkError(error)).toBe(true);
            expect(error.request).toEqual({ method: 'POST', url: `https://auth.example/roles?${QUERY}` });
            expect(error.cause).toBeInstanceOf(TypeError);
        });

        it('should strip a ClientError cause recursively when keeping the cause', () => {
            const deepest = new NetworkError({
                message: 'token request failed',
                code: ErrorCode.CONNECTION_CLOSED,
                request: {
                    method: 'POST',
                    url: `https://auth.example/token?${QUERY}`,
                    headers: { authorization: `Bearer ${TOKEN}` },
                },
            });
            const inner = new NetworkError({
                message: 'refresh request failed',
                code: ErrorCode.CONNECTION_CLOSED,
                request: {
                    method: 'POST',
                    url: `https://auth.example/refresh?${QUERY}`,
                    headers: { authorization: `Bearer ${TOKEN}` },
                },
                error: deepest,
            });
            const outer = new NetworkError({
                message: 'request failed',
                code: ErrorCode.CONNECTION_CLOSED,
                request: {
                    method: 'GET',
                    url: `https://auth.example/roles?${QUERY}`,
                    headers: { authorization: `Bearer ${TOKEN}` },
                },
                error: inner,
            });

            const error = stripClientError(outer, { cause: true });

            expectNoLeak(error);
            expect(isClientError(error.cause)).toBe(true);
            expect((error.cause as ClientError).request).toEqual({
                method: 'POST',
                url: `https://auth.example/refresh?${QUERY}`,
            });
            expect(isClientError((error.cause as ClientError).cause)).toBe(true);
            expect(((error.cause as ClientError).cause as ClientError).request).toEqual({
                method: 'POST',
                url: `https://auth.example/token?${QUERY}`,
            });
            expect(((error.cause as ClientError).cause as ClientError).cause).toBeUndefined();
        });

        it('should keep a non-ClientError cause as is when keeping the cause', () => {
            const plain = new TypeError('socket closed');
            const outer = new NetworkError({
                message: 'request failed',
                code: ErrorCode.CONNECTION_CLOSED,
                request: {
                    method: 'GET',
                    url: `https://auth.example/roles?${QUERY}`,
                    headers: { authorization: `Bearer ${TOKEN}` },
                },
                error: plain,
            });

            const error = stripClientError(outer, { cause: true });

            expect(error.cause).toBe(plain);
        });

        it('should apply a per-request option', async () => {
            const { client } = createNotFoundClient();

            const error = await catchError(client.get(`roles/1?${QUERY}`, { errorTransform: stripClientError }));

            expectNoLeak(error);
            expect(error.request.headers).toBeUndefined();
        });

        it('should let a per-request option replace the client default', async () => {
            const { client } = createNotFoundClient({ errorTransform: stripClientError });

            const error = await catchError(client.get(`roles/1?${QUERY}`, { errorTransform: (e) => e }));

            expect((error.request.headers as Headers).get('authorization')).toContain(TOKEN);
        });

        it('should hand the full error to the error hook', async () => {
            const { client } = createNotFoundClient({ errorTransform: stripClientError });

            let seen : ClientError | undefined;

            client.on(HookName.RESPONSE_ERROR, (e) => {
                seen = e;

                throw e;
            });

            const error = await catchError(client.get(`roles/1?${QUERY}`));

            expect(seen).toBeDefined();
            expect(seen!.request.url).toContain(QUERY);
            expect((seen!.request.headers as Headers).get('authorization')).toContain(TOKEN);
            expect(error).not.toBe(seen);
            expectNoLeak(error);
        });

        it('should still retry through the error hook', async () => {
            let calls = 0;
            const transport = new MemoryTransport({
                fetch: (request) => {
                    calls++;

                    if (calls === 1) {
                        return createResponse(401, 'Unauthorized', {}, request.url);
                    }

                    return { status: 200, body: { ok: true } };
                },
            });

            const client = new Client({
                baseURL: 'https://auth.example/',
                transport,
                errorTransform: stripClientError,
            });

            client.on(HookName.RESPONSE_ERROR, (e) => ({
                ...e.request,
                headers: { authorization: 'Bearer fresh' },
            }));

            const response = await client.get(`roles/1?${QUERY}`);

            expect(response.data).toEqual({ ok: true });
            expect(calls).toBe(2);
            expect(transport.requests[1].url).toContain(QUERY);
        });

        it('should redact the error a failed retry throws', async () => {
            const { client } = createNotFoundClient({ errorTransform: stripClientError });

            let retried = false;

            client.on(HookName.RESPONSE_ERROR, (e) => {
                if (retried) {
                    throw e;
                }

                retried = true;

                return e.request;
            });

            const error = await catchError(client.get(`roles/1?${QUERY}`));

            expect(retried).toBe(true);
            expectNoLeak(error);
        });
    });

    describe('custom error and body', () => {
        it('should reduce a subclass thrown by a hook to its built-in class', async () => {
            class CustomNetworkError extends NetworkError {}

            const { client } = createFailingClient({ errorTransform: (e) => cloneClientError(e, { cause: undefined }) });

            client.on(HookName.REQUEST_ERROR, (e) => {
                throw new CustomNetworkError({
                    message: e.message,
                    code: e.code as ErrorCode,
                    request: e.request,
                });
            });

            const error = await catchError(client.get('roles/1'));

            expect(error).not.toBeInstanceOf(CustomNetworkError);
            expect(error).toBeInstanceOf(NetworkError);
            expect(isNetworkError(error)).toBe(true);
        });
    });

    describe('cloneClientError', () => {
        it('should drop the cause and keep the request', async () => {
            const { client } = createFailingClient({ errorTransform: (e) => cloneClientError(e, { cause: undefined }) });

            const error = await catchError(client.get(`roles/1?${QUERY}`));

            expect(isNetworkError(error)).toBe(true);
            expect(error.cause).toBeUndefined();
            expect(JSON.stringify(error)).not.toContain('"cause"');
            expect(error.request.url).toContain(QUERY);
        });
    });

    describe('errorTransform', () => {
        it('should throw what the transform returns', async () => {
            const { client } = createNotFoundClient({ errorTransform: (e) => new RangeError(e.message) });

            const error = await catchError(client.get('roles/1'));

            expect(error).toBeInstanceOf(RangeError);
            expect(isClientError(error)).toBe(false);
            expect(error.message).toContain('404');
        });

        it('should throw the untransformed error when the transform throws', async () => {
            const { client } = createNotFoundClient({
                errorTransform: () => {
                    throw new Error('boom');
                },
            });

            const error = await catchError(client.get('roles/1'));

            expect(isHttpResponseError(error)).toBe(true);
            expect(error.message).toContain('404');
        });
    });
});
