import { Message } from './Message'

/**
 * Model Conversation.
 * Demonstrasi ENCAPSULATION (docs §5.1): `_messages` private,
 * hanya bisa diubah lewat method, dibaca lewat getter dengan defensive copy.
 */
export class Conversation {
  readonly id: string
  title: string
  systemPrompt: string
  model: string
  readonly createdAt: Date
  updatedAt: Date

  private _messages: Message[] = []

  constructor(params: {
    id?: string
    title: string
    systemPrompt?: string
    model: string
    createdAt?: Date
    updatedAt?: Date
  }) {
    this.id = params.id ?? crypto.randomUUID()
    this.title = params.title
    this.systemPrompt = params.systemPrompt ?? ''
    this.model = params.model
    this.createdAt = params.createdAt ?? new Date()
    this.updatedAt = params.updatedAt ?? new Date()
  }

  addMessage(message: Message): void {
    this._messages.push(message)
    this.updatedAt = new Date()
  }

  /** Defensive copy — array asli tidak bisa dimutasi dari luar class. */
  getMessages(): readonly Message[] {
    return [...this._messages]
  }

  setMessages(messages: Message[]): void {
    this._messages = [...messages]
  }

  updateTitle(title: string): void {
    this.title = title
    this.updatedAt = new Date()
  }
}
