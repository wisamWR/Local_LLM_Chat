import { createContext, useContext } from 'react'
import { ChatService } from '../services/ChatService'
import { ConversationService } from '../services/ConversationService'
import { ILLMBackend } from '../interfaces/ILLMBackend'

/**
 * Wadah dependency yang dirakit di composition root (main.tsx).
 * Hooks/komponen ambil service dari sini lewat `useServices()`.
 */
export interface AppServices {
  chatService: ChatService
  convService: ConversationService
  backend: ILLMBackend
}

export const AppContext = createContext<AppServices | null>(null)

export function useServices(): AppServices {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useServices harus dipakai di dalam <AppContext.Provider>')
  return ctx
}
