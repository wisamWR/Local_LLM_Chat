import { describe, it, expect } from 'vitest'
import { Conversation } from './Conversation'
import { Message } from './Message'

/**
 * Test Conversation — ENCAPSULATION (docs §5.1).
 * Bukti `_messages` tidak bisa dimutasi dari luar (defensive copy).
 */
describe('Conversation', () => {
  const make = () => new Conversation({ title: 'Tes', model: 'qwen2.5:1.5b' })

  it('mulai tanpa pesan, generate id & timestamp', () => {
    const c = make()
    expect(c.getMessages()).toHaveLength(0)
    expect(c.id).toBeTruthy()
    expect(c.systemPrompt).toBe('') // default
  })

  it('addMessage menambah pesan dan update updatedAt', () => {
    const c = make()
    const before = c.updatedAt
    c.addMessage(new Message({ conversationId: c.id, role: 'user', content: 'hai' }))
    expect(c.getMessages()).toHaveLength(1)
    expect(c.updatedAt.getTime()).toBeGreaterThanOrEqual(before.getTime())
  })

  it('getMessages mengembalikan defensive copy — array internal tidak bocor', () => {
    const c = make()
    c.addMessage(new Message({ conversationId: c.id, role: 'user', content: 'satu' }))

    const snapshot = c.getMessages() as Message[]
    snapshot.push(new Message({ conversationId: c.id, role: 'user', content: 'selundupan' }))

    // mutasi array hasil getMessages TIDAK mempengaruhi state internal
    expect(c.getMessages()).toHaveLength(1)
  })

  it('setMessages mengganti isi dengan salinan baru', () => {
    const c = make()
    const msgs = [new Message({ conversationId: c.id, role: 'user', content: 'a' })]
    c.setMessages(msgs)

    // mutasi array sumber setelah setMessages tidak mengubah conversation
    msgs.push(new Message({ conversationId: c.id, role: 'user', content: 'b' }))
    expect(c.getMessages()).toHaveLength(1)
  })

  it('updateTitle mengubah judul', () => {
    const c = make()
    c.updateTitle('Judul Baru')
    expect(c.title).toBe('Judul Baru')
  })
})
