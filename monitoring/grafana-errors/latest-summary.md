# Grafana Error Pull — last run 2026-10-20T09:17:25
Window: 5m | total errors: 243

| n | kategori |
|---|---|
| 24 | channel-service | - | Error: Account channel with id <n> not found not found |
| 14 | api-gateway | - | UnauthorizedException: Authentication required |
| 12 | api-gateway | - | at Object.errorContext (/app/node_modules/rxjs/dist/cjs/internal/util/errorContext.js:22:9) |
| 12 | api-gateway | - | at callErrorFromStatus (/app/node_modules/@grpc/grpc-js/build/src/call.js:32:19) |
| 11 | api-gateway | - | Error: 16 UNAUTHENTICATED: Authentication failed |
| 11 | api-gateway | - | [31m[Nest] 8  - [39m10/20/2026, 2:13:54 AM [31m  ERROR[39m [38;5;3m[GrpcToHttpExceptionFilter] [39m[31mError: Authentication failed[39m |
| 11 | api-gateway | - | [31m[Nest] 8  - [39m10/20/2026, 2:13:54 AM [31m  ERROR[39m [38;5;3m[GrpcToHttpExceptionFilter] [39m[31mError: Authentication required[39m |
| 11 | auth-service | - | at RefreshTokenStrategy.handleAuthenticationError (/app/main.js:22390:15) |
| 11 | auth-service | - | UnauthorizedException: Authentication failed |
| 11 | auth-service | - | [31m[Nest] 8  - [39m10/20/2026, 2:13:54 AM [31m  ERROR[39m [38;5;3m[GrpcExceptionFilter] [39m[31mError[undefined]: Authentication failed[39m |
| 11 | auth-service | - | [31m[Nest] 8  - [39m10/20/2026, 2:13:54 AM [31m  ERROR[39m [38;5;3m[JwtTokenService] [39mTokenExpiredError: jwt expired |
| 6 | whatsapp | - | error: [32m'Precondition Required'[39m, |
| 5 | ? | - | 162.158.88.58 - - [20/Oct/2026:02:13:55 +0000] "GET /login?error=session_invalidated HTTP/1.1" 307 46 "<url> "Mozilla/5.0 (Windows NT 10.0; Win64; x64 |
| 4 | whatsapp | - | message: [32m'Stream Errored (conflict)'[39m |
| 4 | whatsapp | - | error: [32m'Unknown'[39m, |
| 4 | ? | - | 162.158.88.58 - - [20/Oct/2026:02:13:56 +0000] "GET /login?error=session_invalidated HTTP/1.1" 307 46 "<url> "Mozilla/5.0 (Windows NT 10.0; Win64; x64 |
| 3 | api-gateway | - | [31m[Nest] 8  - [39m10/20/2026, 2:13:56 AM [31m  ERROR[39m [38;5;3m[GrpcToHttpExceptionFilter] [39m[31mError: Authentication required[39m |
| 2 | api-gateway | - | NotFoundException: Cannot GET / |
| 2 | api-gateway | - | TokenExpiredError: jwt expired |
| 2 | channel-service | - | [31m[Nest] 7  - [39m10/20/2026, 2:15:09 AM [31m  ERROR[39m [38;5;3m[GrpcExceptionFilter] [39m[31mError[2041]: Account channel with id <n> not f |
| 2 | people-service | - | Error: Client Contact with id <n>@lid not found |
| 2 | whatsapp | - | error: [32m'No session found to decrypt message'[39m, |
| 1 | api-gateway | - | ForbiddenException: Insufficient permission |
| 1 | api-gateway | - | [31m[Nest] 8  - [39m10/20/2026, 2:17:23 AM [31m  ERROR[39m [38;5;3m[GrpcToHttpExceptionFilter] [39m[31mError: Insufficient permission[39m |
| 1 | api-gateway | - | [31m[Nest] 8  - [39m10/20/2026, 2:13:58 AM [31m  ERROR[39m [38;5;3m[GrpcToHttpExceptionFilter] [39m[31mError: Cannot GET /[39m |
| 1 | api-gateway | - | [31m[Nest] 8  - [39m10/20/2026, 2:13:54 AM [31m  ERROR[39m [38;5;3m[AuthService] [39m[31mConnection error for client t0hYb7IhHdoYf9AWDcJI:[39m |
| 1 | api-gateway | - | [31m[Nest] 8  - [39m10/20/2026, 2:13:54 AM [31m  ERROR[39m [38;5;3m[AuthService] [39m[31mConnection error for client GnM6e9cmnsRa8h3wDcJH:[39m |
| 1 | api-gateway | - | Error: 16 UNAUTHENTICATED: Invalid or expired session |
| 1 | api-gateway | - | [31m[Nest] 8  - [39m10/20/2026, 2:13:37 AM [31m  ERROR[39m [38;5;3m[GrpcToHttpExceptionFilter] [39m[31mError: Invalid or expired session[39m |
| 1 | api-gateway | - | UnauthorizedException: Unauthorized Exception |
