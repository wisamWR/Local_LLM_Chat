import { useState, useEffect, useCallback } from 'react'
import { useServices } from '../context/AppContext'
import { Conversation } from '../models/Conversation'

/**
 * Jembatan React <-> ConversationService.
 */
export function useConversations() {
  const { convService } = useServices()
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [loading, setLoading] = useState(false)

  const reload = useCallback(async () => {
    setLoading(true)
    try {
      setConversations(await convService.getAll())
    } finally {
      setLoading(false)
    }
  }, [convService])

  useEffect(() => {
    void reload()
  }, [reload])

  const create = useCallback(
    async (model: string, systemPrompt = '') => {
      const conv = await convService.createConversation(model, systemPrompt)
      await reload()
      return conv
    },
    [convService, reload],
  )

  const remove = useCallback(
    async (id: string) => {
      await convService.deleteConversation(id)
      await reload()
    },
    [convService, reload],
  )

  const open = useCallback((id: string) => convService.load(id), [convService])

  return { conversations, loading, reload, create, remove, open }
}
