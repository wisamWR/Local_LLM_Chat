import { describe, it, expect } from 'vitest'
import { Message } from './Message'

/**
 * Test Message — DATA + BEHAVIOR (docs §10 no.1).
 * Bukti class Message bukan sekadar data: punya state machine via method.
 */
describe('Message', () => {
  it('default status "done" dan content kosong kalau tidak diisi', () => {
    const m = new Message({ conversationId: 'c1', role: 'user' })
    expect(m.content).toBe('')
    expect(m.status).toBe('done')
    expect(m.id).toBeTruthy() // UUID auto-generate
  })

  it('isFromUser true hanya untuk role user', () => {
    expect(new Message({ conversationId: 'c1', role: 'user' }).isFromUser()).toBe(true)
    expect(new Message({ conversationId: 'c1', role: 'assistant' }).isFromUser()).toBe(false)
    expect(new Message({ conversationId: 'c1', role: 'system' }).isFromUser()).toBe(false)
  })

  it('appendToken menumpuk token jadi content (streaming)', () => {
    const m = new Message({ conversationId: 'c1', role: 'assistant', content: '', status: 'streaming' })
    m.appendToken('Ha')
    m.appendToken('lo')
    expect(m.content).toBe('Halo')
    expect(m.isStreaming()).toBe(true)
  })

  it('transisi status: streaming -> done', () => {
    const m = new Message({ conversationId: 'c1', role: 'assistant', status: 'streaming' })
    m.markDone()
    expect(m.status).toBe('done')
    expect(m.isStreaming()).toBe(false)
  })

  it('markCancelled dan markFailed mengubah status', () => {
    const cancelled = new Message({ conversationId: 'c1', role: 'assistant', status: 'streaming' })
    cancelled.markCancelled()
    expect(cancelled.status).toBe('cancelled')

    const failed = new Message({ conversationId: 'c1', role: 'assistant', status: 'streaming' })
    failed.markFailed()
    expect(failed.status).toBe('failed')
  })
})
