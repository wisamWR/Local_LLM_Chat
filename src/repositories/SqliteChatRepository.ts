import Database from '@tauri-apps/plugin-sql'
import { IChatRepository } from '../interfaces/IChatRepository'
import { Conversation } from '../models/Conversation'
import { Message, MessageRole, MessageStatus } from '../models/Message'
import { StorageError } from '../errors/StorageError'

/**
 * POLYMORPHISM: implements IChatRepository.
 * Persistensi SQLite lokal via @tauri-apps/plugin-sql.
 * Skema dibuat oleh migration di src-tauri/src/lib.rs (docs §9).
 */
export class SqliteChatRepository implements IChatRepository {
  private db: Database | null = null

  /** Lazy-load koneksi DB. Dipanggil di awal tiap operasi. */
  private async getDb(): Promise<Database> {
    if (!this.db) {
      try {
        this.db = await Database.load('sqlite:chat.db')
      } catch (e) {
        throw new StorageError(`Gagal membuka database: ${String(e)}`)
      }
    }
    return this.db
  }

  async saveConversation(conv: Conversation): Promise<void> {
    const db = await this.getDb()
    // TODO: INSERT OR REPLACE INTO conversations (...) VALUES ($1..$6)
    await db.execute(
      `INSERT INTO conversations (id, title, system_prompt, model, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT(id) DO UPDATE SET
         title=$2, system_prompt=$3, model=$4, updated_at=$6`,
      [
        conv.id,
        conv.title,
        conv.systemPrompt,
        conv.model,
        conv.createdAt.toISOString(),
        conv.updatedAt.toISOString(),
      ],
    )
  }

  async getConversation(id: string): Promise<Conversation | null> {
    const db = await this.getDb()
    const rows = await db.select<ConversationRow[]>(
      'SELECT * FROM conversations WHERE id = $1',
      [id],
    )
    if (rows.length === 0) return null
    return this.mapConversation(rows[0])
  }

  async getAllConversations(): Promise<Conversation[]> {
    const db = await this.getDb()
    const rows = await db.select<ConversationRow[]>(
      'SELECT * FROM conversations ORDER BY updated_at DESC',
    )
    return rows.map((r) => this.mapConversation(r))
  }

  async deleteConversation(id: string): Promise<void> {
    const db = await this.getDb()
    await db.execute('DELETE FROM conversations WHERE id = $1', [id])
  }

  async saveMessage(message: Message): Promise<void> {
    const db = await this.getDb()
    await db.execute(
      `INSERT INTO messages (id, conversation_id, role, content, status, created_at)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT(id) DO UPDATE SET content=$4, status=$5`,
      [
        message.id,
        message.conversationId,
        message.role,
        message.content,
        message.status,
        message.createdAt.toISOString(),
      ],
    )
  }

  async updateMessage(message: Message): Promise<void> {
    const db = await this.getDb()
    await db.execute('UPDATE messages SET content=$1, status=$2 WHERE id=$3', [
      message.content,
      message.status,
      message.id,
    ])
  }

  async getMessages(conversationId: string): Promise<Message[]> {
    const db = await this.getDb()
    const rows = await db.select<MessageRow[]>(
      'SELECT * FROM messages WHERE conversation_id = $1 ORDER BY created_at ASC',
      [conversationId],
    )
    return rows.map((r) => this.mapMessage(r))
  }

  // ---- mappers: row DB -> model class ----

  private mapConversation(r: ConversationRow): Conversation {
    return new Conversation({
      id: r.id,
      title: r.title,
      systemPrompt: r.system_prompt,
      model: r.model,
      createdAt: new Date(r.created_at),
      updatedAt: new Date(r.updated_at),
    })
  }

  private mapMessage(r: MessageRow): Message {
    return new Message({
      id: r.id,
      conversationId: r.conversation_id,
      role: r.role as MessageRole,
      content: r.content,
      status: r.status as MessageStatus,
      createdAt: new Date(r.created_at),
    })
  }
}

interface ConversationRow {
  id: string
  title: string
  system_prompt: string
  model: string
  created_at: string
  updated_at: string
}

interface MessageRow {
  id: string
  conversation_id: string
  role: string
  content: string
  status: string
  created_at: string
}
