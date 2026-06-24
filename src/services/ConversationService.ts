import { IChatRepository } from '../interfaces/IChatRepository'
import { ILLMBackend } from '../interfaces/ILLMBackend'
import { Conversation } from '../models/Conversation'
import { Message } from '../models/Message'

/**
 * Business logic untuk manajemen percakapan.
 * DEPENDENCY INJECTION: repository & backend lewat constructor.
 */
export class ConversationService {
  constructor(
    private readonly repository: IChatRepository,
    private readonly backend: ILLMBackend,
  ) {}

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

  /** Simpan perubahan metadata percakapan (system prompt, model, dll). */
  async updateConversation(conv: Conversation): Promise<void> {
    await this.repository.saveConversation(conv)
  }

  /**
   * Generate judul ringkas via LLM lokal (Ollama) berdasarkan isi chat.
   * Fallback ke potongan pesan user pertama kalau LLM gagal/kosong.
   */
  async generateTitle(conv: Conversation): Promise<void> {
    const firstUser = conv.getMessages().find((m) => m.isFromUser())
    if (!firstUser) return

    let title = ''
    try {
      title = await this.askLLMForTitle(conv)
    } catch {
      title = '' // jatuh ke fallback di bawah
    }

    if (!title) {
      title = ConversationService.truncateAtWord(firstUser.content, 40)
    }
    conv.updateTitle(title)
    await this.repository.saveConversation(conv)
  }

  /** Minta model lokal bikin judul singkat. Token di-accumulate jadi satu string. */
  private async askLLMForTitle(conv: Conversation): Promise<string> {
    const firstUser = conv.getMessages().find((m) => m.isFromUser())
    const firstAssistant = conv.getMessages().find((m) => m.role === 'assistant' && m.status === 'done')

    const prompt = new Message({
      conversationId: conv.id,
      role: 'user',
      content:
        'Buat judul SANGAT singkat (maksimal 6 kata, tanpa tanda kutip, tanpa titik) ' +
        'yang merangkum topik percakapan berikut. Jawab HANYA judulnya.\n\n' +
        `User: ${firstUser?.content ?? ''}\n` +
        (firstAssistant ? `Asisten: ${firstAssistant.content.slice(0, 300)}\n` : ''),
    })

    let raw = ''
    const controller = new AbortController()
    await this.backend.sendMessage([prompt], conv.model, controller.signal, (t) => {
      raw += t
    })

    return ConversationService.sanitizeTitle(raw)
  }

  /** Bersihkan output model: ambil 1 baris, buang kutip/titik, batasi panjang. */
  private static sanitizeTitle(raw: string): string {
    let t = raw.trim().split('\n')[0] ?? ''
    t = t.replace(/^["'`]+|["'`]+$/g, '').replace(/[.…]+$/g, '').trim()
    if (!t) return ''
    return ConversationService.truncateAtWord(t, 50)
  }

  /** Potong teks di spasi terdekat sebelum `max`, tambah '…' kalau terpotong. */
  private static truncateAtWord(text: string, max: number): string {
    const clean = text.replace(/\s+/g, ' ').trim()
    if (!clean) return 'Percakapan Baru'
    if (clean.length <= max) return clean
    const slice = clean.slice(0, max)
    const lastSpace = slice.lastIndexOf(' ')
    const cut = lastSpace > max * 0.5 ? slice.slice(0, lastSpace) : slice
    return cut.trimEnd() + '…'
  }
}
