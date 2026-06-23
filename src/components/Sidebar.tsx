import { Conversation } from '../models/Conversation'

interface Props {
  conversations: Conversation[]
  activeId: string | null
  onSelect: (id: string) => void
  onNew: () => void
  onDelete: (id: string) => void
}

/** Daftar percakapan + tombol baru. */
export function Sidebar({ conversations, activeId, onSelect, onNew, onDelete }: Props) {
  return (
    <aside className="sidebar">
      <button className="sidebar__new" onClick={onNew}>
        + Percakapan Baru
      </button>
      <ul>
        {conversations.map((c) => (
          <li
            key={c.id}
            className={c.id === activeId ? 'active' : ''}
            onClick={() => onSelect(c.id)}
          >
            <span>{c.title}</span>
            <button
              onClick={(e) => {
                e.stopPropagation()
                onDelete(c.id)
              }}
            >
              ×
            </button>
          </li>
        ))}
      </ul>
    </aside>
  )
}
