# Grafana Error Pull — last run 2026-10-20T20:06:32
Window: 5m | total errors: 51

| n | kategori |
|---|---|
| 8 | whatsapp | - | message: [32m'Stream Errored (conflict)'[39m |
| 8 | whatsapp | - | error: [32m'Unknown'[39m, |
| 2 | api-gateway | - | NotFoundException: Cannot GET / |
| 2 | api-gateway | - | ForbiddenException: Authentication required |
| 2 | api-gateway | - | [31m[Nest] 8  - [39m10/20/2026, 1:05:05 PM [31m  ERROR[39m [38;5;3m[GrpcToHttpExceptionFilter] [39m[31mError: Authentication required[39m |
| 2 | auth-service | - | Error: API token is not valid |
| 2 | auth-service | - | [31m[Nest] 8  - [39m10/20/2026, 1:05:05 PM [31m  ERROR[39m [38;5;3m[GrpcExceptionFilter] [39m[31mError[5010]: API token is not valid[39m |
| 2 | channel-service | - | Error: Account channel with id <n> not found not found |
| 1 | api-gateway | - | [31m[Nest] 8  - [39m10/20/2026, 1:05:41 PM [31m  ERROR[39m [38;5;3m[GrpcToHttpExceptionFilter] [39m[31mError: Cannot GET /[39m |
| 1 | api-gateway | - | [31m[Nest] 8  - [39m10/20/2026, 1:02:31 PM [31m  ERROR[39m [38;5;3m[GrpcToHttpExceptionFilter] [39m[31mError: Cannot GET /[39m |
| 1 | channel-service | - | [31m[Nest] 7  - [39m10/20/2026, 1:06:08 PM [31m  ERROR[39m [38;5;3m[GrpcExceptionFilter] [39m[31mError[2041]: Account channel with id <n> not f |
| 1 | channel-service | - | [31m[Nest] 7  - [39m10/20/2026, 1:03:19 PM [31m  ERROR[39m [38;5;3m[GrpcExceptionFilter] [39m[31mError[2041]: Account channel with id <n> not f |
| 1 | whatsapp | - | [31m[Nest] 7  - [39m10/20/2026, 1:06:19 PM [31m  ERROR[39m [38;5;3m[WhatsAppConnectionService] [39m[31m[baileys] stream errored out[39m |
| 1 | whatsapp | - | [31m[Nest] 7  - [39m10/20/2026, 1:06:17 PM [31m  ERROR[39m [38;5;3m[WhatsAppConnectionService] [39m[31m[baileys] stream errored out[39m |
| 1 | whatsapp | - | [31m[Nest] 7  - [39m10/20/2026, 1:03:20 PM [31m  ERROR[39m [38;5;3m[WhatsAppConnectionService] [39m[31m[baileys] stream errored out[39m |
| 1 | whatsapp | - | [31m[Nest] 7  - [39m10/20/2026, 1:03:17 PM [31m  ERROR[39m [38;5;3m[WhatsAppConnectionService] [39m[31m[baileys] stream errored out[39m |
| 1 | whatsapp | - | [31m[Nest] 7  - [39m10/20/2026, 1:02:53 PM [31m  ERROR[39m [38;5;3m[WhatsAppConnectionService] [39m[31m[baileys] failed to decrypt message[39m |
| 1 | whatsapp | - | [31m[Nest] 7  - [39m10/20/2026, 1:02:53 PM [31m  ERROR[39m [38;5;3m[WhatsAppConnectionService] [39m[31m[baileys] transaction failed, rolling ba |
| 1 | whatsapp | - | [33m[Nest] 7  - [39m10/20/2026, 1:06:19 PM [33m   WARN[39m [38;5;3m[WhatsAppConnectionService] [39mError: Stream Errored (conflict) |
| 1 | whatsapp | - | [33m[Nest] 7  - [39m10/20/2026, 1:06:19 PM [33m   WARN[39m [38;5;3m[BaileysService] [39mError: Stream Errored (conflict) |
| 1 | whatsapp | - | [95m[Nest] 7  - [39m10/20/2026, 1:06:19 PM [95m  DEBUG[39m [38;5;3m[BaileysService] [39m[95m{"connection":"close","lastDisconnect":{"error":{"d |
| 1 | whatsapp | - | [33m[Nest] 7  - [39m10/20/2026, 1:06:17 PM [33m   WARN[39m [38;5;3m[WhatsAppConnectionService] [39mError: Stream Errored (conflict) |
| 1 | whatsapp | - | [33m[Nest] 7  - [39m10/20/2026, 1:06:17 PM [33m   WARN[39m [38;5;3m[BaileysService] [39mError: Stream Errored (conflict) |
| 1 | whatsapp | - | [95m[Nest] 7  - [39m10/20/2026, 1:06:17 PM [95m  DEBUG[39m [38;5;3m[BaileysService] [39m[95m{"connection":"close","lastDisconnect":{"error":{"d |
| 1 | whatsapp | - | [33m[Nest] 7  - [39m10/20/2026, 1:03:20 PM [33m   WARN[39m [38;5;3m[WhatsAppConnectionService] [39mError: Stream Errored (conflict) |
| 1 | whatsapp | - | [33m[Nest] 7  - [39m10/20/2026, 1:03:20 PM [33m   WARN[39m [38;5;3m[BaileysService] [39mError: Stream Errored (conflict) |
| 1 | whatsapp | - | [95m[Nest] 7  - [39m10/20/2026, 1:03:20 PM [95m  DEBUG[39m [38;5;3m[BaileysService] [39m[95m{"connection":"close","lastDisconnect":{"error":{"d |
| 1 | whatsapp | - | [33m[Nest] 7  - [39m10/20/2026, 1:03:17 PM [33m   WARN[39m [38;5;3m[WhatsAppConnectionService] [39mError: Stream Errored (conflict) |
| 1 | whatsapp | - | [33m[Nest] 7  - [39m10/20/2026, 1:03:17 PM [33m   WARN[39m [38;5;3m[BaileysService] [39mError: Stream Errored (conflict) |
| 1 | whatsapp | - | [95m[Nest] 7  - [39m10/20/2026, 1:03:17 PM [95m  DEBUG[39m [38;5;3m[BaileysService] [39m[95m{"connection":"close","lastDisconnect":{"error":{"d |
