import { describe, expect, it } from 'vitest'
import { resolveArcoLocale } from '@/i18n/arco'
import { DEFAULT_LOCALE, SUPPORTED_LOCALES } from '@/i18n/locale'

describe('Arco locale integration', () => {
  it.each(SUPPORTED_LOCALES)('loads the real component language pack for %s', (locale) => {
    const pack = resolveArcoLocale(locale)
    expect(pack.locale).toBe(locale)
    expect(pack.calendar.month.long.January).toBeTruthy()
    expect(pack.datePicker.placeholder.date).toBeTruthy()
    expect(pack.pagination.total).toContain('{0}')
    expect(pack.modal.cancelText).toBeTruthy()
  })

  it('uses Brazilian Portuguese overrides on the real lower-case Arco properties', () => {
    const pack = resolveArcoLocale('pt-BR')
    expect(pack.pagination.goto).toBe('Ir para')
    expect(pack.pagination.countPerPage).toBe(' / página')
    expect(pack.image.loading).toBe('Carregando')
    expect(pack.upload.buttonText).toBe('Enviar')
    expect(pack.calendar.month.long.January).toBe('Janeiro')
    expect(pack.datePicker.month.long.January).toBe('Janeiro')
  })

  it('falls back to the default locale for unsupported values', () => {
    expect(resolveArcoLocale('unsupported').locale).toBe(DEFAULT_LOCALE)
  })
})
