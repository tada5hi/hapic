/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import { TiktokError, TiktokErrorCode } from '../error';

/**
 * Resolve the client key: TikTok's name of the OAuth client id.
 *
 * @throws TiktokError
 * @param values
 */
export function resolveClientKey(...values: unknown[]): string {
    for (const value of values) {
        if (typeof value === 'string' && value.length > 0) {
            return value;
        }
    }

    throw new TiktokError({
        code: TiktokErrorCode.CLIENT_KEY_MISSING,
        message: 'The oauth2 option clientId (the TikTok client key) is required.',
    });
}

/**
 * Join scopes with commas, as TikTok expects them.
 *
 * @param scope
 */
export function joinScope(scope?: unknown): string | undefined {
    if (Array.isArray(scope)) {
        return scope.filter((item) => typeof item === 'string' && item.length > 0).join(',') || undefined;
    }

    return typeof scope === 'string' && scope.length > 0 ? scope : undefined;
}
