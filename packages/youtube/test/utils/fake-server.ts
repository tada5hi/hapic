/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type { IncomingHttpHeaders, IncomingMessage } from 'node:http';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';

export type FakeServerRequest = {
    method: string,
    url: string,
    headers: IncomingHttpHeaders,
    body: Buffer,
};

export type FakeServerAnswer = {
    status: number,
    headers?: Record<string, string>,
    body?: string,
};

export type FakeServer = {
    url: string,
    requests: FakeServerRequest[],
    close(): Promise<void>,
};

export async function createFakeServer(
    handler: (request: IncomingMessage, body: Buffer) => FakeServerAnswer,
): Promise<FakeServer> {
    const requests: FakeServerRequest[] = [];

    const server = createServer((request, response) => {
        const chunks: Buffer[] = [];

        request.on('data', (chunk: Buffer) => {
            chunks.push(chunk);
        });
        request.on('end', () => {
            const body = Buffer.concat(chunks);

            requests.push({
                method: request.method || '',
                url: request.url || '',
                headers: request.headers,
                body,
            });

            const answer = handler(request, body);

            response.writeHead(answer.status, answer.headers);
            response.end(answer.body);
        });
    });

    await new Promise<void>((resolve) => {
        server.listen(0, '127.0.0.1', resolve);
    });

    const { port } = server.address() as AddressInfo;

    return {
        url: `http://127.0.0.1:${port}/`,
        requests,
        close: () => new Promise<void>((resolve, reject) => {
            server.closeAllConnections();
            server.close((error) => (error ? reject(error) : resolve()));
        }),
    };
}
