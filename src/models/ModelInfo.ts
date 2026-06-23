/**
 * Model info dari endpoint Ollama `GET /api/tags`.
 */
export class ModelInfo {
  readonly name: string
  readonly sizeBytes: number
  readonly modifiedAt: Date

  constructor(params: { name: string; sizeBytes?: number; modifiedAt?: Date }) {
    this.name = params.name
    this.sizeBytes = params.sizeBytes ?? 0
    this.modifiedAt = params.modifiedAt ?? new Date()
  }

  /** Ukuran dalam GB, dibulatkan 2 desimal — untuk ditampilkan di UI. */
  sizeGB(): number {
    return Math.round((this.sizeBytes / 1e9) * 100) / 100
  }
}
