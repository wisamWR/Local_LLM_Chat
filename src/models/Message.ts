export type MessageRole = 'system' | 'user' | 'assistant'
export type MessageStatus = 'sending' | 'streaming' | 'done' | 'failed' | 'cancelled'

/**
 * Model Message — pakai CLASS (bukan type) agar punya behavior/method.
 * Demonstrasi OOP: data + perilaku jadi satu (docs §10 no.1).
 */
export class Message {
  readonly id: string
  readonly conversationId: string
  role: MessageRole
  content: string
  status: MessageStatus
  readonly createdAt: Date

  constructor(params: {
    id?: string
    conversationId: string
    role: MessageRole
    content?: string
    status?: MessageStatus
    createdAt?: Date
  }) {
    this.id = params.id ?? crypto.randomUUID()
    this.conversationId = params.conversationId
    this.role = params.role
    this.content = params.content ?? ''
    this.status = params.status ?? 'done'
    this.createdAt = params.createdAt ?? new Date()
  }

  isFromUser(): boolean {
    return this.role === 'user'
  }

  isStreaming(): boolean {
    return this.status === 'streaming'
  }

  appendToken(token: string): void {
    this.content += token
  }

  markStreaming(): void {
    this.status = 'streaming'
  }

  markDone(): void {
    this.status = 'done'
  }

  markFailed(): void {
    this.status = 'failed'
  }

  markCancelled(): void {
    this.status = 'cancelled'
  }
}
