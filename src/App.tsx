import { useEffect, useState } from 'react'
import { Building2, ChevronDown, ClipboardList, FileText, FlaskConical, PackageOpen } from 'lucide-react'
import { defaultStage, getOrderView, order, stages, type Stage } from './order'
import { OrderProgress } from './components/OrderProgress'
import { Invoice } from './components/Invoice'
import { Positions } from './components/Positions'

const links = [
  { id: 'overview', label: 'Обзор', icon: ClipboardList },
  { id: 'positions', label: 'Товары', icon: PackageOpen },
  { id: 'invoice', label: 'Счёт', icon: FileText },
  { id: 'company', label: 'Реквизиты', icon: Building2 },
]

function sectionFromHash() {
  return links.find(({ id }) => location.hash === '#' + id)?.id ?? 'overview'
}

export function App() {
  const [stage, setStage] = useState<Stage>(defaultStage)
  const [section, setSection] = useState(sectionFromHash)
  const view = getOrderView(stage)

  useEffect(() => {
    const onHashChange = () => setSection(sectionFromHash())
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  return (
    <div className="app-shell">
      <a className="skip-link" href="#overview">К содержанию</a>
      <aside className="sidebar">
        <div className="brand">
          <img src={import.meta.env.BASE_URL + 'favicon.svg'} width="36" height="36" alt="" />
          <span>Plazma<span className="brand-suffix">.Online</span></span>
        </div>
        <nav className="navigation" aria-label="Разделы заявки">
          {links.map(({ id, label, icon: Icon }) => (
            <a key={id} href={'#' + id} aria-current={section === id ? 'location' : undefined}>
              <Icon size={19} aria-hidden="true" /> <span>{label}</span>
            </a>
          ))}
        </nav>
      </aside>

      <div className="workspace">
        <header className="topbar">
          <p className="topbar-title">Кабинет покупателя</p>
          <div className="demo-control">
            <label htmlFor="demo-stage"><FlaskConical size={17} aria-hidden="true" /> Демо-режим</label>
            <div className="select-shell">
              <select id="demo-stage" value={stage} onChange={(event) => {
                const selected = stages.find(({ id }) => id === event.currentTarget.value)
                if (selected) setStage(selected.id)
              }}>
                {stages.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
              </select>
              <ChevronDown size={16} aria-hidden="true" />
            </div>
          </div>
        </header>

        <main className="main-content" id="overview" tabIndex={-1}>
          <div className="order-heading">
            <h1>Заявка № {order.number}</h1>
            <p><Building2 size={17} aria-hidden="true" /> {order.payer.name}</p>
          </div>
          <div className="overview-grid">
            <OrderProgress stage={stage} title={view.title} detail={view.detail} />
            <Invoice ready={view.showInvoice} paid={view.payment === 'paid'} totalKopecks={view.totalKopecks} />
          </div>
          <Positions
            key={stage}
            positions={view.positions}
            matchedCount={view.matchedCount}
            pendingCount={view.pendingCount}
            totalKopecks={view.totalKopecks}
          />
          <section id="company" className="card company-card" aria-labelledby="company-heading">
            <div className="company-header">
              <span className="company-icon"><Building2 size={21} aria-hidden="true" /></span>
              <div>
                <h2 id="company-heading">Реквизиты</h2>
                <p className="section-description">Покупатель и плательщик</p>
              </div>
            </div>
            <p className="company-name">{order.payer.name}</p>
            <dl className="company-details">
              <div><dt>ИНН</dt><dd>{order.payer.inn}</dd></div>
              <div><dt>КПП</dt><dd>{order.payer.kpp}</dd></div>
              <div><dt>Адрес</dt><dd>{order.payer.address}</dd></div>
              <div><dt>Электронная почта</dt><dd><a href={'mailto:' + order.payer.email}>{order.payer.email}</a></dd></div>
            </dl>
            <p className="company-note">{order.payer.note}</p>
          </section>
        </main>
      </div>
    </div>
  )
}
