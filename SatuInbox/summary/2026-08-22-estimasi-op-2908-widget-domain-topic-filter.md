# Summary — Estimasi OP 2908: Widget Domain Topic Filter (2026-08-22)

## Task
Estimasi effort engineering (dev + QA jam-orang) untuk OP 2908 "Widget Domain Topic Filter" berbasis data real repo BE + FE (read-only, tanpa penulisan ke repo).

## Klasifikasi
- **update** (confidence: high) — `WidgetTopicInfo`, `GET /account-channel/topics` (open API), widget account create/edit form topik sudah ada di channel-service, api-gateway, dan 2 app FE.

## Evidence utama
- BE: `proto/channel.proto`, `proto/conversation.proto`, `apps/channel-service/src/app/schemas/account-channel.schema.ts`, `apps/channel-service/src/app/services/account-channel.service.ts` (GetAccountChannelsTopics + buildTopicPipeline), `apps/api-gateway/src/app/account-channel/account-channel.open.controller.ts`, `dto/create-account-channel.dto.ts` (WidgetTopicDto).
- FE: `ActionWidgetAccountTopicFormField.tsx` (input per topic row), `CreateWidgetAccountSchema.ts` (zod topics[]), `apps/widget/hooks/livechat/use-livechat-widget-api-request.ts` (`apiGetTopics` → `/account-channel/topics`), `TopicSection.tsx`.

## Temuan blast radius
- ±12 file BE (2 proto + 2 generated types + 2 schema + service filter + DTO + controller + open controller + docs/types + 2 spec), ±10 file FE.
- `matchDomain()` belum ada (0 match di kedua repo) → util baru.
- `account-channel.service.spec.ts` tidak ada coverage topik; FE hanya punya 1 test (packages/helpers) → QA mayoritas manual.

## Hasil estimasi
- devHours: 26 | qaHours: 12 (OP workday 8 jam, terpisah)
- Output JSON final diserahkan ke user sesuai format permintaan.
