import { describe, it, expect, beforeEach } from 'vitest'
import { ChatService } from './ChatService'
import { ILLMBackend } from '../interfaces/ILLMBackend'
import { IChatRepository } from '../interfaces/IChatRepository'
import { Conversation } from '../models/Conversation'
import { Message } from '../models/Message'
import { ModelInfo } from '../models/ModelInfo'
import { ValidationError } from '../errors/ValidationError'

/**
 * Test ChatService — DEPENDENCY INJECTION (docs §5.5).
 * Inti: kita SUNTIK backend & repository PALSU lewat constructor.
 * Tanpa interface + DI, test ini mustahil (harus nyalain Ollama + SQLite asli).
 * Ini bukti konkret kenapa abstraksi/DI berguna, bukan sekadar teori.
 */

/** Backend palsu: stream token yang sudah ditentukan, catat context yang diterima. */
class FakeBackend implements ILLMBackend {
  receivedContext: Message[] = []
  tokens: string[]
  abort = false // kalau true, lempar AbortError seperti tombol Stop

  constructor(tokens: string[] = ['Ha', 'lo']) {
    this.tokens = tokens
  }

  async listModels(): Promise<ModelInfo[]> {
    return []
  }

  async checkConnection(): Promise<boolean> {
    return true
  }

  async sendMessage(
    messages: Message[],
    _model: string,
    _signal: AbortSignal,
    onToken: (token: string) => void,
  ): Promise<void> {
    this.receivedContext = messages
    if (this.abort) {
      throw new DOMException('Aborted', 'AbortError')
    }
    for (const t of this.tokens) onToken(t)
  }
}

/** Repository palsu in-memory: catat urutan operasi simpan. */
class FakeRepository implements IChatRepository {
  saved: Message[] = []
  updated: Message[] = []

  async saveConversation(): Promise<void> {}
  async getConversation(): Promise<Conversation | null> {
    return null
  }
  async getAllConversations(): Promise<Conversation[]> {
    return []
  }
  async deleteConversation(): Promise<void> {}

  async saveMessage(message: Message): Promise<void> {
    this.saved.push(message)
  }
  async updateMessage(message: Message): Promise<void> {
    this.updated.push(message)
  }
  async getMessages(): Promise<Message[]> {
    return []
  }
}

describe('ChatService', () => {
  let backend: FakeBackend
  let repo: FakeRepository
  let service: ChatService
  let conv: Conversation

  beforeEach(() => {
    backend = new FakeBackend()
    repo = new FakeRepository()
    service = new ChatService(backend, repo)
    conv = new Conversation({ title: 'Tes', model: 'qwen2.5:1.5b' })
  })

  it('tolak pesan kosong dengan ValidationError', async () => {
    await expect(service.sendMessage(conv, '   ', () => {})).rejects.toThrow(ValidationError)
    // tidak ada yang disimpan kalau validasi gagal
    expect(repo.saved).toHaveLength(0)
  })

  it('happy path: simpan user + assistant, stream token, tandai done', async () => {
    const streamed: string[] = []
    await service.sendMessage(conv, 'halo', (_msg, token) => streamed.push(token))

    // token sampai ke UI lewat onToken
    expect(streamed).toEqual(['Ha', 'lo'])

    // 2 pesan disimpan: user lalu assistant placeholder
    expect(repo.saved).toHaveLength(2)
    expect(repo.saved[0].role).toBe('user')
    expect(repo.saved[0].content).toBe('halo')
    expect(repo.saved[1].role).toBe('assistant')

    // assistant di-update jadi done dengan content lengkap
    const assistant = conv.getMessages().find((m) => m.role === 'assistant')!
    expect(assistant.content).toBe('Halo')
    expect(assistant.status).toBe('done')
    expect(repo.updated[repo.updated.length - 1]).toBe(assistant)
  })

  it('input di-trim sebelum disimpan', async () => {
    await service.sendMessage(conv, '  spasi  ', () => {})
    expect(repo.saved[0].content).toBe('spasi')
  })

  it('context dikirim ke backend: pesan terakhir = user (placeholder assistant kosong dibuang)', async () => {
    await service.sendMessage(conv, 'halo', () => {})
    const ctx = backend.receivedContext
    expect(ctx[ctx.length - 1].role).toBe('user')
    // assistant kosong/streaming TIDAK ikut ke context
    expect(ctx.some((m) => m.role === 'assistant' && m.content === '')).toBe(false)
  })

  it('system prompt diselipkan di awal context', async () => {
    conv.systemPrompt = 'Jawab singkat.'
    await service.sendMessage(conv, 'halo', () => {})
    const ctx = backend.receivedContext
    expect(ctx[0].role).toBe('system')
    expect(ctx[0].content).toBe('Jawab singkat.')
  })

  it('abort (tombol Stop): tandai cancelled, BUKAN error', async () => {
    backend.abort = true
    // tidak melempar — abort dianggap aksi user normal
    await expect(service.sendMessage(conv, 'halo', () => {})).resolves.toBeUndefined()

    const assistant = conv.getMessages().find((m) => m.role === 'assistant')!
    expect(assistant.status).toBe('cancelled')
  })
})
