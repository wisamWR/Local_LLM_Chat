import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './App.css'

// ===== COMPOSITION ROOT (docs §5.5) =====
// Semua object dibuat & disambungkan DI SINI. Dependency dioper lewat
// constructor (Dependency Injection manual). Tidak ada `new` di dalam service.
import { AppContext, AppServices } from './context/AppContext'
import { ILLMBackend } from './interfaces/ILLMBackend'
import { IChatRepository } from './interfaces/IChatRepository'
import { OllamaBackend } from './services/OllamaBackend'
import { SqliteChatRepository } from './repositories/SqliteChatRepository'
import { ChatService } from './services/ChatService'
import { ConversationService } from './services/ConversationService'

const backend: ILLMBackend = new OllamaBackend('http://localhost:11434')
const repository: IChatRepository = new SqliteChatRepository()
const chatService = new ChatService(backend, repository)
const convService = new ConversationService(repository, backend)

const services: AppServices = { chatService, convService, backend }

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <AppContext.Provider value={services}>
      <App />
    </AppContext.Provider>
  </React.StrictMode>,
)
