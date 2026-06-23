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

  const handleSelect = async (id: string) => {
    const conv = await open(id)
    if (conv) {
      setActive(conv)
      refresh(conv)
    }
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
        onDelete={remove}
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
                onChange={(m) => {
                  active.model = m
                  setActive(
                    Object.assign(
                      Object.create(Object.getPrototypeOf(active)),
                      active,
                    ),
                  )
                }}
              />
            </header>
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
          <div className="chat__empty">Pilih atau buat percakapan baru.</div>
        )}
      </main>
    </div>
  )
}
