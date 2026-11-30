/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

/**
 * The request options key under which a bearer token hook records the
 * Authorization value it set, so a retry of those options (an error hook
 * returning `error.request`) gets a freshly resolved token instead of
 * keeping the old one as the request's own header. Stripped before the
 * transport.
 */
export const BEARER_TOKEN_HEADER = Symbol.for('hapic/BearerTokenHeader');
