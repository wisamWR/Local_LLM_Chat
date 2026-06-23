import { IChatRepository } from '../interfaces/IChatRepository'
import { Conversation } from '../models/Conversation'

/**
 * Business logic untuk manajemen percakapan.
 * DEPENDENCY INJECTION: repository lewat constructor.
 */
export class ConversationService {
  constructor(private readonly repository: IChatRepository) {}

  async createConversation(model: string, systemPrompt = ''): Promise<Conversation> {
    const conv = new Conversation({
      title: 'Percakapan Baru',
      model,
      systemPrompt,
    })
    await this.repository.saveConversation(conv)
    return conv
  }

  async getAll(): Promise<Conversation[]> {
    return this.repository.getAllConversations()
  }

  async load(id: string): Promise<Conversation | null> {
    const conv = await this.repository.getConversation(id)
    if (!conv) return null
    const messages = await this.repository.getMessages(id)
    conv.setMessages(messages)
    return conv
  }

  async deleteConversation(id: string): Promise<void> {
    await this.repository.deleteConversation(id)
  }

  /** Judul otomatis dari pesan user pertama (potong ~40 char). */
  async generateTitle(conv: Conversation): Promise<void> {
    const firstUser = conv.getMessages().find((m) => m.isFromUser())
    if (!firstUser) return
    const title = firstUser.content.slice(0, 40).trim() || 'Percakapan Baru'
    conv.updateTitle(title)
    await this.repository.saveConversation(conv)
  }
}
