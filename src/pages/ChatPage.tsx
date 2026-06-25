import { useEffect, useRef, useState } from 'react'
import { useServices } from '../context/AppContext'
import { useConversations } from '../hooks/useConversations'
import { useChat } from '../hooks/useChat'
import { Conversation } from '../models/Conversation'
import { ModelInfo } from '../models/ModelInfo'
import { AppError } from '../errors'
import { Sidebar } from '../components/Sidebar'
import { ChatBubble } from '../components/ChatBubble'
import { ChatInput } from '../components/ChatInput'
import { ModelSelector } from '../components/ModelSelector'
import { SystemPromptEditor } from '../components/SystemPromptEditor'
import { ConfirmDialog } from '../components/ConfirmDialog'

/**
 * Halaman utama — merangkai semua komponen.
 * Hanya tampil & terima input; logika di service via hooks (docs §3).
 */
export function ChatPage() {
  const { backend, convService } = useServices()
  const { conversations, create, remove, open, reload } = useConversations()
  const [active, setActive] = useState<Conversation | null>(null)
  const [models, setModels] = useState<ModelInfo[]>([])
  const [backendError, setBackendError] = useState<string | null>(null)
  const [showSettings, setShowSettings] = useState(false)
  const [pendingDelete, setPendingDelete] = useState<string | null>(null)
  const [, bump] = useState(0) // paksa re-render setelah mutasi `active` (ref sama)
  const forceRerender = () => bump((n) => n + 1)
  const { messages, isStreaming, error, send, stop, refresh } = useChat(active)
  const bottomRef = useRef<HTMLDivElement>(null)

  // Auto-scroll ke pesan terbaru tiap ada update (kirim / streaming token).
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isStreaming])

  // Muat daftar model di awal; tampilkan error koneksi kalau Ollama mati.
  const loadModels = () => {
    backend
      .listModels()
      .then((m) => {
        setModels(m)
        setBackendError(null)
      })
      .catch((e) => {
        setModels([])
        setBackendError(e instanceof AppError ? e.userMessage : 'Gagal terhubung ke Ollama.')
      })
  }
  useEffect(loadModels, [backend])

  const handleNew = async () => {
    const model = models[0]?.name ?? 'qwen2.5:1.5b'
    const conv = await create(model)
    setActive(conv)
    refresh(conv)
  }

  // Tampilkan modal konfirmasi (bukan window.confirm bawaan OS).
  const handleDelete = (id: string) => setPendingDelete(id)

  const confirmDelete = async () => {
    const id = pendingDelete
    setPendingDelete(null)
    if (!id) return
    await remove(id)
    if (active?.id === id) setActive(null)
  }

  const handleSelect = async (id: string) => {
    const conv = await open(id)
    if (conv) {
      setActive(conv)
      refresh(conv)
    }
  }

  // Ubah model / system prompt → mutasi object + persist ke DB + re-render.
  const handleModelChange = async (model: string) => {
    if (!active) return
    active.model = model
    forceRerender()
    await convService.updateConversation(active)
  }

  const handleSystemPromptChange = (prompt: string) => {
    if (!active) return
    active.systemPrompt = prompt
    forceRerender()
  }

  const persistSystemPrompt = async () => {
    if (active) await convService.updateConversation(active)
  }

  // Kirim pesan + auto-generate judul dari pesan user pertama.
  const handleSend = async (text: string) => {
    if (!active) return
    const isFirst = active.getMessages().length === 0
    await send(text)
    if (isFirst) {
      await convService.generateTitle(active)
      await reload()
    }
  }

  return (
    <div className="app">
      <Sidebar
        conversations={conversations}
        activeId={active?.id ?? null}
        onSelect={handleSelect}
        onNew={handleNew}
        onDelete={handleDelete}
      />
      <main className="chat">
        {backendError && (
          <div className="chat__banner">
            ⚠ {backendError}
            <button onClick={loadModels}>Coba lagi</button>
          </div>
        )}
        {active ? (
          <>
            <header className="chat__header">
              <ModelSelector
                models={models}
                value={active.model}
                onChange={handleModelChange}
              />
              <button
                className={`chat__settings-btn ${showSettings ? 'active' : ''}`}
                onClick={() => setShowSettings((s) => !s)}
              >
                ⚙ System Prompt
              </button>
            </header>
            {showSettings && (
              <div className="chat__settings" onBlur={persistSystemPrompt}>
                <SystemPromptEditor
                  value={active.systemPrompt}
                  onChange={handleSystemPromptChange}
                />
              </div>
            )}
            <div className="chat__messages">
              {messages.map((m) => (
                <ChatBubble key={m.id} message={m} />
              ))}
              <div ref={bottomRef} />
            </div>
            {error && <div className="chat__error">{error}</div>}
            <ChatInput
              isStreaming={isStreaming}
              disabled={!!backendError}
              onSend={handleSend}
              onStop={stop}
            />
          </>
        ) : (
          <div className="chat__empty">
            <h2>💬 Local LLM Chat</h2>
            <p>Pilih percakapan di samping, atau mulai yang baru.</p>
            <button className="chat__empty-btn" onClick={handleNew} disabled={!!backendError}>
              + Percakapan Baru
            </button>
          </div>
        )}
      </main>

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Hapus percakapan?"
        message="Percakapan dan seluruh pesannya akan dihapus permanen. Tindakan ini tidak bisa dibatalkan."
        confirmLabel="Hapus"
        cancelLabel="Batal"
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  )
}
