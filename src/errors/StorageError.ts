import { AppError } from './AppError'

export class StorageError extends AppError {
  readonly code = 'STORAGE_ERROR'
  readonly userMessage = 'Gagal menyimpan/membaca data lokal.'

  constructor(message = 'Operasi penyimpanan gagal') {
    super(message)
  }
}
