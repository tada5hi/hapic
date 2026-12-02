# Change Log

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

# [2.3.0](https://github.com/Tada5hi/hapic/compare/v2.2.0...v2.3.0) (2023-08-31)


### Bug Fixes

* **deps:** bump ebec from 1.1.0 to 1.1.1 ([#383](https://github.com/Tada5hi/hapic/issues/383)) ([9cd059e](https://github.com/Tada5hi/hapic/commit/9cd059ec0838d0e696314ae8dd191ea046d9905a))
* **deps:** bump node-fetch-native from 1.2.0 to 1.4.0 ([#390](https://github.com/Tada5hi/hapic/issues/390)) ([6e57356](https://github.com/Tada5hi/hapic/commit/6e57356d7693a7e174b092c49449c1eaf58a9f14))
* **deps:** bump ufo from 1.1.2 to 1.3.0 ([#385](https://github.com/Tada5hi/hapic/issues/385)) ([383850e](https://github.com/Tada5hi/hapic/commit/383850e28a24a1bbe20bf823679c3ae353ea95a5))


### Features

* safer instanceof check for maybe undefined values ([321c88b](https://github.com/Tada5hi/hapic/commit/321c88b4d20f49642da94d3e2ac5d640ff1ee532))





# [2.2.0](https://github.com/Tada5hi/hapic/compare/v2.1.1...v2.2.0) (2023-07-11)


### Features

* better formating for request-options on error ([bc7f41a](https://github.com/Tada5hi/hapic/commit/bc7f41a8d06de6f7d6bb682077a0c937c4bed7e7))





# [2.0.0](https://github.com/Tada5hi/hapic/compare/v2.0.0-alpha.11...v2.0.0) (2023-06-12)


### Bug Fixes

* **deps:** bump node-fetch-native from 1.1.1 to 1.2.0 ([#309](https://github.com/Tada5hi/hapic/issues/309)) ([05e33dc](https://github.com/Tada5hi/hapic/commit/05e33dc9273ff9597f43013906abd96b099314c5))





# [2.0.0-alpha.11](https://github.com/Tada5hi/hapic/compare/v2.0.0-alpha.10...v2.0.0-alpha.11) (2023-06-03)


### Bug Fixes

* delete content-type for form-data request ([e247546](https://github.com/Tada5hi/hapic/commit/e24754697fd07848ed0dd03ed9e226c1ead3fe9c))
* **deps:** bump ebec from 1.0.0 to 1.1.0 ([#301](https://github.com/Tada5hi/hapic/issues/301)) ([3fe4a35](https://github.com/Tada5hi/hapic/commit/3fe4a35e911a763734e59ef84c721151d773e3d2))





# [2.0.0-alpha.10](https://github.com/Tada5hi/hapic/compare/v2.0.0-alpha.9...v2.0.0-alpha.10) (2023-05-26)


### Bug Fixes

* **deps:** bump node-fetch-native from 1.1.0 to 1.1.1 ([#297](https://github.com/Tada5hi/hapic/issues/297)) ([9fa4a15](https://github.com/Tada5hi/hapic/commit/9fa4a15a31f428875cf06100fee8fb6989b95f01))
* **deps:** bump ufo from 1.1.1 to 1.1.2 ([#268](https://github.com/Tada5hi/hapic/issues/268)) ([646cb82](https://github.com/Tada5hi/hapic/commit/646cb82d1850dfb0f8cb978858e3ff35b166f971))


### Features

* add header utility methods + set readable-stream to any ([856ecea](https://github.com/Tada5hi/hapic/commit/856ecea43a6bbd339770ef4b5a1b79ca95ac1e37))





# [2.0.0-alpha.9](https://github.com/Tada5hi/hapic/compare/v2.0.0-alpha.8...v2.0.0-alpha.9) (2023-04-21)


### Features

* refactored, simplified and enhanced hook management/interaction ([71f68b6](https://github.com/Tada5hi/hapic/commit/71f68b60eca9aa8826fff8058f3a43a3c9d663b3))





# [2.0.0-alpha.8](https://github.com/Tada5hi/hapic/compare/v2.0.0-alpha.7...v2.0.0-alpha.8) (2023-04-18)


### Bug Fixes

* imports for type check ([75ba0de](https://github.com/Tada5hi/hapic/commit/75ba0def0c83bc037b4d0496775e3ceb13fab9b7))





# [2.0.0-alpha.7](https://github.com/Tada5hi/hapic/compare/v2.0.0-alpha.6...v2.0.0-alpha.7) (2023-04-18)


### Bug Fixes

* default request transformer for patch, put & post ([06525b8](https://github.com/Tada5hi/hapic/commit/06525b8918c8583a8cd23d66c4fd199f4c60f0b6))





# [2.0.0-alpha.6](https://github.com/Tada5hi/hapic/compare/v2.0.0-alpha.5...v2.0.0-alpha.6) (2023-04-18)


### Bug Fixes

* context assignment & target build version ([900ff2a](https://github.com/Tada5hi/hapic/commit/900ff2aab2879af21a36042f8cde50dee0eae72d))





# [2.0.0-alpha.5](https://github.com/Tada5hi/hapic/compare/v2.0.0-alpha.4...v2.0.0-alpha.5) (2023-04-18)


### Bug Fixes

* add request options typing for nodejs http(s) agent ([e56ab20](https://github.com/Tada5hi/hapic/commit/e56ab203985d88120925872a77f4935407103ecf))





# [2.0.0-alpha.4](https://github.com/Tada5hi/hapic/compare/v2.0.0-alpha.3...v2.0.0-alpha.4) (2023-04-18)


### Bug Fixes

* build temp output for non return on response hooks ([ec61e65](https://github.com/Tada5hi/hapic/commit/ec61e6576c1f01f46734aff8bf6070f3160a2973))
* throw last error of error hook chain ([31e740e](https://github.com/Tada5hi/hapic/commit/31e740e5837953824125a11717a6e4536e0b1c60))


### Features

* replaced interceptors with hook aproach ([27b3e24](https://github.com/Tada5hi/hapic/commit/27b3e2439a52ef35a4afcd40bd57dad95023f227))





# [2.0.0-alpha.3](https://github.com/Tada5hi/hapic/compare/v2.0.0-alpha.2...v2.0.0-alpha.3) (2023-04-16)


### Features

* implemented fetch client ([e036df0](https://github.com/Tada5hi/hapic/commit/e036df09a002e38025aa8fcf81cbe883244e2ba2))





# [2.0.0-alpha.2](https://github.com/Tada5hi/hapic/compare/v2.0.0-alpha.1...v2.0.0-alpha.2) (2023-04-08)


### Features

* better naming for driver error utility helpers ([a0ed089](https://github.com/Tada5hi/hapic/commit/a0ed0891c969b0221a7047ca2bb2771fe9e1ad15))





# [2.0.0-alpha.1](https://github.com/Tada5hi/hapic/compare/v2.0.0-alpha.0...v2.0.0-alpha.1) (2023-04-08)


### Features

* add status code verifier for request error ([1629426](https://github.com/Tada5hi/hapic/commit/16294262c50405f8bf7b796a4d3121524c868ee2))





# [2.0.0-alpha.0](https://github.com/Tada5hi/hapic/compare/v1.6.1...v2.0.0-alpha.0) (2023-04-07)


### Bug Fixes

* enhance public domain api(s) + added tests ([9aeb35a](https://github.com/Tada5hi/hapic/commit/9aeb35ac62e7e2c36aa5835e402ee42abe2e930a))


### Features

* allow overriding client config after initialisation ([b117f22](https://github.com/Tada5hi/hapic/commit/b117f22239e33791ee506c392b57956a4c018c5b))
* refactor oauth2 module and domain apis ([c23a479](https://github.com/Tada5hi/hapic/commit/c23a479c1e295e72f4e002a6edd71eea326d0b6d))
* refactored types ([e66ada1](https://github.com/Tada5hi/hapic/commit/e66ada1a53cec23ffa5058817d789737e57190cf))
* verify client by instance and symbol check ([ece1626](https://github.com/Tada5hi/hapic/commit/ece1626dd83bf9bb01b7fb316b52f3bf71cc0f72))


### BREAKING CHANGES

* public api changed
* public api rewritten





# [1.6.0](https://github.com/Tada5hi/hapic/compare/v1.5.0...v1.6.0) (2023-04-03)


### Bug Fixes

* assume non string type for parse auth header ([dd8cb6d](https://github.com/Tada5hi/hapic/commit/dd8cb6db3a3e529d751c448cf3845fe62d310fcf))


### Features

* support providing client driver instance & config as client config ([e15acf9](https://github.com/Tada5hi/hapic/commit/e15acf9051e698f30f74a9aaf0276f85df2369d2))





# [1.4.0](https://github.com/Tada5hi/hapic/compare/v1.3.0...v1.4.0) (2023-03-22)


### Bug Fixes

* **deps:** bump smob & ebec to v1.x ([1b94aba](https://github.com/Tada5hi/hapic/commit/1b94aba02ab9017039b9fcccb897820e0744302f))


### Features

* individual singleton management per package + nullable client constructor argument ([5af2f0c](https://github.com/Tada5hi/hapic/commit/5af2f0cf87808f515044cda8be9c3c038ced7734))





# [1.3.0](https://github.com/Tada5hi/hapic/compare/v1.2.1...v1.3.0) (2023-03-17)


### Features

* create and expose client as default export ([b22db43](https://github.com/Tada5hi/hapic/commit/b22db436bc6ae805019050b6031331787b597f94))
* **harbor:** expose hapic api + custom create-,set,use-client utilities ([5b67b30](https://github.com/Tada5hi/hapic/commit/5b67b30a4f463ec195250d4cdbd3cd8bfa68bb4b))
* refactored config handling ([0067c44](https://github.com/Tada5hi/hapic/commit/0067c441ab07a24e502d88b9e98347025986dc5f))





## [3.4.0](https://github.com/tada5hi/hapic/compare/client-v3.3.0...client-v3.4.0) (2026-12-02)


### Features

* move redactClientError of the platform clients into hapic ([#1160](https://github.com/tada5hi/hapic/issues/1160)) ([bdbdcf1](https://github.com/tada5hi/hapic/commit/bdbdcf19fc856417696ffbef74647176bb00bd90))

## [3.3.0](https://github.com/tada5hi/hapic/compare/client-v3.2.1...client-v3.3.0) (2026-12-01)


### Features

* add a bearer token hook and BaseAPI.call, extend oauth2 for provider tokens ([#1152](https://github.com/tada5hi/hapic/issues/1152)) ([bddb22e](https://github.com/tada5hi/hapic/commit/bddb22e61f16f69c4419b4a30660f16becd136e2))
* let stripClientError keep the cause ([ccbf993](https://github.com/tada5hi/hapic/commit/ccbf993144cee9c40be695b8405692ea186bde33)), closes [#1148](https://github.com/tada5hi/hapic/issues/1148)

## [3.2.1](https://github.com/tada5hi/hapic/compare/client-v3.2.0...client-v3.2.1) (2026-11-24)


### Bug Fixes

* replace errors option with keepRequestOnError and keepCauseOnError ([488d262](https://github.com/tada5hi/hapic/commit/488d2623fcec4664699071a4282ebc20817d3d25))

## [3.2.0](https://github.com/tada5hi/hapic/compare/client-v3.1.0...client-v3.2.0) (2026-11-24)


### Features

* token exchange, upload progress, errors without credentials and transport fixes ([#1144](https://github.com/tada5hi/hapic/issues/1144)) ([8167eb5](https://github.com/tada5hi/hapic/commit/8167eb5fdd3dafcbd4aa68965c9d8c0a95bc43cb))

## [3.1.0](https://github.com/tada5hi/hapic/compare/client-v3.0.2...client-v3.1.0) (2026-11-13)


### Features

* **client:** add a request timeout and a timeout error code ([#1121](https://github.com/tada5hi/hapic/issues/1121)) ([87e437c](https://github.com/tada5hi/hapic/commit/87e437c174191e9ce880d2566495a3cfeddd06aa))
* **client:** add parseEventStream to read server-sent events ([#1103](https://github.com/tada5hi/hapic/issues/1103)) ([b770f5d](https://github.com/tada5hi/hapic/commit/b770f5dc4205a12bab7134f688ce9db06ebf3c24))
* **client:** add toOptions to export the client configuration ([e043bf1](https://github.com/tada5hi/hapic/commit/e043bf1451ada365b81bd71528d247cf92f90bc0))
* share one domain api base across service clients ([#1115](https://github.com/tada5hi/hapic/issues/1115)) ([90b8221](https://github.com/tada5hi/hapic/commit/90b82219c49c5451df9cd9f76e84ce47b8df4e9d))


### Bug Fixes

* **client:** apply responseTransform and split request() into resolve and decode stages ([#1113](https://github.com/tada5hi/hapic/issues/1113)) ([8da9000](https://github.com/tada5hi/hapic/commit/8da900065cd31c8232e39da0a5bd4815076031ac))
* resolve pre-release audit findings in client, harbor, vault and oauth2 ([#1122](https://github.com/tada5hi/hapic/issues/1122)) ([cea84c2](https://github.com/tada5hi/hapic/commit/cea84c2cc49cc9a9a3a7865c9b83eb8f686b78cb))

## [3.0.2](https://github.com/tada5hi/hapic/compare/client-v3.0.1...client-v3.0.2) (2026-08-18)


### Bug Fixes

* **deps:** bump dependencies to latest versions ([#1069](https://github.com/tada5hi/hapic/issues/1069)) ([46ddefa](https://github.com/tada5hi/hapic/commit/46ddefa4981283f2d6cfa3f389e000c032f7e544))
* **deps:** bump the minorandpatch group across 1 directory with 9 updates ([#1061](https://github.com/tada5hi/hapic/issues/1061)) ([3f436db](https://github.com/tada5hi/hapic/commit/3f436db119cc0effdf4b8bf78d07bfcb14d22a8e))

## [3.0.1](https://github.com/tada5hi/hapic/compare/client-v3.0.0...client-v3.0.1) (2026-06-21)


### Bug Fixes

* **client:** bind fetch to the global object to avoid 'Illegal invocation' in browsers ([#1046](https://github.com/tada5hi/hapic/issues/1046)) ([289cb4d](https://github.com/tada5hi/hapic/commit/289cb4decfa8727255fbcb2531f37aaf7aa3749a)), closes [#1045](https://github.com/tada5hi/hapic/issues/1045)

## [3.0.0](https://github.com/tada5hi/hapic/compare/client-v2.8.2...client-v3.0.0) (2026-06-20)


### ⚠ BREAKING CHANGES

* packages are ESM-only (no CommonJS build); require() is no longer supported and the minimum supported Node.js version is 22.
* **client:** cross-realm identity moved from a single `@instanceof` symbol to a non-writable `symbol[]` marker chain.
    - Subclasses must register identity with `markInstanceof(this, Symbol.for(...))`
      in the constructor; a `readonly '@instanceof' = Symbol.for(...)` class field now
      throws `TypeError: Cannot redefine property: @instanceof`.
    - `error.code` is always a string (`'HTTP_RESPONSE_ERROR'` for HTTP errors,
      previously `undefined`); `error.name` is the subclass name.
    - Marker `Symbol.for(...)` keys are now namespaced.

### Features

* **client:** consolidate header container dispatch into HeaderStore ([#1043](https://github.com/tada5hi/hapic/issues/1043)) ([0f72985](https://github.com/tada5hi/hapic/commit/0f72985dbd346a33be6ab3a76f58671a1ed304ce))
* **client:** consolidate singleton instance registry into createClientRegistry factory ([#1039](https://github.com/tada5hi/hapic/issues/1039)) ([b7b094f](https://github.com/tada5hi/hapic/commit/b7b094f0413c04ceccc73c5b575fe605a1d118f4))
* **client:** injectable transport seam + MemoryTransport test double ([#1028](https://github.com/tada5hi/hapic/issues/1028)) ([7c2b466](https://github.com/tada5hi/hapic/commit/7c2b466998f8a122426c767e97e052c14dbe911a))
* **client:** introduce IClient interface as the client type reference ([#1040](https://github.com/tada5hi/hapic/issues/1040)) ([2363c13](https://github.com/tada5hi/hapic/commit/2363c139f647d97227f73a19a1844922a8aacbef))
* **client:** rebuild error handling on @ebec/core with marker-chain instanceof ([#1029](https://github.com/tada5hi/hapic/issues/1029)) ([9fb3099](https://github.com/tada5hi/hapic/commit/9fb3099fc5478b751032d468072e46dc9d37d929))
* **client:** share connection-string parsing and own hook recovery ([#1044](https://github.com/tada5hi/hapic/issues/1044)) ([ad132c8](https://github.com/tada5hi/hapic/commit/ad132c86cc13a429ae8995944970e323e0dfda50))
* modernize toolchain to eslint v10, tsdown & vitest ([#1041](https://github.com/tada5hi/hapic/issues/1041)) ([eddcfb6](https://github.com/tada5hi/hapic/commit/eddcfb66aeece17f1dcd76212d7a9fe7553b1ebe))

## [2.8.2](https://github.com/tada5hi/hapic/compare/client-v2.8.1...client-v2.8.2) (2026-02-25)


### Bug Fixes

* **deps:** bump the minorandpatch group across 1 directory with 8 updates ([#993](https://github.com/tada5hi/hapic/issues/993)) ([b61a400](https://github.com/tada5hi/hapic/commit/b61a40068b9da5bf63fda6653e8ab4aeb1b43ef0))

## [2.8.1](https://github.com/tada5hi/hapic/compare/client-v2.8.0...client-v2.8.1) (2026-01-05)


### Bug Fixes

* **deps:** bump the minorandpatch group across 1 directory with 13 updates ([#976](https://github.com/tada5hi/hapic/issues/976)) ([2d4ecee](https://github.com/tada5hi/hapic/commit/2d4eceef0295ddc64aa5c32382b4f69f1a27be2e))

## [2.8.0](https://github.com/tada5hi/hapic/compare/client-v2.7.0...client-v2.8.0) (2025-06-30)


### Features

* add bigint support for query parameters ([#938](https://github.com/tada5hi/hapic/issues/938)) ([3b4325f](https://github.com/tada5hi/hapic/commit/3b4325f0871326de87855405d3513dae766abd34))

## [2.7.0](https://github.com/tada5hi/hapic/compare/client-v2.6.0...client-v2.7.0) (2025-06-26)


### Features

* enhance error handling & fixed error suites ([#936](https://github.com/tada5hi/hapic/issues/936)) ([95151d5](https://github.com/tada5hi/hapic/commit/95151d5fcf749849ca80ec1838724c23ef690e54))

## [2.6.0](https://github.com/tada5hi/hapic/compare/client-v2.5.3...client-v2.6.0) (2025-05-13)


### Features

* enable proxy by default & export createProxy config ([805ea7c](https://github.com/tada5hi/hapic/commit/805ea7c05213918dda5ac73bc6255c377efab3f5))


### Bug Fixes

* **deps:** bump the minorandpatch group across 1 directory with 8 updates ([#922](https://github.com/tada5hi/hapic/issues/922)) ([e6ad720](https://github.com/tada5hi/hapic/commit/e6ad72050aaa5abf405d601db3f0529a8b7a56cb))

## [2.5.3](https://github.com/tada5hi/hapic/compare/client-v2.5.2...client-v2.5.3) (2025-03-31)


### Bug Fixes

* **deps:** bump the minorandpatch group with 14 updates ([#912](https://github.com/tada5hi/hapic/issues/912)) ([3237970](https://github.com/tada5hi/hapic/commit/3237970bd967c4e14fdf968cb65dff245e612a40))

## [2.5.2](https://github.com/tada5hi/hapic/compare/client-v2.5.1...client-v2.5.2) (2024-11-18)


### Bug Fixes

* **deps:** bump ufo from 1.5.3 to 1.5.4 ([#697](https://github.com/tada5hi/hapic/issues/697)) ([57a2000](https://github.com/tada5hi/hapic/commit/57a2000a6a780235f2451727b12e2322825f5b2a))

## [2.5.1](https://github.com/tada5hi/hapic/compare/client-v2.5.0...client-v2.5.1) (2024-03-27)


### Bug Fixes

* **deps:** bump node-fetch-native from 1.6.1 to 1.6.2 ([#537](https://github.com/tada5hi/hapic/issues/537)) ([2f1dbc1](https://github.com/tada5hi/hapic/commit/2f1dbc1feeeb9199fa77f4486ae71e45696aea47))
* **deps:** bump node-fetch-native from 1.6.2 to 1.6.4 ([#558](https://github.com/tada5hi/hapic/issues/558)) ([7b14c9d](https://github.com/tada5hi/hapic/commit/7b14c9d9d985a84d2d5681f5aebe74a7e39da145))
* **deps:** bump ufo from 1.3.2 to 1.4.0 ([#536](https://github.com/tada5hi/hapic/issues/536)) ([088a919](https://github.com/tada5hi/hapic/commit/088a919eefbc18bac937ffbaeb78a76d7faf093c))
* **deps:** bump ufo from 1.4.0 to 1.5.3 ([#556](https://github.com/tada5hi/hapic/issues/556)) ([fc59a6d](https://github.com/tada5hi/hapic/commit/fc59a6d46abab5350f35245c4c466157ef2eb32f))

## [2.5.0](https://github.com/tada5hi/hapic/compare/client-v2.4.0...client-v2.5.0) (2024-01-08)


### Features

* activate/deactivate proxy usage by option ([94a67ea](https://github.com/tada5hi/hapic/commit/94a67ea5062503ffb9c4a6ffd44bbcece7e1e103))
* built-in proxy support ([5097ddb](https://github.com/tada5hi/hapic/commit/5097ddb0d4e05965c0a8ef9dff8a81d770503049))


### Bug Fixes

* **deps:** bump node-fetch-native from 1.4.1 to 1.6.1 ([#483](https://github.com/tada5hi/hapic/issues/483)) ([6a0a962](https://github.com/tada5hi/hapic/commit/6a0a962c9c73a49d5fb626f9768c3bee1fce06f6))

## [2.4.0](https://github.com/tada5hi/hapic/compare/client-v2.3.0...client-v2.4.0) (2023-12-10)


### Features

* cleanup hook module ([efc5626](https://github.com/tada5hi/hapic/commit/efc5626331613381ad48ff4e41e0139d9bf93b33))


### Bug Fixes

* **deps:** bump ebec to v2 ([48fb702](https://github.com/tada5hi/hapic/commit/48fb702534222ae5401f1a0cefa8f9de922ed7b0))
* **deps:** bump node-fetch-native from 1.4.0 to 1.4.1 ([#460](https://github.com/tada5hi/hapic/issues/460)) ([9e904f0](https://github.com/tada5hi/hapic/commit/9e904f0b3c9cb63b14d78b7340946231eec4019e))
* **deps:** bump ufo from 1.3.0 to 1.3.2 ([#467](https://github.com/tada5hi/hapic/issues/467)) ([14fb958](https://github.com/tada5hi/hapic/commit/14fb958716dd9f5a0ed067d3679a037255595d9c))
* setter for response data + added feature list to README.md(s) ([03e60bb](https://github.com/tada5hi/hapic/commit/03e60bbabbeab5aa49e81f8e904b3dc1ea02b164))

## [1.2.1](https://github.com/Tada5hi/hapic/compare/v1.2.0...v1.2.1) (2023-02-28)

**Note:** Version bump only for package hapic





# [1.2.0](https://github.com/Tada5hi/hapic/compare/v1.1.0...v1.2.0) (2023-02-15)


### Bug Fixes

* extend generic type arguments ([b0d8628](https://github.com/Tada5hi/hapic/commit/b0d8628d6a97b10a13643b884afa26d7086cdf4c))


### Features

* enforce stricter typings ([5206076](https://github.com/Tada5hi/hapic/commit/5206076ecb203807c9437ed17de5c5e468cf38a4))





# [1.1.0](https://github.com/Tada5hi/hapic/compare/v1.0.1...v1.1.0) (2023-01-27)


### Features

* refactored build pipeline + updated dependencies ([1ba51e1](https://github.com/Tada5hi/hapic/commit/1ba51e15033bfc851fb9f2bfc50d14b97fd9a8ae))





# [1.0.0](https://github.com/Tada5hi/hapic/compare/v0.3.0...v1.0.0) (2022-12-31)

**Note:** Version bump only for package hapic





# 0.3.0 (2022-12-16)


### Bug Fixes

* bump axios version ([a2be601](https://github.com/Tada5hi/hapic/commit/a2be6010d739ebd198a949e0f73f7d6412269acd))
* force version bump ([ee96e9a](https://github.com/Tada5hi/hapic/commit/ee96e9aec71e312c6d5f8d4464b189a2ca800cee))
* include axios in bundle until cjs export is fixed ([a6b0043](https://github.com/Tada5hi/hapic/commit/a6b0043771da089cd3cc8664fe057e428a28ec8a))
* updated axios to v1.1.3 ([26f3740](https://github.com/Tada5hi/hapic/commit/26f37409bc70b79498a560d44097ecc9fcbbe397))


### Features

* updated to axios v1.2.0 ([67daef4](https://github.com/Tada5hi/hapic/commit/67daef4dd51e70048404486a816b60d5d289359d))
* use rollup v3 + updated axios to v1.x ([85c1f1d](https://github.com/Tada5hi/hapic/commit/85c1f1d3e97a1f9ab84e88773bc6ca722a90b26f))





# [0.2.0](https://github.com/Tada5hi/hapic/compare/hapic@0.1.3...hapic@0.2.0) (2022-11-23)


### Features

* updated to axios v1.2.0 ([67daef4](https://github.com/Tada5hi/hapic/commit/67daef4dd51e70048404486a816b60d5d289359d))





## [0.1.3](https://github.com/Tada5hi/hapic/compare/hapic@0.1.2...hapic@0.1.3) (2022-11-16)


### Bug Fixes

* bump axios version ([a2be601](https://github.com/Tada5hi/hapic/commit/a2be6010d739ebd198a949e0f73f7d6412269acd))





## [0.1.2](https://github.com/Tada5hi/hapic/compare/hapic@0.1.1...hapic@0.1.2) (2022-10-26)


### Bug Fixes

* force version bump ([ee96e9a](https://github.com/Tada5hi/hapic/commit/ee96e9aec71e312c6d5f8d4464b189a2ca800cee))





## [0.1.1](https://github.com/Tada5hi/hapic/compare/hapic@0.1.0...hapic@0.1.1) (2022-10-26)


### Bug Fixes

* include axios in bundle until cjs export is fixed ([a6b0043](https://github.com/Tada5hi/hapic/commit/a6b0043771da089cd3cc8664fe057e428a28ec8a))





# [0.1.0](https://github.com/Tada5hi/hapic/compare/hapic@0.0.2...hapic@0.1.0) (2022-10-15)


### Bug Fixes

* updated axios to v1.1.3 ([26f3740](https://github.com/Tada5hi/hapic/commit/26f37409bc70b79498a560d44097ecc9fcbbe397))


### Features

* use rollup v3 + updated axios to v1.x ([85c1f1d](https://github.com/Tada5hi/hapic/commit/85c1f1d3e97a1f9ab84e88773bc6ca722a90b26f))
