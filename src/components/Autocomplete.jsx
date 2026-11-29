import { useState } from 'react'

// Text input with a suggestion list that filters as you type (own dropdown, so it looks the same in every browser).
// Free text is always allowed; picking a suggestion just fills the input.
export default function Autocomplete({ value, onChange, options, placeholder, autoFocus, label }) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)

  const q = value.trim().toLowerCase()
  const shown = options.filter((o) => o.toLowerCase().includes(q) && o.toLowerCase() !== q).slice(0, 8)
  const visible = open && shown.length > 0

  const pick = (o) => {
    onChange(o)
    setOpen(false)
    setActive(-1)
  }

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setOpen(true)
      setActive((a) => Math.min(a + 1, shown.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => Math.max(a - 1, 0))
    } else if (e.key === 'Enter' && visible && active >= 0) {
      e.preventDefault() // pick the suggestion instead of submitting the form
      pick(shown[active])
    } else if (e.key === 'Escape' && visible) {
      e.stopPropagation() // close the list, not the whole dialog
      setOpen(false)
    }
  }

  return (
    <div className="ac">
      <input
        value={value}
        placeholder={placeholder}
        autoFocus={autoFocus}
        autoComplete="off"
        role="combobox"
        aria-label={label}
        aria-expanded={visible}
        onChange={(e) => {
          onChange(e.target.value)
          setOpen(true)
          setActive(-1)
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
      />
      {visible && (
        <ul className="ac-list" role="listbox">
          {shown.map((o, i) => (
            // onMouseDown (not click) so it fires before the input loses focus and closes the list
            <li key={o} role="option" aria-selected={i === active} className={i === active ? 'on' : ''} onMouseDown={(e) => { e.preventDefault(); pick(o) }} onMouseEnter={() => setActive(i)}>
              {o}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
