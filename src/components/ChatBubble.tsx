import ReactMarkdown from 'react-markdown'
import { Message } from '../models/Message'

interface Props {
  message: Message
}

/** Satu gelembung pesan. Markdown rendering (docs checklist). */
export function ChatBubble({ message }: Props) {
  const mine = message.isFromUser()
  return (
    <div className={`bubble ${mine ? 'bubble--user' : 'bubble--assistant'}`}>
      <ReactMarkdown>{message.content}</ReactMarkdown>
      {message.status === 'streaming' && <span className="cursor">▍</span>}
      {message.status === 'cancelled' && <em className="meta">(dihentikan)</em>}
      {message.status === 'failed' && <em className="meta meta--error">(gagal)</em>}
    </div>
  )
}
