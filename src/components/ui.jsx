import { useEffect } from 'react'
import Icon from './Icon.jsx'

export function Card({ title, action, children, className = '' }) {
  return (
    <section className={`card ${className}`}>
      {(title || action) && (
        <div className="card-head">
          <h2>{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

// A row of stat blocks like the "Overview" card in the reference designs.
export function Stats({ cols = 4, children }) {
  return (
    <div className="stats" style={{ '--cols': cols }}>
      {children}
    </div>
  )
}

export function Stat({ label, value, sub, icon, tone = 'blue', subTone = '' }) {
  return (
    <div className="stat">
      <div className="stat-top">
        <span className="stat-label">{label}</span>
        <span className={`stat-ico ${tone}`}>
          <Icon name={icon} size={16} />
        </span>
      </div>
      <div className="stat-value">{value}</div>
      {sub != null && sub !== '' && <div className={`stat-sub ${subTone}`}>{sub}</div>}
    </div>
  )
}

export function StatusPill({ status }) {
  return <span className={`pill s-${status.toLowerCase()}`}>{status}</span>
}

export function Modal({ title, onClose, children }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}
