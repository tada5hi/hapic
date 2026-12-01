/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import { MethodName } from 'hapic';
import { BaseAPI } from '../base';
import type { RequestCallOptions } from '../types';
import type { ContainerStatusAnswer, ReelContainerInput } from './types';

export class ContainerAPI extends BaseAPI {
    /**
     * Create a Reel container (POST <user>/media).
     *
     * @throws Error
     * @param userId
     * @param input
     * @param options
     */
    async createReel(
        userId: string,
        input: ReelContainerInput,
        options: RequestCallOptions = {},
    ): Promise<{ id: string }> {
        const response = await this.call<{ id: string }>({
            ...this.withCallOptions(options),
            method: MethodName.POST,
            url: this.path(userId, 'media'),
            body: { ...input, media_type: 'REELS' },
        });

        return response.data as { id: string };
    }

    /**
     * Read the processing status of a container (GET <container>?fields=status_code).
     *
     * @throws Error
     * @param containerId
     * @param options
     */
    async getStatus(
        containerId: string,
        options: RequestCallOptions = {},
    ): Promise<ContainerStatusAnswer> {
        const response = await this.call<ContainerStatusAnswer>({
            ...this.withCallOptions(options),
            method: MethodName.GET,
            url: this.path(containerId),
            params: { fields: 'status_code' },
        });

        return response.data as ContainerStatusAnswer;
    }
}
