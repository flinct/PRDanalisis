# Riset whatsmeow — Calling Function (Incoming Call, Call History, Call Log)

> **Tipe:** Tech reference (non-decision-bearing) — bukan Assessment Report
> **Tanggal:** 17 Nov 2026 (source: upstream `tulir/whatsmeow` main branch, hari ini)
> **Relevansi:** #3973 *WA Web Multi-Library: whatsmeow Connector Architecture Brief*; roadmap items Channels "call log / call history / history-sync"
> **Metode:** verifikasi langsung ke source code upstream (raw GitHub) + proto files + docs resmi — semua klaim dikutip di §11.

---

## 1. Ringkasan Eksekutif

| Kemampuan (calling) | whatsmeow | Catatan |
|---|---|---|
| Deteksi incoming call (real-time) | ✅ | Event typed per tahap panggilan (`CallOffer`, dst) |
| Info caller (JID, platform, versi WA) | ✅ | `BasicCallMeta` + `CallRemoteMeta` |
| Deteksi group call | ⚠️ | Hanya `CallOfferNotice` (`type: "group"`), bukan offer penuh |
| Reject/decline call dari kode | ✅ | `cli.RejectCall()` — **satu-satunya** call action API |
| Menjawab (answer/accept) call | ❌ | Tidak ada API-nya; `CallAccept` hanya event saat pihak lain menerima |
| Melakukan panggilan keluar | ❌ | — |
| Media audio/video (WebRTC, ICE, SRTP) | ❌ | Di luar scope lib; payload call hanya diteruskan apa adanya (`Data *waBinary.Node`) |
| Call log history (backfill dari HP) | ✅ | `HistorySync.callLogRecords` → `CallLogRecord` (durasi, outcome, arah, dll) |
| Entri call log di chat (durasi/outcome) | ✅ | `Message.callLogMesssage` → `CallLogMessage` |
| Rekaman panggilan | ❌ | — |

**Verdict:** whatsmeow = **observer + rejecter** panggilan, bukan VoIP client. Ia bisa *melihat* semua signaling panggilan secara real-time, *menolak* panggilan masuk, dan *mengambil call log* (history + entri chat). Tidak bisa menerima, melakukan, atau memproses media panggilan. README upstream mencantumkan "Calls" di daftar *"Things that are not yet implemented"*.

---

## 2. whatsmeow itu apa

- Library Go untuk **WhatsApp Web multi-device API** oleh Tulir Asokan — [go.mau.fi/whatsmeow](https://pkg.go.dev/go.mau.fi/whatsmeow), repo [github.com/tulir/whatsmeow](https://github.com/tulir/whatsmeow), lisensi MPL-2.0.
- Bicara protokol companion (linked device): WebSocket persistent, Noise Protocol handshake, Signal Protocol E2EE, session persistence, media handling, event dispatching.
- Device yang login via whatsmeow menempati slot **linked device** (maks 4 per akun).
- Status call di README: *"Things that are not yet implemented: Sending broadcast list messages (this is not supported on WhatsApp web either); **Calls**"*. Yang tersedia untuk call hanyalah **event parsing** (file `call.go`, ±100 baris) + **`RejectCall()`**.

---

## 3. Arsitektur signaling call di protokol WA multi-device

Semua signaling panggilan datang sebagai stanza `<call>` di koneksi noise websocket. whatsmeow mendaftarkan handler-nya di `client.go` (mapping stanza → handler):

```go
"call": cli.handleCallEvent,   // client.go, stanza dispatcher
```

`handleCallEvent` (call.go) membaca atribut `from`, `t`, lalu satu child node (`offer` / `offer_notice` / `relaylatency` / `preaccept` / `accept` / `transport` / `terminate` / `reject`), membungkusnya jadi event typed, dan **auto-ack** stanza-nya (`maybeDeferredAck`).

```mermaid
sequenceDiagram
    participant C as Caller (HP/other device)
    participant S as Server WA
    participant W as whatsmeow (linked device)

    C->>S: mulai panggilan
    S->>W: call/offer (CallOffer) — 1:1
    Note over W: SDP/ICE ada di Data (raw node),<br/>whatsmeow TIDAK negosiasi media
    S->>W: call/relaylatency (CallRelayLatency)
    C->>S: preaccept
    S->>W: call/preaccept (CallPreAccept)
    C->>S: accept
    S->>W: call/accept (CallAccept)
    C->>S: transport (ICE)
    S->>W: call/transport (CallTransport)
    C->>S: terminate / reject
    S->>W: call/terminate (CallTerminate + Reason)<br/>atau call/reject (CallReject)
```

Catatan penting:

- **Group call:** yang datang hanya `offer_notice` (notice "ada group call"), bukan `offer` penuh — lihat komentar di source: *"CallOfferNotice ... primarily for group calls (whereas CallOffer is for 1:1 calls)"*.
- **Payload media:** isi node (SDP offer, kandidat ICE, dst) ada di `event.Data` sebagai `*waBinary.Node` mentah. Library tidak mem-parse/mendekripsi isi negosiasi WebRTC — tidak ada stack media sama sekali.

---

## 4. Daftar event call (package `types/events`)

Sumber: `types/events/call.go` (upstream).

| Event | Tag child node | Field khas | Arti |
|---|---|---|---|
| `CallOffer` | `offer` | + `RemotePlatform`, `RemoteVersion`, `Data` | Panggilan 1:1 masuk (berdering) |
| `CallOfferNotice` | `offer_notice` | `Media` ("audio"/"video"), `Type` ("group") | Notice panggilan (utamanya group call) |
| `CallRelayLatency` | `relaylatency` | `Data` | Probe latency relay, datang sesaat setelah offer |
| `CallPreAccept` | `preaccept` | + `CallRemoteMeta`, `Data` | Tahap pre-accept dari callee |
| `CallAccept` | `accept` | + `CallRemoteMeta`, `Data` | Panggilan di-accept (bisa oleh device/pihak lain) |
| `CallTransport` | `transport` | + `CallRemoteMeta`, `Data` | Negosiasi transport/ICE di-relay |
| `CallTerminate` | `terminate` | `Reason` (string), `Data` | Panggilan diakhiri — `Reason` menjelaskan sebab |
| `CallReject` | `reject` | `Data` | Panggilan ditolak pihak lain |
| `UnknownCallEvent` | (default) | `Node` | Konten call tak dikenal |
| `FBCallEvent` | (terpisah) | `ID`, `From`, `Chat`, `Actor`, `CallType`, `EventType`, `Duration`, `ParentID`, `ServerInfoData` | Panggilan **Messenger** di chat E2EE (interop Meta) — start/end/missed, satu-satunya event call yang membawa `Duration` |

Semua event call ber-embed `types.BasicCallMeta` (dari `types/call.go`):

```go
type BasicCallMeta struct {
    From           JID      // atribut "from" stanza
    Timestamp      time.Time // atribut "t"
    CallCreator    JID      // "call-creator"
    CallCreatorAlt JID      // "caller_pn" (jika creator hidden-user) / "caller_lid"
    CallID         string   // "call-id"
    GroupJID       JID      // "group-jid" (kosong jika 1:1)
}
type CallRemoteMeta struct {
    RemotePlatform string // platform client WA si penelepon
    RemoteVersion  string // versi client WA si penelepon
}
```

Contoh handler:

```go
cli.AddEventHandler(func(evt interface{}) {
    switch v := evt.(type) {
    case *events.CallOffer:
        log.Printf("Incoming call %s from %s (%s/%s), group=%s",
            v.CallID, v.CallCreator, v.RemotePlatform, v.RemoteVersion, v.GroupJID)
    case *events.CallOfferNotice:
        log.Printf("Call notice %s: media=%s type=%s", v.CallID, v.Media, v.Type)
    case *events.CallTerminate:
        log.Printf("Call %s terminated: %s", v.CallID, v.Reason)
    case *events.CallReject:
        log.Printf("Call %s rejected by other party", v.CallID)
    }
})
```

---

## 5. Call action API: hanya `RejectCall`

```go
// RejectCall reject an incoming call.
func (cli *Client) RejectCall(ctx context.Context, callFrom types.JID, callID string) error
```

Mengirim node `<call><reject call-id=... call-creator=... count="0"/>` ke penelepon (source: `call.go` — file ini hanya berisi `handleCallEvent` + `RejectCall`, tidak ada Accept/Offer/End).

```go
// contoh: auto-reject semua panggilan masuk
cli.AddEventHandler(func(evt interface{}) {
    if offer, ok := evt.(*events.CallOffer); ok {
        _ = cli.RejectCall(context.Background(), offer.CallCreator, offer.CallID)
    }
})
```

⚠️ **Known issue:** [#1182 — RejectCall() doesn't reject incoming calls when tctoken is included](https://github.com/tulir/whatsmeow/issues/1182) — `RejectCall` bisa return `nil` tapi panggilan tetap berdering pada kondisi tertentu (ada `tctoken` di offer). Perlu re-test di versi yang akan dipakai.

---

## 6. Call history & call log — 3 sumber data

### 6.1 Real-time event stream (build log sendiri)

Rangkaian `CallOffer → (CallPreAccept →) CallAccept → CallTransport → CallTerminate | CallReject` cukup untuk merekonstruksi log panggilan secara real-time (siapa, kapan, audio/video, group atau bukan, outcome dari terminate `Reason`/reject). **Kekurangan:** hanya untuk panggilan yang terjadi saat device terkoneksi — jika offline saat panggilan masuk, event hilang. Untuk backfill, lihat 6.2.

### 6.2 History sync: `CallLogRecord` (call log resmi dari HP)

Pesan `HistorySync` (event `events.HistorySync`) membawa field `callLogRecords` (field 13, `proto/waHistorySync/WAWebProtobufsHistorySync.proto`):

```proto
repeated WAWebProtobufSyncAction.CallLogRecord callLogRecords = 13;
```

Struktur `CallLogRecord` (verified, `proto/waSyncAction/WAWebProtobufSyncAction.proto` baris 140–193) — ini **call log lengkap**:

| Field | Tipe | Arti |
|---|---|---|
| `callResult` | enum `CallResult` | `CONNECTED(0)`, `REJECTED(1)`, `CANCELLED(2)`, `ACCEPTEDELSEWHERE(3)`, `MISSED(4)`, `INVALID(5)`, `UNAVAILABLE(6)`, `UPCOMING(7)`, `FAILED(8)`, `ABANDONED(9)`, `ONGOING(10)` |
| `isDndMode` | bool | Saat panggilan, mode DND aktif |
| `silenceReason` | enum | `NONE`, `SCHEDULED`, `PRIVACY`, `LIGHTWEIGHT` |
| `duration` | int64 | Durasi panggilan |
| `startTime` | int64 | Waktu mulai |
| `isIncoming` | bool | Arah panggilan (masuk/keluar) |
| `isVideo` | bool | Video call? |
| `isCallLink` + `callLinkToken` | bool + string | Panggilan via call link |
| `scheduledCallID` | string | ID scheduled call |
| `callID` | string | ID panggilan (bisa dikaitkan ke event real-time) |
| `callCreatorJID`, `groupJID` | string | Penelepon / group call |
| `participants[]` | `ParticipantInfo{userJID, callResult, guestInfo.pushName}` | Per-peserta (group call) |
| `callType` | enum | `REGULAR(0)`, `SCHEDULED_CALL(1)`, `VOICE_CHAT(2)` |

⚠️ **Gate konfigurasi:** HP hanya mengirim call log history kalau device props mengiklankan dukungan — `HistorySyncConfig.supportCallLogHistory`:

- whatsmeow **main saat ini: `SupportCallLogHistory: new(true)`** (verified, `store/clientpayload.go` baris 137).
- Versi whatsmeow lama default-nya **`false`** (dokumentasi riset pihak ketiga: [wamcp HISTORY_SYNC_RESEARCH](https://github.com/mmw1984/wamcp/blob/main/docs/HISTORY_SYNC_RESEARCH.md)) → device lawas tidak pernah menerima `callLogRecords`. **Pastikan versi yang dipakai mengeset flag ini true.**

Contoh konsumsi nyata (openclaw/wacli, `internal/app/sync_events.go`):

```go
for _, record := range v.Data.GetCallLogRecords() {   // v = *events.HistorySync
    call, ok := wa.ParseCallLogRecord(record, self, alternateSelf...)
    // ... persist ke storage sendiri
}
```

### 6.3 Entri call log di chat: `Message.callLogMesssage` (typo 3× "s"!)

Ringkasan panggilan juga datang sebagai **pesan sistem di dalam chat** — field `callLogMesssage` (field 69, ejaan typo di proto asli!) pada `message Message` → `CallLogMessage` (verified, `proto/waE2E/WAWebProtobufsE2E.proto`):

```proto
message CallLogMessage {
    enum CallOutcome { CONNECTED=0; MISSED=1; FAILED=2; REJECTED=3;
        ACCEPTED_ELSEWHERE=4; ONGOING=5; SILENCED_BY_DND=6; SILENCED_UNKNOWN_CALLER=7; }
    enum CallType { REGULAR=0; SCHEDULED_CALL=1; VOICE_CHAT=2; }
    message CallParticipant { optional string JID=1; optional CallOutcome callOutcome=2; }
    optional bool isVideo=1;
    optional CallOutcome callOutcome=2;
    optional int64 durationSecs=3;
    optional CallType callType=4;
    repeated CallParticipant participants=5;
}
```

Ini yang di-render WhatsApp jadi entri *"Missed voice call"* / *"Outgoing call · 3 min"* di timeline chat. Datang sebagai `events.Message` biasa — aplikasi harus mengecek `msg.Message.GetCallLogMesssage()` (perhatikan ejaan typo) untuk membedakannya dari chat normal.

---

## 7. Tipe pesan call lain di proto E2E (konteks lengkap)

Semua field ini ada di `message Message` (waE2E proto) — sebagian besar untuk konteks bisnis/ads/scheduling, bukan engine call:

| Field di `Message` | Tipe | Isi / fungsi |
|---|---|---|
| `call` = 10 | `message Call` | `callKey`, `conversionSource/Data/DelaySeconds`, `ctwaSignals`, `ctwaPayload` (atribusi iklan click-to-WhatsApp-call), `nativeFlowCallButtonPayload`, `deeplinkPayload`, `callEntryPoint`, `callReason` — pesan "call" untuk tracking CTA telepon bisnis |
| `callLogMesssage` = 69 | `CallLogMessage` | Entri call log di chat (§6.3) |
| `bcallMessage` = 72 | `BCallMessage` | `sessionID`, `mediaType` (AUDIO/VIDEO), `masterKey`, `caption` |
| `scheduledCallCreationMessage` = 61 | `ScheduledCallCreationMessage` | `scheduledTimestampMS`, `callType` (VOICE/VIDEO), `title` — pembuatan scheduled call |
| `scheduledCallEditMessage` = 65 | `ScheduledCallEditMessage` | Edit/cancel scheduled call (`EditType.CANCEL`) |
| `EventMessage.callLink` = 9 | string | Call link pada Event |
| `HydratedCallButton` / `CallButton` | template button | Tombol telepon di template pesan bisnis; terkait `clickToWhatsappCall` |

---

## 8. Limitasi & risiko

1. **Tidak ada media/WebRTC** — tidak bisa menerima, melakukan, atau meneruskan audio/video call. README: "Calls" = not implemented. (Fork PakaiWA merumuskan batas protokol yang sama: *"Only incoming/outgoing call notifications and events are parsed — real-time voice/video audio stream negotiation is not supported."*)
2. **Satu-satunya aksi call = `RejectCall`** — dan punya known issue (#1182).
3. **Group call** hanya notice (`offer_notice`), tidak ada offer/partisipasi.
4. **Event real-time hanya saat device linked & online** — untuk history, wajib memanfaatkan `callLogRecords` (§6.2).
5. **Default `supportCallLogHistory` berbeda antar versi** — versi lama `false` (tanpa call log), main `true`.
6. **Protokol tidak resmi** — penggunaan bot-like berisiko banned (batasan umum semua client multi-device tidak resmi, termasuk Baileys).

---

## 9. Perbandingan vs Baileys (connector yang dipakai SatuInbox saat ini)

| Aspek | Baileys (`7.0.0-rc13`, inline) | whatsmeow (Go, service terpisah) |
|---|---|---|
| Event incoming call | `sock.ev.on('call')` → `WACallEvent[]` {`id`, `from`, `status`} | Typed events per tahap (`CallOffer` … `CallReject`) |
| Status call | `offer` / `ringing` / `timeout` / `reject` / `accept` / `terminate` (WACallUpdateType) | Ter-encode sebagai event terpisah + `CallTerminate.Reason` |
| Metadata caller | JID dasar | + platform & versi client caller, `CallID`, `GroupJID`, `caller_pn`/`caller_lid` |
| Reject call | `sock.rejectCall(id, from)` | `cli.RejectCall(ctx, from, callID)` — paritas |
| Answer / place call | ❌ tidak bisa ("Baileys cannot accept or carry voice/video calls") | ❌ tidak bisa |
| Call log history | Proto punya `supportCallLogHistory` (WAProto `DeviceProps.HistorySyncConfig`) — nilai default & konsumsi `callLogRecords` **perlu dicek di codebase connector kita sendiri** | Default `true` di main; konsumsi via `evt.Data.GetCallLogRecords()` |
| Entri call log chat | Proto yang sama (`CallLogMessage`) — mapping ke object WAProto | Field `callLogMesssage` di `proto.Message` |
| Runtime | JS/TS, inline di BE Node.js | Go service terpisah — cocok dengan opsi adapter layer brief #3973 |

**Insight untuk #3973:** soal *calling*, keduanya setara fungsional (detect + reject saja). Pembeda whatsmeow: metadata event lebih kaya (platform/versi caller — berguna untuk anti-fraud/deteksi device), typed events yang lebih rapi, dan default call-log history sync yang sudah aktif. Pembeda Baileys: tidak perlu runtime Go terpisah.

---

## 10. Implikasi untuk SatuInbox

**Feasible dengan lib (whatsmeow maupun Baileys):**

- **Missed call → auto-ticket/conversation**: `CallOffer` tanpa `CallAccept` + `CallLogRecord.callResult = MISSED` → trigger workflow ticket.
- **Call log panel / timeline Contact**: render dari `callLogRecords` (history) + `CallLogMessage` (entri chat) — field sudah lengkap: arah (incoming/outcome), audio/video, durasi, outcome, group, participants.
- **Notifikasi real-time & auto-reject rule** (mis. nomor blacklist → `RejectCall` otomatis).
- **Deteksi device caller** (`RemotePlatform`/`RemoteVersion`) untuk risk scoring.

**Tidak feasible lewat lib unofficial:**

- Menjawab panggilan dari UI SatuInbox, outbound dialer, call recording, IVR.
- **Jalur resmi jika itu dibutuhkan:** WhatsApp **Business Calling API** (Cloud API) — sejak pertengahan 2025 mendukung inbound/outbound voice call via **WebRTC/SIP** melalui BSP (mis. [360dialog calling](https://docs.360dialog.com/docs/waba-messaging/calling): WebRTC & SIP, tidak ke PSTN, setup per nomor; [FAQ resmi](https://developers.facebook.com/documentation/business-messaging/whatsapp/calling/faq): maks 5.000 concurrent calls per nomor, batasan negara). Ini infra VoIP bisnis resmi — beda jalur total dari protokol WA Web multi-device, dan butuh integrasi VoIP sendiri.

**Pola implementasi 3 lapis (rekomendasi):**

```mermaid
flowchart LR
    subgraph realtime [1. Real-time events]
        A[CallOffer / CallOfferNotice] --> B[Notifikasi + rule auto-reject]
        A --> C[State panggilan berjalan]
    end
    subgraph backfill [2. History sync]
        D[events.HistorySync.callLogRecords] --> E[Persist CallLogRecord ke DB call log]
    end
    subgraph chat [3. Entri chat]
        F[events.Message dgn callLogMesssage] --> G[Render entri call di timeline conversation]
    end
    E --> H[Call log panel / missed-call-to-ticket / reporting]
    B --> H
    G --> H
```

Keputusan teknis yang perlu diambil di brief #3973: (a) apakah call-log history diambil dari `callLogRecords` (perlu flag `supportCallLogHistory=true` + persistensi) atau dari entri `CallLogMessage` (lebih sederhana tapi kurang lengkap untuk group/call-link), dan (b) versi minimum whatsmeow yang menjamin default `SupportCallLogHistory: true`.

---

## 11. Sumber

**Source primer (code, verified 17 Nov 2026):**

1. [`call.go` — handleCallEvent + RejectCall](https://github.com/tulir/whatsmeow/blob/main/call.go)
2. [`types/events/call.go` — semua event call](https://github.com/tulir/whatsmeow/blob/main/types/events/call.go)
3. [`types/call.go` — BasicCallMeta / CallRemoteMeta](https://github.com/tulir/whatsmeow/blob/main/types/call.go)
4. [`client.go`](https://github.com/tulir/whatsmeow/blob/main/client.go) — stanza dispatcher (`"call": cli.handleCallEvent`)
5. [`store/clientpayload.go`](https://github.com/tulir/whatsmeow/blob/main/store/clientpayload.go) — `SupportCallLogHistory: new(true)`
6. [`proto/waSyncAction/WAWebProtobufSyncAction.proto`](https://github.com/tulir/whatsmeow/blob/main/proto/waSyncAction/WAWebProtobufSyncAction.proto) — `message CallLogRecord` (baris 140–193)
7. [`proto/waHistorySync/WAWebProtobufsHistorySync.proto`](https://github.com/tulir/whatsmeow/blob/main/proto/waHistorySync/WAWebProtobufsHistorySync.proto) — `callLogRecords = 13`
8. [`proto/waE2E/WAWebProtobufsE2E.proto`](https://github.com/tulir/whatsmeow/blob/main/proto/waE2E/WAWebProtobufsE2E.proto) — `CallLogMessage`, `BCallMessage`, `message Call`, `ScheduledCall*`, `HydratedCallButton`
9. [README whatsmeow](https://github.com/tulir/whatsmeow/blob/main/README.md) — status fitur "Calls" not implemented

**Issue & dokumentasi terkait:**

10. [whatsmeow issue #1182 — RejectCall + tctoken](https://github.com/tulir/whatsmeow/issues/1182)
11. [wamcp HISTORY_SYNC_RESEARCH](https://github.com/mmw1984/wamcp/blob/main/docs/HISTORY_SYNC_RESEARCH.md) — `supportCallLogHistory` default versi lama + `BuildHistorySyncRequest` on-demand
12. [openclaw/wacli `sync_events.go`](https://github.com/openclaw/wacli/blob/main/internal/app/sync_events.go) — contoh konsumsi `GetCallLogRecords()`
13. [PakaiWA/whatsmeow README](https://github.com/PakaiWA/whatsmeow) — pernyataan batas protokol VoIP calling

**Pembanding & jalur resmi:**

14. [Baileys docs — Calls](https://baileys.wiki/advanced/calls) — `call` event, `rejectCall`, batasan
15. [Baileys WAProto `supportCallLogHistory`](https://baileys.wiki/proto-reference/DeviceProps/interfaces/IHistorySyncConfig)
16. [360dialog — Calling (Business Calling API)](https://docs.360dialog.com/docs/waba-messaging/calling), [Meta WhatsApp Calling FAQ](https://developers.facebook.com/documentation/business-messaging/whatsapp/calling/faq)
