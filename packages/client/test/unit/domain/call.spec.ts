/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type {
    ClientError,
    ErrorTransformer,
    MemoryTransportFetch,
    RequestOptions,
    ResponseType,
} from '../../../src';
import {
    BaseAPI,
    Client,
    HookName,
    MemoryTransport,
    isHttpResponseError,
} from '../../../src';

class FooAPI extends BaseAPI {
    send<T = any, RT extends `${ResponseType}` = 'json'>(options: RequestOptions<RT>) {
        return this.call<T, RT>(options);
    }

    async sendRefusingErrorBody(options: RequestOptions<'json'>) {
        const response = await this.call(options);

        if (response.data?.error) {
            throw this.createError(options, response);
        }

        return response;
    }
}

function setup(fetch: MemoryTransportFetch, options: { errorTransform?: ErrorTransformer } = {}) {
    const transport = new MemoryTransport({ fetch });
    const client = new Client({
        baseURL: 'https://api.example.com/v1/',
        transport,
        ...options,
    });

    return { api: new FooAPI({ client }), transport };
}

async function catchError(promise: Promise<unknown>) : Promise<unknown> {
    try {
        await promise;
    } catch (e) {
        return e;
    }

    throw new Error('expected a rejection');
}

describe('src/domain (call)', () => {
    it('should resolve a 2xx response', async () => {
        const { api } = setup(() => ({ status: 201, body: { id: 1 } }));

        const response = await api.send<{ id: number }>({ url: 'videos', method: 'POST' });

        expect(response.status).toBe(201);
        expect(response.data).toEqual({ id: 1 });
    });

    it('should throw a stripped HttpResponseError for a 3xx with the absolute URL', async () => {
        const { api } = setup(() => ({
            status: 302,
            headers: { location: 'https://evil.example.com/' },
        }));

        const error = await catchError(api.send({
            url: 'videos',
            method: 'GET',
            headers: { authorization: 'Bearer secret' },
        })) as ClientError;

        expect(isHttpResponseError(error)).toBe(true);
        expect(error.response?.status).toBe(302);
        expect(error.request).toEqual({ method: 'GET', url: 'https://api.example.com/v1/videos' });
        expect(error.message).toContain('https://api.example.com/v1/videos');
        expect(JSON.stringify(error)).not.toContain('secret');
    });

    it('should resolve the URL against the per-request base URL and keep an absolute one', async () => {
        const { api } = setup(() => ({ status: 304 }));

        const a = await catchError(api.send({ url: '/videos', baseURL: 'https://upload.example.com/u/' })) as ClientError;
        const b = await catchError(api.send({ url: 'https://other.example.com/x' })) as ClientError;

        expect(a.request.url).toBe('https://upload.example.com/u/videos');
        expect(b.request.url).toBe('https://other.example.com/x');
    });

    it('should throw for a 1xx-like status below 200', async () => {
        const response = new Response(null, { status: 200 });

        Object.defineProperty(response, 'status', { value: 199 });

        const { api } = setup(() => response);

        const error = await catchError(api.send({ url: 'videos' }));

        expect(isHttpResponseError(error)).toBe(true);
    });

    it('should pass the error through the client errorTransform', async () => {
        const { api } = setup(() => ({ status: 307 }), { errorTransform: (e) => new Error(`transformed ${e.response?.status}`) });

        const error = await catchError(api.send({ url: 'videos' }));

        expect((error as Error).message).toBe('transformed 307');
    });

    it('should prefer the per-request errorTransform', async () => {
        const { api } = setup(() => ({ status: 307 }), { errorTransform: () => new Error('client') });

        const error = await catchError(api.send({ url: 'videos', errorTransform: () => new Error('request') }));

        expect((error as Error).message).toBe('request');
    });

    it('should fall back to stripClientError when the errorTransform throws', async () => {
        const { api } = setup(() => ({ status: 308 }), {
            errorTransform: () => {
                throw new Error('boom');
            },
        });

        const error = await catchError(api.send({
            url: 'videos',
            headers: { authorization: 'Bearer secret' },
        })) as ClientError;

        expect(isHttpResponseError(error)).toBe(true);
        expect(error.request).toEqual({ method: undefined, url: 'https://api.example.com/v1/videos' });
    });

    it('should keep the 4xx error of the client', async () => {
        const { api } = setup(() => ({ status: 404 }), { errorTransform: (e) => new Error(`status ${e.response?.status}`) });

        const error = await catchError(api.send({ url: 'videos' }));

        expect((error as Error).message).toBe('status 404');
    });

    it('should build the error for a 2xx answer a subclass refuses', async () => {
        const transport = new MemoryTransport({ fetch: () => ({ body: { error: 'spam' } }) });
        const api = new FooAPI({ client: new Client({ baseURL: 'https://api.example.com/', transport }) });

        const error = await catchError(api.sendRefusingErrorBody({ url: 'post' })) as ClientError;

        expect(isHttpResponseError(error)).toBe(true);
        expect(error.response?.status).toBe(200);
        expect(error.response?.data).toEqual({ error: 'spam' });
        expect(error.request.url).toBe('https://api.example.com/post');
    });

    it('should not run the responseError hooks for a 3xx', async () => {
        const { api, transport } = setup(() => ({ status: 302 }));
        const { client } = (api as unknown as { client: Client });
        let hooked = 0;

        client.on(HookName.RESPONSE_ERROR, (error) => {
            hooked++;

            throw error;
        });

        const error = await catchError(api.send({ url: 'videos' }));

        expect(isHttpResponseError(error)).toBe(true);
        expect(error).toBeInstanceOf(Error);
        expect(hooked).toBe(0);
        expect(transport.requests).toHaveLength(1);
    });
});
