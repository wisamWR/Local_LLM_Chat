import { Conversation } from '../models/Conversation'
import { Message } from '../models/Message'

/**
 * ABSTRACTION (docs §5.3). Kontrak persistensi.
 * Service tidak tahu data disimpan di SQLite, JSON, atau memori —
 * hanya tahu kontrak ini.
 */
export interface IChatRepository {
  saveConversation(conv: Conversation): Promise<void>
  getConversation(id: string): Promise<Conversation | null>
  getAllConversations(): Promise<Conversation[]>
  deleteConversation(id: string): Promise<void>

  saveMessage(message: Message): Promise<void>
  updateMessage(message: Message): Promise<void>
  getMessages(conversationId: string): Promise<Message[]>
}
