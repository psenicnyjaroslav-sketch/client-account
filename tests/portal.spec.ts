import { readFile } from 'node:fs/promises'
import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test('Карточка, реквизиты, таблица и оригинальный PDF', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  const response = await page.goto('./')
  expect(response?.ok()).toBe(true)
  await expect(page.getByRole('heading', { name: 'Заявка № 853933' })).toBeVisible()
  await expect(page.getByText('Подобрано 9 из 10')).toBeVisible()
  await expect(page.getByText('131 786 ₽', { exact: true })).toHaveCount(2)
  await expect(page.getByText('Сумма учитывает подобранные товары и может измениться', { exact: false })).toBeVisible()
  await expect(page.getByText('Не оплачено', { exact: true })).toBeVisible()
  await expect(page.getByRole('row')).toHaveCount(11)
  const pending = page.getByRole('row').filter({ hasText: 'Тройник DN160/110 45°' })
  await expect(pending.getByText('Ожидает подбора')).toBeVisible()
  await expect(pending.getByText('4 шт.')).toBeVisible()
  await expect(pending.getByText('Пока неизвестно')).toHaveCount(3)
  await expect(pending).not.toContainText('₽')

  const downloadLink = page.getByRole('link', { name: 'Скачать счёт PDF' })
  const pdfResponse = await page.request.get(new URL((await downloadLink.getAttribute('href'))!, page.url()).href)
  expect(pdfResponse.ok()).toBe(true)
  expect(pdfResponse.headers()['content-type']).toContain('application/pdf')
  const original = await readFile(new URL('../public/materials/invoice-demo.pdf', import.meta.url))
  expect(await pdfResponse.body()).toEqual(original)

  const [download] = await Promise.all([page.waitForEvent('download'), downloadLink.click()])
  expect(download.suggestedFilename()).toBe('invoice-demo.pdf')
  expect(await readFile((await download.path())!)).toEqual(original)

  await page.getByRole('link', { name: 'Реквизиты', exact: true }).click()
  await expect(page).toHaveURL(/#company$/)
  const company = page.getByRole('region', { name: 'Реквизиты' })
  for (const value of ['ООО Учебный покупатель', '0000000000', '000000000', 'Учебный адрес, дом 0', 'buyer@example.com']) {
    await expect(company.getByText(value, { exact: true })).toBeVisible()
  }
  expect(errors).toEqual([])
})

test('Каждый сценарий и независимый статус оплаты', async ({ page }) => {
  await page.goto('./')
  const select = page.getByLabel('Демо-режим')
  const state = page.locator('[aria-current="step"]')
  const pdf = page.getByRole('link', { name: 'Скачать счёт PDF' })

  await expect(select).toHaveValue('invoiced')
  await expect(state).toContainText('Счёт выставлен')

  await select.selectOption('received')
  await expect(state).toContainText('Заявка принята')
  await expect(page.getByText('Подобрано 0 из 10')).toBeVisible()
  await expect(page.getByText('Ожидает подбора', { exact: true })).toHaveCount(10)
  await expect(page.getByText('Ожидает счёта', { exact: true })).toBeVisible()
  await expect(page.getByText('131 786 ₽', { exact: true })).toHaveCount(0)
  await expect(pdf).toHaveCount(0)
  await page.getByRole('button', { name: 'Подобрано 0' }).click()
  await expect(page.getByText('Подобранные товары появятся здесь после проверки.')).toBeVisible()

  await select.selectOption('matching')
  await expect(state).toContainText('Подбор товаров')
  await expect(page.getByText('Подобрано 9 из 10')).toBeVisible()
  await expect(page.getByText('131 786 ₽', { exact: true })).toHaveCount(2)
  await expect(pdf).toHaveCount(0)

  await select.selectOption('invoiced')
  await expect(page.getByText('Не оплачено', { exact: true })).toBeVisible()
  await expect(pdf).toBeVisible()

  await select.selectOption('shipping')
  await expect(state).toContainText('Подготовка к отгрузке')
  await expect(page.getByText('Оплачено', { exact: true })).toBeVisible()
  await expect(page.getByText('Подобрано 9 из 10')).toBeVisible()
  await expect(pdf).toBeVisible()

  await select.selectOption('invoiced')
  await page.getByRole('button', { name: 'В подборе 1' }).click()
  await expect(page.getByRole('row')).toHaveCount(2)
  await expect(page.getByRole('row').last()).toContainText('Тройник DN160/110 45°')
  await expect(page.getByText('131 786 ₽', { exact: true })).toHaveCount(2)
  await page.getByRole('button', { name: 'Подобрано 9' }).click()
  await expect(page.getByRole('row')).toHaveCount(10)
  await page.getByRole('button', { name: 'Все 10' }).click()
  await expect(page.getByRole('row')).toHaveCount(11)
})

for (const viewport of [
  { width: 1440, height: 1000 },
  { width: 820, height: 1180 },
  { width: 390, height: 844 },
  { width: 320, height: 720 },
]) {
  test('Адаптация и доступность · ' + viewport.width + ' px', async ({ page }) => {
    await page.setViewportSize(viewport)
    await page.goto('./')
    await page.evaluate(() => document.fonts.ready)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(viewport.width)

    await page.keyboard.press('Tab')
    await expect(page.getByRole('link', { name: 'К содержанию' })).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('main')).toBeFocused()
    await expect(page.getByRole('row').last()).toContainText('Ожидает подбора')

    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze()
    expect(violations).toEqual([])
  })
}
