import { ModelInfo } from '../models/ModelInfo'

interface Props {
  models: ModelInfo[]
  value: string
  onChange: (model: string) => void
}

/** Dropdown pilih model dari hasil OllamaBackend.listModels(). */
export function ModelSelector({ models, value, onChange }: Props) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)}>
      {models.length === 0 && <option value="">(tidak ada model)</option>}
      {models.map((m) => (
        <option key={m.name} value={m.name}>
          {m.name} ({m.sizeGB()} GB)
        </option>
      ))}
    </select>
  )
}
