/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

/**
 * The request options key under which a bearer token hook records the
 * headers it set (Authorization and the extra headers, name to value), so
 * a retry of those options (an error hook returning `error.request`) is
 * decided again: a fresh token is resolved, and a retry to a foreign
 * origin carries none of them. Stripped before the transport.
 */
export const BEARER_TOKEN_HEADERS = Symbol.for('hapic/BearerTokenHeaders');
