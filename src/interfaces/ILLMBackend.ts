import { Message } from '../models/Message'
import { ModelInfo } from '../models/ModelInfo'

/**
 * ABSTRACTION + POLYMORPHISM (docs §5.3 / §5.4).
 * Kontrak backend LLM. ChatService hanya tahu interface ini —
 * implementasinya bisa Ollama, OpenAI, LM Studio, dll tanpa ubah ChatService.
 */
export interface ILLMBackend {
  listModels(): Promise<ModelInfo[]>

  /**
   * Kirim pesan dan stream token via callback `onToken`.
   * @param signal AbortSignal dari AbortController (tombol Stop).
   */
  sendMessage(
    messages: Message[],
    model: string,
    signal: AbortSignal,
    onToken: (token: string) => void,
  ): Promise<void>

  checkConnection(): Promise<boolean>
}
