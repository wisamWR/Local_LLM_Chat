# Local LLM Chat Client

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

Dibuat otomatis via migration saat app start — lihat `src-tauri/src/lib.rs`
(tabel `conversations`, `messages`).

## Status

Fungsional. Model, interface, error hierarchy, composition root, streaming chat
(`OllamaBackend.sendMessage` NDJSON), `listModels`, dan persistensi SQLite **sudah jalan**.
Sudah dites manual: kirim pesan, streaming token, stop, ganti model, system prompt, riwayat.
