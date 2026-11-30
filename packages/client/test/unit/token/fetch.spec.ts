/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import http from 'node:http';
import type { AddressInfo } from 'node:net';
import type { ClientError, RequestOptions } from '../../../src';
import {
    BaseAPI,
    Client,
    HookName,
    createBearerTokenHook,
    isHttpResponseError,
} from '../../../src';

type Received = {
    url?: string,
    authorization?: string,
    apiKey?: string
};

async function listen(handler: http.RequestListener) {
    const server = http.createServer(handler);

    await new Promise<void>((resolve) => {
        server.listen(0, '127.0.0.1', resolve);
    });

    const { port } = server.address() as AddressInfo;

    return {
        url: `http://127.0.0.1:${port}/`,
        close: async () => {
            server.closeAllConnections();
            await new Promise((resolve) => {
                server.close(resolve);
            });
        },
    };
}

function record(received: Received[], answer: (res: http.ServerResponse) => void) : http.RequestListener {
    return (req, res) => {
        received.push({
            url: req.url,
            authorization: req.headers.authorization,
            apiKey: req.headers['x-api-key'] as string | undefined,
        });

        answer(res);
    };
}

class FooAPI extends BaseAPI {
    send(options: RequestOptions<'json'>) {
        return this.call(options);
    }
}

describe('src/token (fetch)', () => {
    const api : Received[] = [];
    const foreign : Received[] = [];

    let apiServer : Awaited<ReturnType<typeof listen>>;
    let foreignServer : Awaited<ReturnType<typeof listen>>;

    beforeAll(async () => {
        foreignServer = await listen(record(foreign, (res) => {
            res.setHeader('content-type', 'application/json');
            res.end('{"ok":true}');
        }));

        apiServer = await listen(record(api, (res) => {
            res.statusCode = 302;
            res.setHeader('location', `${foreignServer.url}landing`);
            res.end();
        }));
    });

    afterAll(async () => {
        await apiServer.close();
        await foreignServer.close();
    });

    beforeEach(() => {
        api.length = 0;
        foreign.length = 0;
    });

    function createAPI() {
        const client = new Client({ baseURL: apiServer.url, redirect: 'manual' });

        client.on(HookName.REQUEST, createBearerTokenHook({
            options: { token: 'secret' },
            origins: () => [client.getBaseURL()],
            headers: () => ({ 'x-api-key': 'key' }),
        }));

        return { client, api: new FooAPI({ client }) };
    }

    it('should throw for a redirect of the API without following it', async () => {
        const { api: fooAPI } = createAPI();

        let error : ClientError | undefined;

        try {
            await fooAPI.send({ url: 'videos', bearerToken: 'per-call' });
        } catch (e) {
            error = e as ClientError;
        }

        expect(isHttpResponseError(error)).toBe(true);
        expect(error!.response!.status).toBe(302);
        expect(error!.request.url).toBe(`${apiServer.url}videos`);
        expect(JSON.stringify(error)).not.toContain('per-call');
        expect(api).toEqual([{
            url: '/videos',
            authorization: 'Bearer per-call',
            apiKey: 'key',
        }]);
        expect(foreign).toEqual([]);
    });

    it('should send neither token nor extra header to a foreign origin', async () => {
        const { client } = createAPI();

        await client.get(`${foreignServer.url}a`);
        await client.get(`${foreignServer.url}b`, { bearerToken: 'per-call' });

        expect(foreign).toEqual([
            {
                url: '/a',
                authorization: undefined,
                apiKey: undefined,
            },
            {
                url: '/b',
                authorization: undefined,
                apiKey: undefined,
            },
        ]);
    });
});
