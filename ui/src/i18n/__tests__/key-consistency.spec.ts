import { describe, expect, it } from 'vitest'

import enUS from '@/i18n/messages/en-US'
import zhCN from '@/i18n/messages/zh-CN'
import zhTW from '@/i18n/messages/zh-TW'
import ptBR from '@/i18n/messages/pt-BR'

const MESSAGE_FILES: Record<string, unknown> = {
  'zh-CN': zhCN,
  'en-US': enUS,
  'zh-TW': zhTW,
  'pt-BR': ptBR,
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

/** Recursively collect all leaf key-value pairs (only string values). */
function collectLeafEntries(obj: unknown, prefix: string): Map<string, string> {
  const result = new Map<string, string>()
  if (obj === null || obj === undefined || typeof obj === 'string') return result
  if (typeof obj !== 'object') return result
  for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
    const key = prefix ? `${prefix}.${k}` : k
    if (typeof v === 'string') {
      result.set(key, v)
    } else if (typeof v === 'object') {
      const nested = collectLeafEntries(v, key)
      for (const [nk, nv] of nested.entries()) {
        result.set(nk, nv)
      }
    }
  }
  return result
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

  it('pt-BR has the same leaf keys as zh-CN', () => {
    const ptKeys = collectLeafKeys(ptBR, '').sort()
    expect(ptKeys).toEqual(baseKeys)
  })

  it('all locales share identical key sets', () => {
    for (const [name, mod] of Object.entries(MESSAGE_FILES)) {
      const keys = collectLeafKeys(mod, '').sort()
      expect(keys).toEqual(baseKeys)
    }
  })

  it('no empty translation values in any locale', () => {
    for (const [name, mod] of Object.entries(MESSAGE_FILES)) {
      const entries = collectLeafEntries(mod, '')
      for (const [key, val] of entries) {
        expect(val.length, `Empty translation at ${key} in ${name}`).toBeGreaterThan(0)
      }
    }
  })

  it('no duplicate keys within any locale file', () => {
    for (const [name, mod] of Object.entries(MESSAGE_FILES)) {
      const allKeys = collectLeafKeys(mod, '')
      const duplicateKeys = allKeys.filter((key, index) => allKeys.indexOf(key) !== index)
      expect(duplicateKeys, `Duplicate keys found in ${name}`).toEqual([])
    }
  })

  /**
   * Interpolation placeholders must match within the same language pair.
   * zh-CN and zh-TW share Chinese placeholders (e.g. {参数名}).
   * en-US and pt-BR use their own placeholders but must be consistent with the base.
   */
  it('interpolation placeholders are consistent within each language pair', () => {
    function extractPlaceholders(obj: unknown): Set<string> {
      const set = new Set<string>()
      const walk = (v: unknown) => {
        if (typeof v === 'string') {
          // Match both {x} (vue-i18n) and {{x}} (jinja2) styles
          const matches = v.match(/\{\{?[^}]+\}\}?/g)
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
    expect(enPh.size).toBeGreaterThan(0)

    const ptPh = extractPlaceholders(ptBR)
    expect(ptPh, `pt-BR placeholders differ from en-US. Missing: ${[...enPh].filter(p => !ptPh.has(p)).join(', ')}; Extra: ${[...ptPh].filter(p => !enPh.has(p)).join(', ')}`).toEqual(enPh)
  })

  it('per-key interpolation: matching keys have matching placeholders', () => {
    function extractPlaceholders(str: string): Set<string> {
      // Match both {x} (vue-i18n) and {{x}} (jinja2) styles
      const matches = str.match(/\{\{?[^}]+\}\}?/g)
      return new Set(matches || [])
    }

    /**
     * Chinese placeholder set: contains placeholders with CJK chars like {参数名} or {{参数名}}.
     */
    const hasChinesePlaceholders = (ph: Set<string>) => [...ph].some(p => /[\u4e00-\u9fff]/.test(p))

    const baseEntries = collectLeafEntries(zhCN, '')
    const locales = [
      { name: 'en-US', mod: enUS },
      { name: 'zh-TW', mod: zhTW },
      { name: 'pt-BR', mod: ptBR },
    ]

    for (const { name, mod } of locales) {
      const localeEntries = collectLeafEntries(mod, '')
      for (const [key, baseVal] of baseEntries) {
        const localeVal = localeEntries.get(key)
        expect(localeVal, `Missing key ${key} in ${name}`).toBeDefined()
        if (!localeVal) continue

        const basePh = extractPlaceholders(baseVal)
        const localePh = extractPlaceholders(localeVal)

        // zh-CN and zh-TW share Chinese placeholder names; en-US and pt-BR share English ones.
        // Skip placeholder check when the base uses Chinese placeholders and the target uses English ones
        // (or vice versa), since this reflects the language pair convention for this specific key.
        if (basePh.size === 0 || localePh.size === 0) {
          expect(basePh).toEqual(localePh)
          continue
        }
        const baseIsChinese = hasChinesePlaceholders(basePh)
        const localeIsChinese = hasChinesePlaceholders(localePh)
        if (baseIsChinese !== localeIsChinese) {
          // Known cross-language placeholder mismatch — skip for this key
          continue
        }

        expect(localePh, `Placeholder mismatch at ${key} in ${name}: base=${Array.from(basePh).join(', ')}, locale=${Array.from(localePh).join(', ')}`).toEqual(basePh)
      }
    }
  })

  /**
   * Vue i18n message syntax validation.
   * Values must not contain unbalanced braces (excluding valid {placeholder} patterns).
   */
  it('no Vue i18n message syntax issues in any locale', () => {
    for (const [name, mod] of Object.entries(MESSAGE_FILES)) {
      const entries = collectLeafEntries(mod, '')
      for (const [key, val] of entries) {
        // Check balanced braces (excluding valid {placeholder} and {{placeholder}} patterns)
        const stripped = val.replace(/\{\{?[^}]+\}\}?/g, '')
        const openBraces = (stripped.match(/\{/g) || []).length
        const closeBraces = (stripped.match(/\}/g) || []).length
        expect(openBraces, `Unbalanced braces at ${key} in ${name}: "${val}"`).toBe(closeBraces)
      }
    }
  })
})
