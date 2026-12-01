/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

const POST_IDS = /("publicaly_available_post_id"\s*:\s*\[)([^\]]*)(\])/g;

const TOKEN = /"(?:[^"\\]|\\.)*"|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g;

/**
 * Parse the publish status answer with the post ids as strings: TikTok sends
 * them as JSON numbers above 2^53, which `JSON.parse` would round. A number in
 * the id array is quoted before parsing, a string is kept. Undefined for a text
 * that is no JSON.
 *
 * @param text
 */
export function parseStatusAnswer(text: string): unknown {
    const quoted = text.replace(
        POST_IDS,
        (_match, start: string, ids: string, end: string) => start +
            ids.replace(TOKEN, (token) => (token.startsWith('"') ? token : `"${token}"`)) +
            end,
    );

    try {
        return JSON.parse(quoted);
    } catch {
        return undefined;
    }
}
