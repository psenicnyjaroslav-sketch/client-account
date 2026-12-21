import { Check, ClipboardCheck, FileCheck2, Package, Search } from 'lucide-react'
import { stages, type Stage } from '../order'

const icons = [ClipboardCheck, Search, FileCheck2, Package]

type Props = {
  stage: Stage
  title: string
  detail: string
}

export function OrderProgress({ stage, title, detail }: Props) {
  const activeIndex = stages.findIndex(({ id }) => id === stage)

  return (
    <section className="card progress-card" aria-labelledby="progress-heading">
      <div className="flex items-center justify-between gap-3">
        <h2 id="progress-heading">Обработка заявки</h2>
        <span className="step-count">Этап {activeIndex + 1} из {stages.length}</span>
      </div>
      <ol className="stepper" aria-label="Этапы обработки">
        {stages.map(({ id, label }, index) => {
          const done = index < activeIndex
          const active = id === stage
          const Icon = done ? Check : icons[index]

          return (
            <li
              key={id}
              className={done ? 'step done' : active ? 'step active' : 'step'}
              aria-current={active ? 'step' : undefined}
            >
              <span className="step-icon"><Icon size={19} aria-hidden="true" /></span>
              <span className="step-label">{label}</span>
              <span className="sr-only">{done ? ' — завершён' : active ? ' — текущий' : ' — предстоит'}</span>
            </li>
          )
        })}
      </ol>
      <div className="next-action" role="status" aria-atomic="true">
        <span className="action-marker" aria-hidden="true" />
        <div>
          <p className="action-title">{title}</p>
          <p className="action-detail">{detail}</p>
        </div>
      </div>
    </section>
  )
}
