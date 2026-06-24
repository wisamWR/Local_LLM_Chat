import { ILLMBackend } from '../interfaces/ILLMBackend'
import { Message } from '../models/Message'
import { ModelInfo } from '../models/ModelInfo'
import { OllamaConnectionError } from '../errors/OllamaConnectionError'
import { ModelNotFoundError } from '../errors/ModelNotFoundError'

/**
 * POLYMORPHISM (docs §5.4): implements ILLMBackend.
 * Komunikasi HTTP/JSON ke server Ollama lokal (docs §2, §6).
 */
export class OllamaBackend implements ILLMBackend {
  constructor(private readonly baseUrl: string = 'http://localhost:11434') {}

  async checkConnection(): Promise<boolean> {
    try {
      const res = await fetch(`${this.baseUrl}/api/tags`)
      return res.ok
    } catch {
      return false
    }
  }

  async listModels(): Promise<ModelInfo[]> {
    let res: Response
    try {
      res = await fetch(`${this.baseUrl}/api/tags`)
    } catch {
      throw new OllamaConnectionError()
    }
    if (!res.ok) {
      throw new OllamaConnectionError(`Ollama merespon status ${res.status}`)
    }
    const data: OllamaTagsResponse = await res.json()
    return (data.models ?? []).map(
      (m) =>
        new ModelInfo({
          name: m.name,
          sizeBytes: m.size,
          modifiedAt: m.modified_at ? new Date(m.modified_at) : undefined,
        }),
    )
  }

  /**
   * Streaming NDJSON (docs §6). Catatan kunci: pakai `buffer` karena
   * satu chunk network bisa berisi setengah baris JSON.
   */
  async sendMessage(
    messages: Message[],
    model: string,
    signal: AbortSignal,
    onToken: (token: string) => void,
  ): Promise<void> {
    let response: Response
    try {
      response = await fetch(`${this.baseUrl}/api/chat`, {
        method: 'POST',
        signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          stream: true,
          messages: messages.map((m) => ({ role: m.role, content: m.content })),
        }),
      })
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') throw e
      throw new OllamaConnectionError()
    }

    if (!response.ok) {
      // Ollama balas 404 saat model belum di-pull → error spesifik (docs §5.2)
      if (response.status === 404) {
        throw new ModelNotFoundError(model)
      }
      throw new OllamaConnectionError(`Ollama merespon status ${response.status}`)
    }
    if (!response.body) {
      throw new OllamaConnectionError(`Ollama merespon status ${response.status}`)
    }

    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let buffer = '' // sisa baris yang belum lengkap

    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() ?? '' // simpan sisa potongan untuk chunk berikutnya

      for (const line of lines) {
        if (!line.trim()) continue
        const data = JSON.parse(line)
        const token: string = data.message?.content ?? ''
        if (token) onToken(token)
        if (data.done) return
      }
    }
  }
}

interface OllamaTagsResponse {
  models?: { name: string; size: number; modified_at?: string }[]
}
