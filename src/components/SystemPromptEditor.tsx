interface Props {
  value: string
  onChange: (prompt: string) => void
}

/** Editor system prompt per percakapan (docs checklist). */
export function SystemPromptEditor({ value, onChange }: Props) {
  return (
    <div className="system-prompt">
      <label>System Prompt</label>
      <textarea
        value={value}
        placeholder="Contoh: Kamu asisten yang menjawab dalam Bahasa Indonesia."
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  )
}
