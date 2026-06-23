import { useEffect, useState } from 'react'
import { useServices } from '../context/AppContext'
import { useConversations } from '../hooks/useConversations'
import { useChat } from '../hooks/useChat'
import { Conversation } from '../models/Conversation'
import { ModelInfo } from '../models/ModelInfo'
import { Sidebar } from '../components/Sidebar'
import { ChatBubble } from '../components/ChatBubble'
import { ChatInput } from '../components/ChatInput'
import { ModelSelector } from '../components/ModelSelector'

/**
 * Halaman utama — merangkai semua komponen.
 * Hanya tampil & terima input; logika di service via hooks (docs §3).
 */
export function ChatPage() {
  const { backend } = useServices()
  const { conversations, create, remove, open } = useConversations()
  const [active, setActive] = useState<Conversation | null>(null)
  const [models, setModels] = useState<ModelInfo[]>([])
  const { messages, isStreaming, error, send, stop, refresh } = useChat(active)

  // Muat daftar model di awal
  useEffect(() => {
    backend
      .listModels()
      .then(setModels)
      .catch(() => setModels([])) // TODO: tampilkan pesan error koneksi
  }, [backend])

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
            </div>
            {error && <div className="chat__error">{error}</div>}
            <ChatInput
              isStreaming={isStreaming}
              onSend={send}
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
