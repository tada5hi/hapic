/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import { createClient } from './instance';

export * from './config';
export * from './constants';
export * from './domains';
export * from './error';
export * from './instance';
export * from './module';
export * from './oauth2';
export * from './utils/chunk';
export * from './utils/types';

const client = createClient();
export default client;
