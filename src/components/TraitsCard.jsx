import { Card } from './ui.jsx'
import TraitField from './TraitField.jsx'
import { useStore } from '../data/store.jsx'

// Fill in the custom traits for one university or one course.
export default function TraitsCard({ scope, values = {}, onSet, title }) {
  const { traits } = useStore()
  const mine = traits.filter((t) => t.scope === scope)
  return (
    <Card title={title}>
      {mine.length === 0 ? (
        <p className="muted">
          No {scope} traits yet. Add some in <a className="ext" href="#/settings">Settings</a>, like “Scholarship” or “Campus visit”.
        </p>
      ) : (
        <dl className="trait-list">
          {mine.map((t) => (
            <div key={t.id} style={{ display: 'contents' }}>
              <dt>{t.name}</dt>
              <dd>
                <TraitField trait={t} value={values[t.id]} onChange={(v) => onSet(t.id, v)} />
              </dd>
            </div>
          ))}
        </dl>
      )}
    </Card>
  )
}
