import ReactMarkdown from 'react-markdown'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism'
import { Message } from '../models/Message'

interface Props {
  message: Message
}

/** Satu gelembung pesan. Markdown + syntax highlighting untuk code block. */
export function ChatBubble({ message }: Props) {
  const mine = message.isFromUser()

  // Belum ada token & masih streaming → tampilkan indikator "mengetik".
  if (message.isStreaming() && !message.content) {
    return (
      <div className="bubble bubble--assistant">
        <span className="typing"><i></i><i></i><i></i></span>
      </div>
    )
  }

  return (
    <div className={`bubble ${mine ? 'bubble--user' : 'bubble--assistant'}`}>
      <ReactMarkdown
        components={{
          code({ className, children, ...props }) {
            const match = /language-(\w+)/.exec(className ?? '')
            const text = String(children).replace(/\n$/, '')
            // code block (ada bahasa / multi-baris) → highlight; inline → plain
            if (match || text.includes('\n')) {
              return (
                <SyntaxHighlighter
                  style={oneDark}
                  language={match?.[1] ?? 'text'}
                  PreTag="div"
                >
                  {text}
                </SyntaxHighlighter>
              )
            }
            return (
              <code className="inline-code" {...props}>
                {children}
              </code>
            )
          },
        }}
      >
        {message.content}
      </ReactMarkdown>
      {message.status === 'streaming' && <span className="cursor">▍</span>}
      {message.status === 'cancelled' && <em className="meta">(dihentikan)</em>}
      {message.status === 'failed' && <em className="meta meta--error">(gagal)</em>}
    </div>
  )
}
