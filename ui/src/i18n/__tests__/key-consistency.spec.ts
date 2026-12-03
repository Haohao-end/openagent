import { describe, expect, it } from 'vitest'

import { baseCompile } from '@intlify/message-compiler'
import { createTestI18n } from '@/i18n'
import type { AppLocale } from '@/i18n/locale'
import enUS from '@/i18n/messages/en-US'
import zhCN from '@/i18n/messages/zh-CN'
import zhTW from '@/i18n/messages/zh-TW'
import ptBR from '@/i18n/messages/pt-BR'
import jaJP from '@/i18n/messages/ja-JP'
import deDE from '@/i18n/messages/de-DE'
import koKR from '@/i18n/messages/ko-KR'

const MESSAGE_MAP: Record<string, Record<string, unknown>> = {
  'zh-CN': zhCN as Record<string, unknown>,
  'en-US': enUS as Record<string, unknown>,
  'zh-TW': zhTW as Record<string, unknown>,
  'pt-BR': ptBR as Record<string, unknown>,
  'ja-JP': jaJP as Record<string, unknown>,
  'de-DE': deDE as Record<string, unknown>,
  'ko-KR': koKR as Record<string, unknown>,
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

  it('pt-BR has the same leaf keys as en-US', () => {
    const ptKeys = collectLeafKeys(ptBR, '').sort()
    const enKeys = collectLeafKeys(enUS, '').sort()
    expect(ptKeys).toEqual(enKeys)
  })

  it('ja-JP has the same leaf keys as en-US', () => {
    const jaKeys = collectLeafKeys(jaJP, '').sort()
    const enKeys = collectLeafKeys(enUS, '').sort()
    expect(jaKeys).toEqual(enKeys)
  })

  it('de-DE has the same leaf keys as en-US', () => {
    const deKeys = collectLeafKeys(deDE, '').sort()
    const enKeys = collectLeafKeys(enUS, '').sort()
    expect(deKeys).toEqual(enKeys)
  })

  it('ko-KR has the same leaf keys as en-US', () => {
    const koKeys = collectLeafKeys(koKR, '').sort()
    const enKeys = collectLeafKeys(enUS, '').sort()
    expect(koKeys).toEqual(enKeys)
  })

  it('all locales share identical key sets', () => {
    const enKeys = collectLeafKeys(enUS, '').sort()
    for (const mod of Object.values(MESSAGE_MAP)) {
      const keys = collectLeafKeys(mod, '').sort()
      expect(keys).toEqual(enKeys)
    }
  })

  it('no empty translation values in any locale', () => {
    for (const [name, mod] of Object.entries(MESSAGE_MAP)) {
      const entries = collectLeafEntries(mod, '')
      for (const [key, val] of entries) {
        expect(val.length, `Empty translation at ${key} in ${name}`).toBeGreaterThan(0)
      }
    }
  })

  it('no duplicate keys within any locale file', () => {
    const localeNames = Object.keys(MESSAGE_MAP)
    for (const mod of Object.values(MESSAGE_MAP)) {
      const allKeys = collectLeafKeys(mod as unknown as Record<string, unknown>, '')
      const seen = new Set<string>()
      const duplicates: string[] = []
      for (const key of allKeys) {
        if (seen.has(key)) duplicates.push(key)
        seen.add(key)
      }
      const idx = Object.values(MESSAGE_MAP).indexOf(mod)
      expect(duplicates, `Duplicate keys found in ${localeNames[idx]}`).toEqual([])
    }
  })

  /**
   * Interpolation placeholders must match within the same language pair.
   * zh-CN and zh-TW share Chinese placeholders (e.g. {参数名}).
   * en-US and pt-BR use their own placeholders but must be consistent.
   */
  it('interpolation placeholders are consistent within each language pair', () => {
    function extractPlaceholders(obj: unknown): Set<string> {
      const set = new Set<string>()
      const walk = (v: unknown) => {
        if (typeof v === 'string') {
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
    expect(ptPh, `pt-BR placeholders differ from en-US`).toEqual(enPh)

    const jaPh = extractPlaceholders(jaJP)
    expect(jaPh, `ja-JP placeholders differ from en-US`).toEqual(enPh)

    const dePh = extractPlaceholders(deDE)
    expect(dePh, `de-DE placeholders differ from en-US`).toEqual(enPh)

    const koPh = extractPlaceholders(koKR)
    expect(koPh, `ko-KR placeholders differ from en-US`).toEqual(enPh)
  })

  it('per-key interpolation: matching keys have matching placeholders', () => {
    function extractPlaceholders(str: string): Set<string> {
      const matches = str.match(/\{\{?[^}]+\}\}?/g)
      return new Set(matches || [])
    }

    const hasChinesePlaceholders = (ph: Set<string>) => [...ph].some(p => /[\u4e00-\u9fff]/.test(p))

    const baseEntries = collectLeafEntries(zhCN, '')
    const locales = [
      { name: 'en-US', mod: enUS },
      { name: 'zh-TW', mod: zhTW },
      { name: 'pt-BR', mod: ptBR },
      { name: 'ja-JP', mod: jaJP },
      { name: 'de-DE', mod: deDE },
      { name: 'ko-KR', mod: koKR },
    ]

    for (const { name, mod } of locales) {
      const localeEntries = collectLeafEntries(mod, '')
      for (const [key, baseVal] of baseEntries) {
        const localeVal = localeEntries.get(key)
        expect(localeVal, `Missing key ${key} in ${name}`).toBeDefined()
        if (!localeVal) continue

        const basePh = extractPlaceholders(baseVal)
        const localePh = extractPlaceholders(localeVal)

        if (basePh.size === 0 || localePh.size === 0) {
          expect(basePh, `Placeholder mismatch at ${key} in ${name}`).toEqual(localePh)
          continue
        }

        const baseIsChinese = hasChinesePlaceholders(basePh)
        const localeIsChinese = hasChinesePlaceholders(localePh)

        // zh-CN ↔ zh-TW must share exact placeholder names
        // en-US ↔ pt-BR must share exact placeholder names
        // Cross-family (zh ↔ en) may differ in placeholder variable names — skip
        if (baseIsChinese !== localeIsChinese) continue

        expect(localePh, `Placeholder mismatch at ${key} in ${name}`).toEqual(basePh)
      }
    }
  })

  it('rejects malformed message syntax instead of ignoring diagnostics', () => {
    expect(() =>
      baseCompile('Invalid {{parameter_name}}', {
        jit: true,
        onError: (error) => { throw error },
      }),
    ).toThrow()
  })

  it('all translation strings compile successfully with vue-i18n message compiler', () => {
    for (const [localeName, mod] of Object.entries(MESSAGE_MAP)) {
      const entries = collectLeafEntries(mod, '')
      for (const [key, val] of entries) {
        const { ast } = baseCompile(val, {
          jit: true,
          onError: (error) => {
            throw new Error(localeName + '.' + key + ': ' + error.message)
          },
        })
        expect(ast).toBeDefined()
      }
    }
  })

  it('renders Jinja2 examples literally in every locale', () => {
    for (const [localeName, mod] of Object.entries(MESSAGE_MAP)) {
      const i18n = createTestI18n(localeName as AppLocale)
      const entries = collectLeafEntries(mod, '')
      const examples = [...entries].filter(([, value]) =>
        /\{'(\{\{(?:parameter_name|参数名)\}\})'\}/.test(value),
      )
      expect(examples).toHaveLength(4)
      for (const [key, value] of examples) {
        const expected = value.replace(/\{'(\{\{(?:parameter_name|参数名)\}\})'\}/g, '$1')
        expect(i18n.global.t(key), localeName + '.' + key).toBe(expected)
      }
    }
  })

  /**
   * Cross-locale interpolation consistency check via vue-i18n.
   * Verify that placeholder keys in zh-CN match zh-TW,
   * and en-US match pt-BR, using actual placeholder extraction from compiled messages.
   */
  it('placeholder keys are consistent within language pairs (vue-i18n compiled)', () => {
    function getPlaceholderKeys(val: string): Set<string> {
      // Extract placeholder names from vue-i18n message syntax: {name}
      // Also handle nested: {name: {nested}}
      const matches = val.match(/\{([^}:{}]+)[^}]*\}/g)
      const keys = new Set<string>()
      if (matches) {
        for (const m of matches) {
          const inner = m.slice(1, -1).split(':')[0].trim()
          if (inner) keys.add(inner)
        }
      }
      return keys
    }

    const zhEntries = collectLeafEntries(zhCN, '')
    const twEntries = collectLeafEntries(zhTW, '')
    const enEntries = collectLeafEntries(enUS, '')
    const ptEntries = collectLeafEntries(ptBR, '')
    const jaEntries = collectLeafEntries(jaJP, '')
    const deEntries = collectLeafEntries(deDE, '')
    const koEntries = collectLeafEntries(koKR, '')

    // zh-CN ↔ zh-TW
    for (const [key, baseVal] of zhEntries) {
      const twVal = twEntries.get(key)
      expect(twVal, `Missing key ${key} in zh-TW`).toBeDefined()
      if (!twVal) continue

      const baseKeys = getPlaceholderKeys(baseVal)
      const twKeys = getPlaceholderKeys(twVal)
      expect(twKeys, `Placeholder key mismatch at ${key} in zh-TW`).toEqual(baseKeys)
    }

    // en-US ↔ pt-BR
    for (const [key, baseVal] of enEntries) {
      const ptVal = ptEntries.get(key)
      expect(ptVal, `Missing key ${key} in pt-BR`).toBeDefined()
      if (!ptVal) continue

      const baseKeys = getPlaceholderKeys(baseVal)
      const ptKeys = getPlaceholderKeys(ptVal)
      expect(ptKeys, `Placeholder key mismatch at ${key} in pt-BR`).toEqual(baseKeys)
    }

    // en-US ↔ ja-JP
    for (const [key, baseVal] of enEntries) {
      const jaVal = jaEntries.get(key)
      expect(jaVal, `Missing key ${key} in ja-JP`).toBeDefined()
      if (!jaVal) continue

      const baseKeys = getPlaceholderKeys(baseVal)
      const jaKeys = getPlaceholderKeys(jaVal)
      expect(jaKeys, `Placeholder key mismatch at ${key} in ja-JP`).toEqual(baseKeys)
    }

    // en-US ↔ de-DE
    for (const [key, baseVal] of enEntries) {
      const deVal = deEntries.get(key)
      expect(deVal, `Missing key ${key} in de-DE`).toBeDefined()
      if (!deVal) continue

      const baseKeys = getPlaceholderKeys(baseVal)
      const deKeys = getPlaceholderKeys(deVal)
      expect(deKeys, `Placeholder key mismatch at ${key} in de-DE`).toEqual(baseKeys)
    }

    // en-US ↔ ko-KR
    for (const [key, baseVal] of enEntries) {
      const koVal = koEntries.get(key)
      expect(koVal, `Missing key ${key} in ko-KR`).toBeDefined()
      if (!koVal) continue

      const baseKeys = getPlaceholderKeys(baseVal)
      const koKeys = getPlaceholderKeys(koVal)
      expect(koKeys, `Placeholder key mismatch at ${key} in ko-KR`).toEqual(baseKeys)
    }
  })
})
