# Local LLM Chat Client

Tugas PBO (Semester 4, Udinus) — desktop chat client untuk LLM lokal via **Ollama**.
Stack: **TypeScript + Tauri + React + SQLite**. Konteks & rancangan lengkap: [`docs/RANGKUMAN-PROJECT-PBO-LOCAL-LLM.md`](docs/RANGKUMAN-PROJECT-PBO-LOCAL-LLM.md).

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

```
React UI (components/, pages/)
  → Hooks (useChat, useConversations)
    → Services (ChatService, ConversationService)   ← business logic
      → ILLMBackend (OllamaBackend)  |  IChatRepository (SqliteChatRepository)
        → localhost:11434 (Ollama)   |  chat.db (SQLite)
```

Wiring semua object ada di **composition root**: [`src/main.tsx`](src/main.tsx).

## Peta OOP (untuk presentasi)

| Konsep | Lokasi |
|--------|--------|
| Encapsulation | `Conversation._messages` private + getter defensif — [src/models/Conversation.ts](src/models/Conversation.ts) |
| Inheritance | `AppError` abstract + turunannya — [src/errors/](src/errors/) |
| Abstraction | `ILLMBackend`, `IChatRepository` — [src/interfaces/](src/interfaces/) |
| Polymorphism | `OllamaBackend implements ILLMBackend` — [src/services/OllamaBackend.ts](src/services/OllamaBackend.ts) |
| Dependency Injection | service terima dependency via constructor; dirakit di [src/main.tsx](src/main.tsx) |

## Status

Scaffold + skeleton. Model, interface, error hierarchy, dan composition root **sudah jadi**.
Streaming `OllamaBackend.sendMessage()` sudah terimplementasi; `listModels()` dan
beberapa method repository masih bertanda `TODO`. Urutan kerja: lihat checklist §12 di docs.

## Skema SQLite

Dibuat otomatis via migration saat app start — lihat `src-tauri/src/lib.rs` (tabel `conversations`, `messages`).
