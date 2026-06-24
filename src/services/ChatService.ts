import { ILLMBackend } from '../interfaces/ILLMBackend'
import { IChatRepository } from '../interfaces/IChatRepository'
import { Conversation } from '../models/Conversation'
import { Message } from '../models/Message'
import { ValidationError } from '../errors/ValidationError'

/**
 * BUSINESS LOGIC chat (docs §3).
 * DEPENDENCY INJECTION (docs §5.5): backend & repository diterima lewat
 * constructor — ChatService TIDAK membuat `new OllamaBackend()` sendiri.
 */
export class ChatService {
  private abortController: AbortController | null = null

  constructor(
    private readonly backend: ILLMBackend,
    private readonly repository: IChatRepository,
  ) {}

  /**
   * Kirim pesan user, buat pesan assistant kosong, stream token via onToken.
   * Alur lengkap: docs §6. AbortController: docs §7.
   */
  async sendMessage(
    conversation: Conversation,
    userText: string,
    onToken: (assistant: Message, token: string) => void,
  ): Promise<void> {
    // 0. Validasi input (demonstrasi ValidationError, docs §10)
    const text = userText.trim()
    if (!text) {
      throw new ValidationError('Pesan tidak boleh kosong')
    }

    this.abortController = new AbortController()

    // 1. Simpan pesan user
    const userMsg = new Message({
      conversationId: conversation.id,
      role: 'user',
      content: text,
      status: 'done',
    })
    conversation.addMessage(userMsg)
    await this.repository.saveMessage(userMsg)

    // 2. Susun konteks SEBELUM placeholder assistant ditambah,
    //    supaya pesan terakhir = user (bukan assistant kosong yang bikin model lupa konteks).
    const context = this.buildContext(conversation)

    // 3. Buat pesan assistant kosong (status streaming)
    const assistantMsg = new Message({
      conversationId: conversation.id,
      role: 'assistant',
      content: '',
      status: 'streaming',
    })
    conversation.addMessage(assistantMsg)
    await this.repository.saveMessage(assistantMsg)

    try {
      await this.backend.sendMessage(
        context,
        conversation.model,
        this.abortController.signal,
        (token) => {
          assistantMsg.appendToken(token)
          onToken(assistantMsg, token)
        },
      )
      assistantMsg.markDone()
      await this.repository.updateMessage(assistantMsg)
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        // User minta berhenti — BUKAN error (docs §7)
        assistantMsg.markCancelled()
        await this.repository.updateMessage(assistantMsg)
      } else {
        assistantMsg.markFailed()
        await this.repository.updateMessage(assistantMsg)
        throw error // error sungguhan — lempar ke UI
      }
    } finally {
      this.abortController = null
    }
  }

  stopGeneration(): void {
    this.abortController?.abort()
  }

  /** Gabungkan system prompt (kalau ada) dengan riwayat pesan. */
  private buildContext(conversation: Conversation): Message[] {
    // hanya pesan final & berisi (buang placeholder kosong / yang masih streaming / gagal)
    const history = conversation
      .getMessages()
      .filter((m) => m.content.trim() && (m.status === 'done' || m.isFromUser()))
    if (conversation.systemPrompt.trim()) {
      const sys = new Message({
        conversationId: conversation.id,
        role: 'system',
        content: conversation.systemPrompt,
      })
      return [sys, ...history]
    }
    return history
  }
}
