import { AppError } from './AppError'

export class ModelNotFoundError extends AppError {
  readonly code = 'MODEL_NOT_FOUND'

  constructor(public readonly modelName: string) {
    super(`Model ${modelName} tidak ditemukan`)
  }

  get userMessage(): string {
    return `Model belum di-pull. Jalankan: ollama pull ${this.modelName}`
  }
}
