import { useState } from 'react'

interface Props {
  disabled?: boolean
  isStreaming?: boolean
  onSend: (text: string) => void
  onStop: () => void
}

/** Input pesan + tombol Send/Stop. */
export function ChatInput({ disabled, isStreaming, onSend, onStop }: Props) {
  const [text, setText] = useState('')

  const submit = () => {
    const t = text.trim()
    if (!t) return
    onSend(t)
    setText('')
  }

  return (
    <div className="chat-input">
      <textarea
        value={text}
        disabled={disabled}
        placeholder="Tulis pesan…"
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            submit()
          }
        }}
      />
      {isStreaming ? (
        <button onClick={onStop}>Stop</button>
      ) : (
        <button onClick={submit} disabled={disabled}>
          Send
        </button>
      )}
    </div>
  )
}
