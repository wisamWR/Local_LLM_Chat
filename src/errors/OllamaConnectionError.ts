import { AppError } from './AppError'

export class OllamaConnectionError extends AppError {
  readonly code = 'OLLAMA_CONNECTION_ERROR'
  readonly userMessage = 'Ollama belum berjalan. Jalankan: ollama serve'

  constructor(message = 'Gagal terhubung ke Ollama') {
    super(message)
  }
}
