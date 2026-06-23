import { AppError } from './AppError'

export class ValidationError extends AppError {
  readonly code = 'VALIDATION_ERROR'
  readonly userMessage = 'Input tidak valid.'

  constructor(message = 'Validasi gagal') {
    super(message)
  }
}
