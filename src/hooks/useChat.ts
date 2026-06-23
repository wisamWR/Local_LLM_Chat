import { useState, useCallback } from 'react'
import { useServices } from '../context/AppContext'
import { Conversation } from '../models/Conversation'
import { Message } from '../models/Message'
import { AppError } from '../errors'

/**
 * Jembatan React <-> ChatService (docs §3).
 * Komponen TIDAK akses service langsung untuk kirim pesan — lewat hook ini.
 */
export function useChat(conversation: Conversation | null) {
  const { chatService } = useServices()
  const [messages, setMessages] = useState<Message[]>([])
  const [isStreaming, setIsStreaming] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback((conv: Conversation) => {
    setMessages([...conv.getMessages()])
  }, [])

  const send = useCallback(
    async (text: string) => {
      if (!conversation) return
      setError(null)
      setIsStreaming(true)
      try {
        await chatService.sendMessage(conversation, text, (_assistant) => {
          // tiap token: snapshot baru agar React re-render (docs §6)
          setMessages([...conversation.getMessages()])
        })
      } catch (e) {
        setError(e instanceof AppError ? e.userMessage : 'Terjadi kesalahan tak terduga.')
      } finally {
        setIsStreaming(false)
        setMessages([...conversation.getMessages()])
      }
    },
    [chatService, conversation],
  )

  const stop = useCallback(() => chatService.stopGeneration(), [chatService])

  return { messages, isStreaming, error, send, stop, refresh }
}
