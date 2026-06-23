/**
 * INHERITANCE (docs §5.2). Abstract base class semua error aplikasi.
 * UI cukup satu blok `catch (e instanceof AppError)` untuk semua jenis error.
 */
export abstract class AppError extends Error {
  abstract readonly code: string
  /** Pesan ramah untuk user (bukan untuk developer). */
  abstract readonly userMessage: string

  constructor(message: string) {
    super(message)
    this.name = this.constructor.name
  }
}
