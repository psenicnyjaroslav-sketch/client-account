import { CircleCheck, Download, FileText } from 'lucide-react'
import { formatMoney, invoiceUrl, order } from '../order'

type Props = {
  ready: boolean
  paid: boolean
  totalKopecks: number | null
}

export function Invoice({ ready, paid, totalKopecks }: Props) {
  return (
    <section id="invoice" className="invoice-card" aria-labelledby="invoice-heading">
      <div className="invoice-header">
        <span className="invoice-icon"><FileText size={22} aria-hidden="true" /></span>
        <div>
          <h2 id="invoice-heading">Счёт</h2>
          <p className="invoice-number">{ready ? order.invoice.number : 'Ожидает выставления'}</p>
        </div>
      </div>
      <div className="invoice-amount">
        <p className="invoice-label">{ready ? 'Сумма по счёту' : 'Предварительная сумма'}</p>
        <p className="invoice-value">{totalKopecks === null ? 'Уточняется' : formatMoney(totalKopecks)}</p>
      </div>
      <div className="invoice-payment" role="status">
        <span>Оплата</span>
        <span className={paid ? 'payment-label paid' : 'payment-label'}>
          {paid ? <CircleCheck size={14} aria-hidden="true" /> : <span className="payment-dot" aria-hidden="true" />}
          {paid ? 'Оплачено' : ready ? 'Не оплачено' : 'Ожидает счёта'}
        </span>
      </div>
      {ready ? (
        <a className="invoice-download" href={invoiceUrl} download={order.invoice.filename}>
          <Download size={18} aria-hidden="true" />
          Скачать счёт
          <span className="invoice-format">PDF</span>
        </a>
      ) : (
        <p className="invoice-unavailable">Скачать PDF можно после выставления счёта.</p>
      )}
      <p className="invoice-note">
        {paid ? 'Демо статуса оплаты. PDF сохранён в исходном виде.' : order.invoice.note}
      </p>
    </section>
  )
}
