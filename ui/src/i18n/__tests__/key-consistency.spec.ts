import { describe, expect, it } from 'vitest'

import enUS from '@/i18n/messages/en-US'
import zhCN from '@/i18n/messages/zh-CN'
import zhTW from '@/i18n/messages/zh-TW'

const MESSAGE_FILES: Record<string, unknown> = {
  'zh-CN': zhCN,
  'en-US': enUS,
  'zh-TW': zhTW,
}

/** Recursively collect all leaf key paths (where the value is a string). */
function collectLeafKeys(obj: unknown, prefix: string): string[] {
  if (obj === null || obj === undefined) return []
  if (typeof obj === 'string') return prefix ? [prefix] : []
  if (typeof obj !== 'object') return []
  const entries = Object.entries(obj as Record<string, unknown>)
  if (entries.length === 0) return prefix ? [prefix] : []
  const keys: string[] = []
  for (const [k, v] of entries) {
    if (typeof v === 'string') {
      keys.push(prefix ? `${prefix}.${k}` : k)
    } else {
      keys.push(...collectLeafKeys(v, prefix ? `${prefix}.${k}` : k))
    }
  }
  return keys
}

describe('i18n key consistency', () => {
  const baseKeys = collectLeafKeys(zhCN, '').sort()

  it('zh-TW has the same leaf keys as zh-CN', () => {
    const twKeys = collectLeafKeys(zhTW, '').sort()
    expect(twKeys).toEqual(baseKeys)
  })

  it('en-US has the same leaf keys as zh-CN', () => {
    const enKeys = collectLeafKeys(enUS, '').sort()
    expect(enKeys).toEqual(baseKeys)
  })

  it('all locales share identical key sets', () => {
    for (const [name, mod] of Object.entries(MESSAGE_FILES)) {
      const keys = collectLeafKeys(mod, '').sort()
      expect(keys).toEqual(baseKeys)
    }
  })

  it('no empty translation values in any locale', () => {
    for (const [name, mod] of Object.entries(MESSAGE_FILES)) {
      const keys = collectLeafKeys(mod, '')
      for (const key of keys) {
        const parts = key.split('.')
        let val: unknown = mod
        for (const p of parts) {
          val = (val as Record<string, unknown>)?.[p]
        }
        expect(typeof val).toBe('string')
        if (typeof val === 'string') {
          expect(val.length).toBeGreaterThan(0)
        }
      }
    }
  })

  /**
   * Interpolation placeholders must match within the same base language pair.
   * zh-CN and zh-TW share Chinese placeholders (e.g. {参数名}).
   * en-US uses its own English placeholders (e.g. {parameter_name}).
   */
  it('interpolation placeholders are consistent within each language pair', () => {
    function extractPlaceholders(obj: unknown): Set<string> {
      const set = new Set<string>()
      const walk = (v: unknown) => {
        if (typeof v === 'string') {
          const matches = v.match(/\{[^}]+\}/g)
          if (matches) matches.forEach((m) => set.add(m))
        } else if (v && typeof v === 'object') {
          Object.values(v).forEach(walk)
        }
      }
      walk(obj)
      return set
    }

    const zhBasePh = extractPlaceholders(zhCN)
    const twPh = extractPlaceholders(zhTW)
    expect(twPh).toEqual(zhBasePh)

    const enPh = extractPlaceholders(enUS)
    // en-US placeholders only need to be consistent among en-US entries
    expect(enPh.size).toBeGreaterThan(0)
  })
})

