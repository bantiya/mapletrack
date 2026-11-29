import { useEffect, useState } from 'react'

// Editor for one trait value. Dropdowns save as soon as you pick; text and number save when you leave the box.
export default function TraitField({ trait, value, onChange }) {
  const [draft, setDraft] = useState(value ?? '')
  useEffect(() => setDraft(value ?? ''), [value])

  if (trait.type === 'yesno' || trait.type === 'choice') {
    const opts = trait.type === 'yesno' ? ['Yes', 'No'] : trait.options || []
    return (
      <select className="field sm" value={value ?? ''} onChange={(e) => onChange(e.target.value)} aria-label={trait.name}>
        <option value="">Not set</option>
        {opts.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    )
  }
  const commit = () => {
    const v = trait.type === 'number' ? draft.trim() : draft.trim()
    if (v !== (value ?? '')) onChange(v)
  }
  return (
    <input
      className="field sm"
      type={trait.type === 'number' ? 'number' : 'text'}
      step="any"
      value={draft}
      placeholder="Not set"
      aria-label={trait.name}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
    />
  )
}
