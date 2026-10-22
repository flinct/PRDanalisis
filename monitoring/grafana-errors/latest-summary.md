# Grafana Error Pull — last run 2026-10-22T10:55:13
Window: 5m | total errors: 738

| n | kategori |
|---|---|
| 73 | whatsapp | - | Error: connect ENETUNREACH 2a03:2880:f34b:120:face:b00c:0:167:443 - Local (:::0) |
| 73 | whatsapp | - | [90m    at createConnectionError (node:net:1678:14)[39m |
| 73 | whatsapp | - | Error: connect ETIMEDOUT 57.144.151.32:443 |
| 73 | whatsapp | - | [errors]: [ |
| 32 | api-gateway | - | ForbiddenException: Authentication required |
| 32 | auth-service | - | Error: API token is not valid |
| 14 | whatsapp | - | message: [32m'WebSocket Error ()'[39m |
| 14 | whatsapp | - | error: [32m'Request Time-out'[39m, |
| 14 | whatsapp | - | [90m    at TLSSocket.socketErrorListener (node:_http_client:518:5)[39m |
| 14 | whatsapp | - | [90m    at emitErrorEvent (node:_http_client:105:11)[39m |
| 14 | whatsapp | - | at emitErrorAndClose [90m(/app/[39mnode_modules/[4mws[24m/lib/websocket.js:1041:13[90m)[39m |
| 9 | whatsapp | - | [31m[Nest] 7  - [39m10/22/2026, 3:54:23 AM [31m  ERROR[39m [38;5;3m[WhatsAppMessageService] [39mTypeError: fetch failed |
| 9 | whatsapp | - | [31m[Nest] 7  - [39m10/22/2026, 3:54:23 AM [31m  ERROR[39m [38;5;3m[WhatsAppMessageService] [39m[31mdownloadAndUploadMedia failed for <hex> (im |
| 8 | whatsapp | - | [31m[Nest] 7  - [39m10/22/2026, 3:53:13 AM [31m  ERROR[39m [38;5;3m[WhatsAppMessageService] [39m[31mdownloadAndUploadMedia failed for <hex> (im |
| 8 | whatsapp | - | error: [32m'Precondition Required'[39m, |
| 7 | channel-service | - | Error: Account channel with id <n> not found not found |
| 7 | whatsapp | - | [31m[Nest] 7  - [39m10/22/2026, 3:52:05 AM [31m  ERROR[39m [38;5;3m[WhatsAppMessageService] [39m[31mdownloadAndUploadMedia failed for <hex> (im |
| 7 | whatsapp | - | [31m[Nest] 7  - [39m10/22/2026, 3:51:23 AM [31m  ERROR[39m [38;5;3m[WhatsAppMessageService] [39m[31mdownloadAndUploadMedia failed for <hex> (im |
| 6 | whatsapp | - | [31m[Nest] 7  - [39m10/22/2026, 3:53:13 AM [31m  ERROR[39m [38;5;3m[WhatsAppMessageService] [39mTypeError: fetch failed |
| 6 | whatsapp | - | [31m[Nest] 7  - [39m10/22/2026, 3:52:34 AM [31m  ERROR[39m [38;5;3m[WhatsAppMessageService] [39mTypeError: fetch failed |
| 6 | whatsapp | - | [31m[Nest] 7  - [39m10/22/2026, 3:52:34 AM [31m  ERROR[39m [38;5;3m[WhatsAppMessageService] [39m[31mdownloadAndUploadMedia failed for <hex> (im |
| 6 | whatsapp | - | [31m[Nest] 7  - [39m10/22/2026, 3:50:37 AM [31m  ERROR[39m [38;5;3m[WhatsAppMessageService] [39m[31mdownloadAndUploadMedia failed for <hex> (im |
| 5 | whatsapp | - | [31m[Nest] 7  - [39m10/22/2026, 3:52:05 AM [31m  ERROR[39m [38;5;3m[WhatsAppMessageService] [39mTypeError: fetch failed |
| 5 | whatsapp | - | [31m[Nest] 7  - [39m10/22/2026, 3:52:00 AM [31m  ERROR[39m [38;5;3m[WhatsAppMessageService] [39m[31mdownloadAndUploadMedia failed for <hex> (im |
| 5 | whatsapp | - | [31m[Nest] 7  - [39m10/22/2026, 3:51:23 AM [31m  ERROR[39m [38;5;3m[WhatsAppMessageService] [39mTypeError: fetch failed |
| 4 | api-gateway | - | [31m[Nest] 8  - [39m10/22/2026, 3:54:10 AM [31m  ERROR[39m [38;5;3m[GrpcToHttpExceptionFilter] [39m[31mError: Authentication required[39m |
| 4 | auth-service | - | [31m[Nest] 8  - [39m10/22/2026, 3:54:10 AM [31m  ERROR[39m [38;5;3m[GrpcExceptionFilter] [39m[31mError[5010]: API token is not valid[39m |
| 4 | conversation-service | - | at Object.errorContext [90m(/app/[39mnode_modules/[4mrxjs[24m/dist/cjs/internal/util/errorContext.js:22:9[90m)[39m |
| 4 | conversation-service | - | at callErrorFromStatus [90m(/app/[39mnode_modules/[4m@grpc[24m/grpc-js/build/src/call.js:32:19[90m)[39m |
| 4 | people-service | - | Error: Team not found |
