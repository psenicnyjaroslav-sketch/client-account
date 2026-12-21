import source from '../materials/order.json'

type SourcePosition = (typeof source.items)[number]

export const order = source
export const invoiceUrl = import.meta.env.BASE_URL + order.invoice.url.slice(1)

export const stages = [
  { id: 'received', label: 'Заявка принята' },
  { id: 'matching', label: 'Подбор товаров' },
  { id: 'invoiced', label: 'Счёт выставлен' },
  { id: 'shipping', label: 'Подготовка к отгрузке' },
] as const

export type Stage = (typeof stages)[number]['id']
type Payment = 'unpaid' | 'paid'
type Scenario = {
  title: string
  detail: string
  showOffers: boolean
  showInvoice: boolean
  payment: Payment
}

export const defaultStage: Stage = 'invoiced'
const originalPayment: Payment = order.paymentStatus === 'paid' ? 'paid' : 'unpaid'

export const scenarios: Record<Stage, Scenario> = {
  received: {
    title: 'Заявка получена',
    detail: 'Следующий шаг — подбор товаров. Сейчас от вас ничего не требуется.',
    showOffers: false,
    showInvoice: false,
    payment: 'unpaid',
  },
  matching: {
    title: 'Подбираем товары',
    detail: 'Проверяем предложения по заявке. Можно посмотреть уже подобранные товары. Счёт готовится.',
    showOffers: true,
    showInvoice: false,
    payment: 'unpaid',
  },
  invoiced: {
    title: 'Счёт готов к скачиванию',
    detail: 'Проверьте товары и реквизиты. Счёт выставлен на подобранные позиции.',
    showOffers: true,
    showInvoice: true,
    payment: originalPayment,
  },
  shipping: {
    title: 'Готовим товары к отгрузке',
    detail: 'В этом сценарии оплата за подобранные позиции подтверждена. Сроки отгрузки указаны в таблице.',
    showOffers: true,
    showInvoice: true,
    payment: 'paid',
  },
}

export type Position = {
  id: number
  clientName: string
  quantity: number
  unit: string
  offer: {
    name: string
    sku: string
    unitPriceKopecks: number
    lineTotalKopecks: number
    shippingEta: string | null
  } | null
}

function positionForStage(item: SourcePosition, showOffers: boolean): Position {
  const { id, clientName, quantity, unit } = item
  const { supplierName, supplierSku, unitPriceKopecks, lineTotalKopecks, shippingEta } = item

  const offer = showOffers && item.status === 'matched' && supplierName && supplierSku
    && unitPriceKopecks !== null && lineTotalKopecks !== null
    ? { name: supplierName, sku: supplierSku, unitPriceKopecks, lineTotalKopecks, shippingEta }
    : null

  return { id, clientName, quantity, unit, offer }
}

export function getOrderView(stage: Stage) {
  const scenario = scenarios[stage]
  const positions = order.items.map((item) => positionForStage(item, scenario.showOffers))
  const matchedCount = positions.filter((position) => position.offer !== null).length
  const totalKopecks = positions.reduce((sum, position) => sum + (position.offer?.lineTotalKopecks ?? 0), 0)

  return {
    ...scenario,
    positions,
    matchedCount,
    pendingCount: positions.length - matchedCount,
    totalKopecks: matchedCount ? totalKopecks : null,
  }
}

const wholeRubles = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: order.currency,
  maximumFractionDigits: 0,
})

const rublesWithKopecks = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: order.currency,
  minimumFractionDigits: 2,
})

export function formatMoney(kopecks: number) {
  return (kopecks % 100 ? rublesWithKopecks : wholeRubles).format(kopecks / 100)
}

const positionPlural = new Intl.PluralRules('ru-RU')

export function positionCount(count: number) {
  const category = positionPlural.select(count)
  const noun = category === 'one' ? 'позиция' : category === 'few' ? 'позиции' : 'позиций'
  return `${count} ${noun}`
}
