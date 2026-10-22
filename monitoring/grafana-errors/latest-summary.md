# Grafana Error Pull — last run 2026-10-22T08:43:13
Window: 5m | total errors: 277

| n | kategori |
|---|---|
| 22 | api-gateway | - | UnauthorizedException: Authentication required |
| 14 | api-gateway | - | ForbiddenException: Authentication required |
| 14 | auth-service | - | Error: API token is not valid |
| 12 | api-gateway | - | at Object.errorContext (/app/node_modules/rxjs/dist/cjs/internal/util/errorContext.js:22:9) |
| 12 | api-gateway | - | at callErrorFromStatus (/app/node_modules/@grpc/grpc-js/build/src/call.js:32:19) |
| 12 | api-gateway | - | Error: 16 UNAUTHENTICATED: Authentication failed |
| 12 | api-gateway | - | [31m[Nest] 8  - [39m10/22/2026, 1:41:25 AM [31m  ERROR[39m [38;5;3m[GrpcToHttpExceptionFilter] [39m[31mError: Authentication failed[39m |
| 12 | api-gateway | - | [31m[Nest] 8  - [39m10/22/2026, 1:41:24 AM [31m  ERROR[39m [38;5;3m[GrpcToHttpExceptionFilter] [39m[31mError: Authentication required[39m |
| 12 | auth-service | - | at RefreshTokenStrategy.handleAuthenticationError (/app/main.js:22390:15) |
| 12 | auth-service | - | UnauthorizedException: Authentication failed |
| 12 | auth-service | - | [31m[Nest] 8  - [39m10/22/2026, 1:41:25 AM [31m  ERROR[39m [38;5;3m[GrpcExceptionFilter] [39m[31mError[undefined]: Authentication failed[39m |
| 12 | auth-service | - | [31m[Nest] 8  - [39m10/22/2026, 1:41:25 AM [31m  ERROR[39m [38;5;3m[JwtTokenService] [39mTokenExpiredError: jwt expired |
| 9 | channel-service | - | Error: Account channel with id <n> not found not found |
| 8 | api-gateway | - | [31m[Nest] 8  - [39m10/22/2026, 1:41:12 AM [31m  ERROR[39m [38;5;3m[GrpcToHttpExceptionFilter] [39m[31mError: Authentication required[39m |
| 8 | whatsapp | - | message: [32m'Stream Errored (conflict)'[39m |
| 8 | whatsapp | - | error: [32m'Unknown'[39m, |
| 5 | api-gateway | - | TokenExpiredError: jwt expired |
| 2 | api-gateway | - | [31m[Nest] 8  - [39m10/22/2026, 1:42:45 AM [31m  ERROR[39m [38;5;3m[GrpcToHttpExceptionFilter] [39m[31mError: Authentication required[39m |
| 2 | api-gateway | - | NotFoundException: Cannot GET / |
| 2 | api-gateway | - | [31m[Nest] 8  - [39m10/22/2026, 1:42:14 AM [31m  ERROR[39m [38;5;3m[GrpcToHttpExceptionFilter] [39m[31mError: Authentication required[39m |
| 2 | api-gateway | - | [31m[Nest] 8  - [39m10/22/2026, 1:41:38 AM [31m  ERROR[39m [38;5;3m[GrpcToHttpExceptionFilter] [39m[31mError: Authentication required[39m |
| 2 | api-gateway | - | [31m[Nest] 8  - [39m10/22/2026, 1:41:11 AM [31m  ERROR[39m [38;5;3m[GrpcToHttpExceptionFilter] [39m[31mError: Authentication required[39m |
| 2 | api-gateway | - | [31m[Nest] 8  - [39m10/22/2026, 1:41:04 AM [31m  ERROR[39m [38;5;3m[GrpcToHttpExceptionFilter] [39m[31mError: Authentication required[39m |
| 2 | api-gateway | - | [31m[Nest] 8  - [39m10/22/2026, 1:39:59 AM [31m  ERROR[39m [38;5;3m[GrpcToHttpExceptionFilter] [39m[31mError: Authentication required[39m |
| 2 | api-gateway | - | [31m[Nest] 8  - [39m10/22/2026, 1:39:04 AM [31m  ERROR[39m [38;5;3m[GrpcToHttpExceptionFilter] [39m[31mError: Authentication required[39m |
| 2 | api-gateway | - | [31m[Nest] 8  - [39m10/22/2026, 1:38:12 AM [31m  ERROR[39m [38;5;3m[GrpcToHttpExceptionFilter] [39m[31mError: Authentication required[39m |
| 2 | auth-service | - | [31m[Nest] 8  - [39m10/22/2026, 1:42:45 AM [31m  ERROR[39m [38;5;3m[GrpcExceptionFilter] [39m[31mError[5010]: API token is not valid[39m |
| 2 | auth-service | - | [31m[Nest] 8  - [39m10/22/2026, 1:42:14 AM [31m  ERROR[39m [38;5;3m[GrpcExceptionFilter] [39m[31mError[5010]: API token is not valid[39m |
| 2 | auth-service | - | [31m[Nest] 8  - [39m10/22/2026, 1:41:38 AM [31m  ERROR[39m [38;5;3m[GrpcExceptionFilter] [39m[31mError[5010]: API token is not valid[39m |
| 2 | auth-service | - | [31m[Nest] 8  - [39m10/22/2026, 1:41:04 AM [31m  ERROR[39m [38;5;3m[GrpcExceptionFilter] [39m[31mError[5010]: API token is not valid[39m |
