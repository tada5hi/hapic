/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type {
    TokenAuthorizationCodeGrantParameters,
    TokenBaseOptions,
    TokenDeviceCodeGrantParameters,
    TokenGrantParameters,
    TokenGrantResponse,
    TokenPasswordGrantParameters,
    TokenRefreshTokenGrantParameters,
} from '../../../../src';
import { TokenAPI } from '../../../../src';

describe('src/domains/token (override types)', () => {
    it('should let a subclass override the grant methods without type arguments', () => {
        // A subclass overriding grant methods without type arguments, as
        // Authup's OAuth2TokenAPI does, must keep compiling (declared inside the
        // test, so the typecheck reports an override error as a failed test).
        class CustomTokenAPI extends TokenAPI {
            override async create(
                parameters: TokenGrantParameters,
                options: TokenBaseOptions = {},
            ): Promise<TokenGrantResponse> {
                return super.create(parameters, options);
            }

            override async createWithPassword(
                parameters: Omit<TokenPasswordGrantParameters, 'grant_type'>,
                options: TokenBaseOptions = {},
            ): Promise<TokenGrantResponse> {
                return super.createWithPassword(parameters, options);
            }

            override async createWithDeviceCode(
                parameters: Omit<TokenDeviceCodeGrantParameters & { realm_name?: string }, 'grant_type'>,
                options?: TokenBaseOptions,
            ): Promise<TokenGrantResponse> {
                return this.create({
                    grant_type: 'urn:ietf:params:oauth:grant-type:device_code',
                    ...parameters,
                }, options);
            }

            override async createWithAuthorizationCode(
                parameters: Omit<TokenAuthorizationCodeGrantParameters, 'grant_type'>,
                options: TokenBaseOptions = {},
            ): Promise<TokenGrantResponse> {
                return super.createWithAuthorizationCode(parameters, options);
            }

            override async createWithRefreshToken(
                parameters: Omit<TokenRefreshTokenGrantParameters, 'grant_type'>,
                options?: TokenBaseOptions,
            ): Promise<TokenGrantResponse> {
                return super.createWithRefreshToken(parameters, options);
            }
        }

        const api = new CustomTokenAPI();

        expectTypeOf(api.create).returns.resolves.toEqualTypeOf<TokenGrantResponse>();
        expectTypeOf(api.createWithPassword).returns.resolves.toEqualTypeOf<TokenGrantResponse>();
        expectTypeOf(api.createWithDeviceCode).returns.resolves.toEqualTypeOf<TokenGrantResponse>();
    });

    it('should resolve the base grant methods with TokenGrantResponse', () => {
        const api = new TokenAPI();

        expectTypeOf(api.createWithClientCredentials).returns.resolves.toEqualTypeOf<TokenGrantResponse>();
        expectTypeOf(api.createWithRobotCredentials).returns.resolves.toEqualTypeOf<TokenGrantResponse>();
        expectTypeOf(api.createWithTokenExchange).returns.resolves.toEqualTypeOf<TokenGrantResponse>();
    });
});
