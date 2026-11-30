/*
 * Copyright (c) 2021-2021.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type { ClientErrorCreateContext } from './error/types';
import { Headers } from './fetch';

import type { ResponseType } from './constants';
import { MethodName } from './constants';
import type { ITransport, TransportRequest } from './transport';
import { FetchTransport, isTransport } from './transport';
import type { ClientOptions, ClientOptionsInput, IClient } from './types';
import type {
    HookErrorFn,
    HookErrorRecovery,
    HookFn,
    HookReqFn,
    HookResFn,
} from './hook';
import type {
    RequestBaseOptions,
    RequestOptions,
} from './request';
import type {
    Response,
    ResponseData,
} from './response';
import {
    HookManager,
    HookName,
} from './hook';
import { decodeResponse } from './response/decode';
import {
    extendRequestOptionsWithDefaults,
    isRequestPayloadSupported,
} from './request';
import type { RequestSignals } from './request/resolve';
import { resolveRequestAbort, resolveRequestOptions, resolveRequestSignals } from './request/resolve';
import { createClientError, isClientError, toError } from './error';
import type { AuthorizationHeader } from './header';
import { HeaderName, stringifyAuthorizationHeader } from './header';
import { BEARER_TOKEN_HEADERS } from './token/constants';
import { markInstanceof } from './utils';

export const CLIENT_INSTANCE = Symbol.for('hapic/Client');

export class Client implements IClient {
    public defaults : Omit<ClientOptions, 'transport'>;

    protected headers : Headers;

    protected hookManager : HookManager;

    protected transport : ITransport;

    // ---------------------------------------------------------------------------------

    constructor(input: ClientOptionsInput = {}) {
        const {
            transport,
            bearerToken,
            ...options
        } = (input || {}) as ClientOptionsInput & Pick<RequestBaseOptions, 'bearerToken'>;

        if (typeof transport !== 'undefined' && !isTransport(transport)) {
            throw new TypeError('Invalid transport: expected an object with a dispatch(request): Promise<Response> method.');
        }

        this.defaults = extendRequestOptionsWithDefaults(options);
        this.headers = new Headers(this.defaults.headers);

        this.hookManager = new HookManager();
        this.transport = transport ?? new FetchTransport();

        markInstanceof(this, CLIENT_INSTANCE);
    }

    // ---------------------------------------------------------------------------------

    /**
     * Return the current configuration as client options: the defaults,
     * the current headers and the transport. Passing the result to a client
     * constructor creates a client that is configured the same way.
     *
     * The options and headers are copies: arrays and plain objects among the
     * defaults (e.g. transform, responseTransform, params, query, a proxy
     * options object) are copied one level deep, so changing them on either
     * client does not affect the other. Functions, signals, the transport
     * and other class instances are the same instances.
     * Hooks are not part of it.
     */
    public toOptions(): ClientOptions {
        const output : Record<string, any> = {};
        const keys = Object.keys(this.defaults) as (keyof Omit<ClientOptions, 'transport'>)[];

        for (const key of keys) {
            // a bearer token is a per-request option, never a default
            // (also when one was assigned untyped).
            if ((key as string) !== 'bearerToken') {
                output[key] = copyShallow(this.defaults[key]);
            }
        }

        return {
            ...output,
            headers: new Headers(this.headers),
            transport: this.transport,
        };
    }

    // ---------------------------------------------------------------------------------

    /**
     * Return base url
     *
     * @return string
     */
    public getBaseURL(): string | undefined {
        return this.defaults.baseURL;
    }

    /**
     * Overwrite existing base url.
     *
     * @param url
     */
    public setBaseURL(url: string) {
        this.defaults.baseURL = url;

        return this;
    }

    // ---------------------------------------------------------------------------------

    /**
     * Set a header for all upcoming requests.
     *
     * @param key
     * @param value
     */
    public setHeader(key: string, value: any) {
        this.headers.set(key, value);

        return this;
    }

    /**
     * Get a header for all upcoming requests.
     *
     * @param key
     */
    public getHeader(key: string) {
        return this.headers.get(key);
    }

    /**
     * Unset a specific for all upcoming requests.
     *
     * @param key
     */
    public unsetHeader(key: string) {
        if (this.headers.has(key)) {
            this.headers.delete(key);
        }

        return this;
    }

    /**
     * Unset all defined headers for the upcoming requests.
     */
    public unsetHeaders() {
        this.headers.forEach((_value, key) => {
            this.headers.delete(key);
        });

        return this;
    }

    // ---------------------------------------------------------------------------------

    /**
     * Set an authorization header (basic, api-key, bearer).
     *
     * @param options
     */
    public setAuthorizationHeader(options: AuthorizationHeader) {
        this.setHeader(HeaderName.AUTHORIZATION, stringifyAuthorizationHeader(options));

        return this;
    }

    /**
     * Get authorization header.
     */
    public getAuthorizationHeader() {
        const header = this.getHeader(HeaderName.AUTHORIZATION);

        if (header !== null) {
            return header;
        }

        return undefined;
    }

    /**
     * Unset an authorization header.
     */
    public unsetAuthorizationHeader() {
        this.unsetHeader(HeaderName.AUTHORIZATION);

        return this;
    }

    // ---------------------------------------------------------------------------------

    /**
     * Make a custom request.
     *
     * @param config
     */
    public async request<
        T = any,
        RT extends `${ResponseType}` = `${ResponseType.JSON}`,
        R = Response<ResponseData<RT, T>>,
    >(config: RequestOptions<RT>): Promise<R> {
        let options = resolveRequestOptions<RT>({
            defaults: this.defaults as RequestBaseOptions<RT>,
            headers: this.headers,
            config,
        });

        options = await this.hookManager.triggerReqHook(
            options,
        ) as RequestOptions<RT>;

        if (options.transform) {
            const transformers = Array.isArray(options.transform) ?
                options.transform :
                [options.transform];

            for (const transformer of transformers) {
                options.body = transformer(
                    options.body,
                    options.headers as Headers,
                );
            }
        }

        const handleError = async (
            step: 'request' | 'response',
            ctx: ClientErrorCreateContext,
        ) : Promise<R> => {
            const error = createClientError(ctx);

            if (Error.captureStackTrace) {
                Error.captureStackTrace(error, this.request);
            }

            // The hook manager owns the recover-or-rethrow decision: it returns
            // a classified recovery (or throws the error when nothing recovers).
            let recovery : HookErrorRecovery;

            try {
                recovery = await this.hookManager.triggerErrorHook(
                    step === 'request' ? HookName.REQUEST_ERROR : HookName.RESPONSE_ERROR,
                    error,
                );
            } catch (e) {
                // Hooks saw the full error; the error that leaves the client
                // goes through errorTransform. A throwing transform leaves it
                // untransformed.
                if (!isClientError(e) || !options.errorTransform) {
                    throw e;
                }

                let output : unknown;

                try {
                    output = options.errorTransform(e);
                } catch {
                    throw e;
                }

                throw output;
            }

            if (recovery.type === 'response') {
                return recovery.response as R;
            }

            return this.request(recovery.options);
        };

        let response : Response<ResponseData<RT, T>>;
        let signals : RequestSignals = {};

        try {
            if (!isRequestPayloadSupported(options.method)) {
                delete options.body;
            }

            // Strip the pipeline-only options; the remainder (url, proxy, the
            // upload listener and the merged fetch init) is the flattened
            // TransportRequest.
            const {
                baseURL,
                responseType,
                responseTransform,
                params,
                query,
                transform,
                timeout,
                signal,
                errorTransform,
                bearerToken,
                [BEARER_TOKEN_HEADERS]: bearerTokenHeaders,
                ...transportRequest
            } = options as RequestOptions<RT> & { [BEARER_TOKEN_HEADERS]?: Record<string, string> };

            signals = resolveRequestSignals({ signal, timeout });

            if (signals.signal) {
                signals.signal.throwIfAborted();
            }

            response = await this.transport.dispatch({
                ...transportRequest,
                ...(signals.signal ? { signal: signals.signal } : {}),
            } as TransportRequest);
        } catch (e: any) {
            const abort = resolveRequestAbort(e, signals);

            return handleError('request', {
                request: options,
                error: abort ? abort.error : toError(e),
                code: abort ? abort.code : undefined,
            });
        }

        try {
            response = await decodeResponse<T, RT>(response, options);
        } catch (e: any) {
            const abort = resolveRequestAbort(e, signals);

            if (abort) {
                return handleError('request', {
                    request: options,
                    error: abort.error,
                    code: abort.code,
                });
            }

            const error = toError(e);

            if (
                !error ||
                (error.name !== 'AbortError' && error.name !== 'TimeoutError')
            ) {
                throw e;
            }

            return handleError('request', {
                request: options,
                error,
            });
        }

        if (
            response.status >= 400 &&
            response.status < 600
        ) {
            return handleError('response', {
                response,
                request: options,
            });
        }

        return await this.hookManager.triggerResHook(response) as R;
    }

    // ---------------------------------------------------------------------------------

    /**
     * Request a resource with the GET method.
     *
     * @param url
     * @param config
     */
    public get<
        T = any,
        RT extends `${ResponseType}` = `${ResponseType.JSON}`,
        R = Response<ResponseData<RT, T>>,
    >(url: string, config?: RequestBaseOptions<RT>): Promise<R> {
        return this.request({
            ...(config || {}),
            method: MethodName.GET,
            url,
        });
    }

    // ---------------------------------------------------------------------------------

    /**
     * Delete a resource with the DELETE method.
     * A body set in the config is sent.
     *
     * @param url
     * @param config
     */
    public delete<
        T = any,
        RT extends `${ResponseType}` = `${ResponseType.JSON}`,
        R = Response<ResponseData<RT, T>>,
    >(url: string, config?: RequestBaseOptions<RT>): Promise<R> {
        return this.request({
            ...(config || {}),
            method: MethodName.DELETE,
            url,
        });
    }

    // ---------------------------------------------------------------------------------

    /**
     * Make a verification resource with the HEAD method.
     *
     * @param url
     * @param config
     */
    public head<
        T = any,
        RT extends `${ResponseType}` = `${ResponseType.JSON}`,
        R = Response<ResponseData<RT, T>>,
    >(url: string, config?: RequestBaseOptions<RT>): Promise<R> {
        return this.request({
            ...(config || {}),
            method: MethodName.HEAD,
            url,
        });
    }

    // ---------------------------------------------------------------------------------

    /**
     * Create a resource with the POST method.
     *
     * @param url
     * @param body
     * @param config
     */
    public post<
        T = any,
        RT extends `${ResponseType}` = `${ResponseType.JSON}`,
        R = Response<ResponseData<RT, T>>,
    >(url: string, body?: any, config?: RequestBaseOptions<RT>): Promise<R> {
        return this.request({
            ...(config || {}),
            method: MethodName.POST,
            url,
            body,
        });
    }

    // ---------------------------------------------------------------------------------

    /**
     * Update a resource with the PUT method.
     *
     * @param url
     * @param body
     * @param config
     */
    public put<
        T = any,
        RT extends `${ResponseType}` = `${ResponseType.JSON}`,
        R = Response<ResponseData<RT, T>>,
    >(url: string, body?: any, config?: RequestBaseOptions<RT>): Promise<R> {
        return this.request({
            ...(config || {}),
            method: MethodName.PUT,
            url,
            body,
        });
    }

    // ---------------------------------------------------------------------------------

    /**
     * Update a resource with the PATCH method.
     *
     * @param url
     * @param body
     * @param config
     */
    public patch<
        T = any,
        RT extends `${ResponseType}` = `${ResponseType.JSON}`,
        R = Response<ResponseData<RT, T>>,
    >(url: string, body?: any, config?: RequestBaseOptions<RT>): Promise<R> {
        return this.request({
            ...(config || {}),
            method: MethodName.PATCH,
            url,
            body,
        });
    }

    //---------------------------------------------------------------------------------

    /**
     * Register a hook fn.
     *
     * @param name
     * @param fn
     */

    on(
        name: `${HookName.REQUEST}`,
        fn: HookReqFn
    ) : number;

    on(
        name: `${HookName.RESPONSE}`,
        fn: HookResFn
    ) : number;

    on(
        name: `${HookName.RESPONSE_ERROR}` | `${HookName.REQUEST_ERROR}`,
        fn: HookErrorFn
    ) : number;

    on(name: `${HookName}`, fn: HookFn) : number {
        return this.hookManager.addListener(name, fn);
    }

    /**
     * Remove single or specific hook fn(s).
     *
     * @param name
     * @param fn
     */
    off(name: `${HookName}`, fn?: HookFn | number) : this {
        if (typeof fn === 'undefined') {
            this.hookManager.removeListeners(name);

            return this;
        }

        this.hookManager.removeListener(name, fn);

        return this;
    }
}

/**
 * Copy an array or a plain object one level deep; leave any other value
 * (primitives, functions, class instances) as it is.
 */
function copyShallow<T>(input: T) : T {
    if (Array.isArray(input)) {
        return [...input] as T;
    }

    if (typeof input === 'object' && input !== null) {
        const prototype = Object.getPrototypeOf(input);

        if (prototype === Object.prototype || prototype === null) {
            return { ...input };
        }
    }

    return input;
}
