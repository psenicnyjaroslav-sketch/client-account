import { useState } from 'react'
import { Clock3, Info, PackageSearch } from 'lucide-react'
import { formatMoney, positionCount, type Position } from '../order'

type Filter = 'all' | 'matched' | 'pending'

type Props = {
  positions: Position[]
  matchedCount: number
  pendingCount: number
  totalKopecks: number | null
}

export function Positions({ positions, matchedCount, pendingCount, totalKopecks }: Props) {
  const [filter, setFilter] = useState<Filter>('all')
  const filters = [
    { id: 'all', label: 'Все', count: positions.length },
    { id: 'matched', label: 'Подобрано', count: matchedCount },
    { id: 'pending', label: 'В подборе', count: pendingCount },
  ] as const

  const visible = filter === 'all'
    ? positions
    : positions.filter(({ offer }) => filter === 'matched' ? offer !== null : offer === null)

  return (
    <section id="positions" className="card positions-card" aria-labelledby="positions-heading">
      <div className="positions-header">
        <div>
          <h2 id="positions-heading">Товары в заявке</h2>
          <p className="section-description">Подобрано {matchedCount} из {positions.length}</p>
        </div>
        <div className="filters" role="group" aria-label="Фильтр товарных позиций">
          {filters.map(({ id, label, count }) => (
            <button type="button" key={id} aria-pressed={filter === id} onClick={() => setFilter(id)}>
              {label} <span>{count}</span>
            </button>
          ))}
        </div>
      </div>
      <p className="sr-only" role="status">Показано {positionCount(visible.length)}.</p>
      {visible.length ? (
        <table className="items-table" role="table" aria-labelledby="positions-heading">
          <thead role="rowgroup">
            <tr role="row">
              <th role="columnheader" scope="col" className="col-index">№</th>
              <th role="columnheader" scope="col" className="col-request">В вашей заявке</th>
              <th role="columnheader" scope="col" className="col-offer">Предложение поставщика</th>
              <th role="columnheader" scope="col" className="col-qty">Кол-во</th>
              <th role="columnheader" scope="col" className="col-price">Цена за ед.</th>
              <th role="columnheader" scope="col" className="col-amount">Сумма</th>
              <th role="columnheader" scope="col" className="col-shipping">Срок отгрузки</th>
            </tr>
          </thead>
          <tbody role="rowgroup">
            {visible.map(({ id, clientName, quantity, unit, offer }) => (
              <tr key={id} role="row" className={offer ? 'item-row' : 'item-row item-pending'}>
                <td role="cell" className="row-index">
                  <span className="mobile-only">№ </span>{id}
                </td>
                <th scope="row" role="rowheader" className="row-request">
                  <span className="cell-label">В вашей заявке</span>{clientName}
                </th>
                <td role="cell" className="row-offer">
                  <span className="cell-label">Предложение поставщика</span>
                  {offer ? (
                    <>
                      <span className="offer-name">{offer.name}</span>
                      <span className="offer-sku">{offer.sku}</span>
                    </>
                  ) : (
                    <span className="pending-label"><Clock3 size={14} aria-hidden="true" /> Ожидает подбора</span>
                  )}
                </td>
                <td role="cell" className="row-qty"><span className="cell-label">Кол-во</span>{quantity} {unit}</td>
                <td role="cell" className="row-price"><span className="cell-label">Цена за ед.</span>{offer ? formatMoney(offer.unitPriceKopecks) : <Unavailable />}</td>
                <td role="cell" className="row-amount"><span className="cell-label">Сумма</span>{offer ? formatMoney(offer.lineTotalKopecks) : <Unavailable />}</td>
                <td role="cell" className="row-shipping"><span className="cell-label">Срок отгрузки</span>{offer?.shippingEta ?? <Unavailable />}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="empty-items">
          <PackageSearch size={24} aria-hidden="true" />
          <p>{filter === 'matched' ? 'Подобранные товары появятся здесь после проверки.' : 'Все позиции подобраны.'}</p>
        </div>
      )}
      <div className="positions-summary">
        <div className="total-note">
          <Info size={19} aria-hidden="true" />
          <p>
            {matchedCount === 0
              ? 'Сумма появится после подбора товаров.'
              : pendingCount > 0
                ? 'Сумма учитывает подобранные товары и может измениться после завершения подбора.'
                : 'Сумма учитывает все подобранные товары.'}
          </p>
        </div>
        <div className="total">
          <p>Предварительный итог</p>
          <strong>{totalKopecks === null ? 'Уточняется' : formatMoney(totalKopecks)}</strong>
          {matchedCount > 0 && <span>{positionCount(matchedCount)} из {positions.length}</span>}
        </div>
      </div>
    </section>
  )
}

function Unavailable() {
  return <span className="unavailable"><span aria-hidden="true">—</span><span className="sr-only">Пока неизвестно</span></span>
}
