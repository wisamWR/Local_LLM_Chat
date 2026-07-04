# Local LLM Chat Client

Aplikasi desktop **chat dengan LLM yang berjalan 100% lokal** (via [Ollama](https://ollama.com)) —
tanpa cloud, tanpa API key, data tersimpan di mesin sendiri. Dibangun dengan
**TypeScript + Tauri + React + SQLite** untuk mata kuliah Pemrograman Berorientasi Objek (PBO).

> Studi kasus PBO — fokus pada arsitektur berlapis & penerapan konsep OOP.

## Fitur

- **Chat streaming realtime** — token muncul bertahap (NDJSON stream), bukan sekaligus.
- **Multi-percakapan (CRUD penuh)** — buat, buka, ganti judul, hapus percakapan; semua persist.
- **Riwayat tersimpan (SQLite)** — tutup app, buka lagi, semua chat masih ada.
- **Judul otomatis** — LLM lokal meringkas isi chat jadi judul singkat (fallback ke potongan pesan user).
- **System prompt per percakapan** — atur persona/instruksi model, tersimpan per chat.
- **Pilih model** — dropdown model yang ter-install di Ollama (nama + ukuran).
- **Tombol Stop** — hentikan generasi di tengah jalan (`AbortController`), ditandai `cancelled` (bukan error).
- **Markdown + syntax highlighting** — blok kode berwarna, list/bold ter-render.
- **Error handling ramah** — Ollama mati, model belum di-pull, DB gagal → pesan jelas, bukan crash.

## Prasyarat

- Node.js 20+, Rust/Cargo, Tauri prerequisites (WebView2 — sudah ada di Windows 11)
- [Ollama](https://ollama.com) jalan lokal:
  ```bash
  ollama serve
  ollama pull qwen2.5:1.5b
  ```

## Jalankan

```bash
npm install
npm run tauri dev      # desktop app (Tauri)
# atau frontend saja:
npm run dev
```

## Cara pakai (walkthrough)

1. Pastikan `ollama serve` jalan & model sudah di-`pull`. Jika Ollama mati → banner ⚠ muncul, input disabled.
2. Klik **+ Percakapan Baru** → area chat kosong terbuka.
3. (Opsional) Klik **⚙ System Prompt** → isi instruksi (mis. "Jawab dalam Bahasa Inggris") → klik di luar untuk simpan.
4. (Opsional) Pilih **model** di dropdown header.
5. Ketik pesan + Enter → indikator *mengetik* muncul, lalu balasan streaming token-per-token.
6. Setelah balasan pertama, **judul sidebar** otomatis terisi (LLM-generated).
7. Butuh berhenti? Klik **Stop** saat streaming → teks berhenti, label *(dihentikan)*.
8. Hapus chat: klik **×** di sidebar → konfirmasi → terhapus permanen (cascade ke pesan).
9. Tutup & buka ulang app → semua percakapan + pesan masih ada (persistensi SQLite).


## Arsitektur (Layered — dependency mengalir ke bawah)

UI tidak tahu Ollama/SQLite. Service hanya kenal **interface**, bukan implementasi.
Implementasi konkret dirakit di satu tempat (composition root, [`src/main.tsx`](src/main.tsx)).

```mermaid
flowchart TD
  UI["React UI<br/>components/ · pages/"]
  Hooks["Hooks<br/>useChat · useConversations"]
  Svc["Services (business logic)<br/>ChatService · ConversationService"]
  IBackend["«interface»<br/>ILLMBackend"]
  IRepo["«interface»<br/>IChatRepository"]
  Ollama["OllamaBackend<br/>→ localhost:11434"]
  Sqlite["SqliteChatRepository<br/>→ chat.db"]

  UI --> Hooks --> Svc
  Svc --> IBackend
  Svc --> IRepo
  IBackend -.implements.- Ollama
  IRepo -.implements.- Sqlite
```

**State management:** state dipegang React hooks (`useChat`, `useConversations`) + `AppContext`
(dependency injection ke React tree). Komponen **tidak** akses service langsung — selalu lewat hook.

## CRUD & operasi database

Semua akses DB lewat `IChatRepository` → `SqliteChatRepository` (param query, anti SQL-injection).

| Operasi | Method | Lokasi |
|---------|--------|--------|
| **Create** conversation | `createConversation` → `saveConversation` | [ConversationService.ts:16](src/services/ConversationService.ts#L16) |
| **Read** (list / detail) | `getAll` · `load` · `getMessages` | [ConversationService.ts:26-36](src/services/ConversationService.ts#L26-L36) |
| **Update** (judul / model / system prompt / status pesan) | `updateConversation` · `updateMessage` | [ConversationService.ts:43](src/services/ConversationService.ts#L43) · [SqliteChatRepository.ts:86](src/repositories/SqliteChatRepository.ts#L86) |
| **Delete** (cascade ke pesan) | `deleteConversation` | [ConversationService.ts:38](src/services/ConversationService.ts#L38) |
| **Create** message + **upsert** | `saveMessage` (`ON CONFLICT DO UPDATE`) | [SqliteChatRepository.ts:69](src/repositories/SqliteChatRepository.ts#L69) |

## API integration (Ollama)

`OllamaBackend` bicara HTTP/JSON ke server lokal `http://localhost:11434`:

- `GET /api/tags` — daftar model (`listModels`, `checkConnection`)
- `POST /api/chat` (`stream: true`) — kirim pesan, baca **NDJSON** baris-per-baris

> "Lokal" bukan berarti tanpa API — Ollama server HTTP di `localhost`, dipanggil persis seperti API cloud.

## Alur kirim pesan (streaming)

jalur token dari UI → model → balik ke UI.

```mermaid
sequenceDiagram
  participant U as User
  participant H as useChat
  participant S as ChatService
  participant B as OllamaBackend
  participant R as SqliteChatRepository

  U->>H: ketik pesan + Enter
  H->>S: sendMessage(conv, text, onToken)
  S->>R: saveMessage(userMsg)
  S->>S: buildContext (system prompt + riwayat)
  S->>B: sendMessage(context, model, signal, onToken)
  loop tiap token (NDJSON stream)
    B-->>S: onToken(token)
    S-->>H: update UI realtime
  end
  S->>R: updateMessage(assistantMsg = done)
```

Tombol **Stop** → `AbortController.abort()` → `OllamaBackend` berhenti, pesan ditandai
`cancelled` (bukan error). Lihat [src/services/ChatService.ts:73-85](src/services/ChatService.ts#L73-L85).

> Kenapa perlu `buffer` di streaming reader? Satu chunk network bisa berisi setengah baris JSON —
> buffer menyimpan sisa potongan, disambung ke chunk berikutnya. Detail: [OllamaBackend.ts:82-102](src/services/OllamaBackend.ts#L82-L102).

## Peta OOP

| Konsep | Lokasi | Inti |
|--------|--------|------|
| **Encapsulation** | [Conversation.ts:16-42](src/models/Conversation.ts#L16-L42) | `_messages` private, hanya bisa diubah via method; getter kembalikan defensive copy |
| **Abstraction** | [ILLMBackend.ts](src/interfaces/ILLMBackend.ts) · [IChatRepository.ts](src/interfaces/IChatRepository.ts) | service bergantung pada kontrak, bukan implementasi |
| **Inheritance** | [AppError.ts](src/errors/AppError.ts) → [errors/](src/errors/) | abstract base; 4 turunan: `Validation`, `OllamaConnection`, `ModelNotFound`, `Storage` |
| **Polymorphism** | [OllamaBackend.ts:11](src/services/OllamaBackend.ts#L11) · [SqliteChatRepository.ts:12](src/repositories/SqliteChatRepository.ts#L12) | `implements` interface; bisa diganti backend lain tanpa ubah service |
| **Dependency Injection** | [ChatService.ts:15-18](src/services/ChatService.ts#L15-L18) | dependency masuk via constructor, dirakit di [main.tsx](src/main.tsx) |
| **Data + behavior** | [Message.ts](src/models/Message.ts) | class (bukan plain type): `appendToken`, `markDone`, `markCancelled`, dst |

## Error handling

Semua error turunan `AppError` → UI cukup satu cek `instanceof AppError` + `userMessage`
yang ramah user. Lihat [src/errors/](src/errors/).

| Error | Kapan dilempar |
|-------|----------------|
| `ValidationError` | input pesan kosong |
| `OllamaConnectionError` | Ollama mati / status non-OK |
| `ModelNotFoundError` | model belum di-`pull` (HTTP 404) |
| `StorageError` | gagal buka/akses SQLite |

## Skema SQLite

Dibuat otomatis via migration saat app start ([`src-tauri/src/lib.rs`](src-tauri/src/lib.rs)).

```sql
CREATE TABLE conversations (
  id            TEXT PRIMARY KEY,
  title         TEXT NOT NULL,
  system_prompt TEXT NOT NULL DEFAULT '',
  model         TEXT NOT NULL,
  created_at    TEXT NOT NULL,
  updated_at    TEXT NOT NULL
);

CREATE TABLE messages (
  id              TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  role            TEXT NOT NULL CHECK(role IN ('system','user','assistant')),
  content         TEXT NOT NULL,
  status          TEXT NOT NULL DEFAULT 'done',
  created_at      TEXT NOT NULL
);
```

## Testing

Unit test pakai [Vitest](https://vitest.dev):

```bash
npm test          # jalankan sekali
npm run test:watch
```

Coverage saat ini (business logic murni, tanpa Ollama/DB nyata):

| File uji | Yang dites |
|----------|-----------|
| [Message.test.ts](src/models/Message.test.ts) | behavior model: `appendToken`, transisi status |
| [Conversation.test.ts](src/models/Conversation.test.ts) | encapsulation `_messages`, defensive copy |
| [ChatService.test.ts](src/services/ChatService.test.ts) | alur kirim pesan pakai backend & repository **mock** (bukti DI mempermudah test) |

## Struktur folder

```
src/
├── models/         Message, Conversation, ModelInfo   (class + behavior)
├── interfaces/     ILLMBackend, IChatRepository        (kontrak)
├── errors/         AppError + 4 turunan               (inheritance)
├── services/       ChatService, ConversationService, OllamaBackend
├── repositories/   SqliteChatRepository
├── hooks/          useChat, useConversations           (React ↔ Service)
├── context/        AppContext                          (DI ke React tree)
├── components/     Sidebar, ChatBubble, ChatInput, ModelSelector,
│                   SystemPromptEditor, ConfirmDialog
├── pages/          ChatPage
└── main.tsx        COMPOSITION ROOT (wiring semua object)
```

## Status

Fungsional. Model, interface, error hierarchy, composition root, streaming chat
(`OllamaBackend.sendMessage` NDJSON), `listModels`, CRUD percakapan/pesan, judul otomatis,
dan persistensi SQLite **sudah jalan**. Diuji: unit test (Vitest) + manual checklist
(kirim pesan, streaming, stop, ganti model, system prompt, hapus, riwayat).
