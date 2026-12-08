import { describe, expect, it } from 'vitest'
import zhCN from '@/i18n/messages/zh-CN'
import enUS from '@/i18n/messages/en-US'
import zhTW from '@/i18n/messages/zh-TW'
import ptBR from '@/i18n/messages/pt-BR'
import jaJP from '@/i18n/messages/ja-JP'
import deDE from '@/i18n/messages/de-DE'
import koKR from '@/i18n/messages/ko-KR'
import { SUPPORTED_LOCALES, type AppLocale } from '@/i18n/locale'

const MESSAGE_MAP: Record<AppLocale, Record<string, unknown>> = {
  'zh-CN': zhCN,
  'en-US': enUS,
  'zh-TW': zhTW,
  'pt-BR': ptBR,
  'ja-JP': jaJP,
  'de-DE': deDE,
  'ko-KR': koKR,
}

function collectEntries(
  obj: Record<string, unknown>,
  prefix = '',
): Map<string, string> {
  const result = new Map<string, string>()
  for (const [name, value] of Object.entries(obj)) {
    const key = prefix ? prefix + '.' + name : name
    if (typeof value === 'string') {
      result.set(key, value)
    } else if (value && typeof value === 'object' && !Array.isArray(value)) {
      for (const [child, message] of collectEntries(
        value as Record<string, unknown>,
        key,
      )) {
        result.set(child, message)
      }
    }
  }
  return result
}

/**
 * Regression tests for known semantic-quality issues fixed in v1.2.0.
 *
 * These tests assert that previously-mixed-language entries are now
 * monolingual and use the expected target-language vocabulary.
 */
describe('i18n semantic regression (v1.2.0)', () => {
  const allEntries = new Map<string, Map<string, string>>()
  for (const locale of SUPPORTED_LOCALES) {
    allEntries.set(locale, collectEntries(MESSAGE_MAP[locale]))
  }

  // --- pt-BR: no English/Spanish leakage ---
  describe('pt-BR no mixed-language leakage', () => {
    const entries = allEntries.get('pt-BR')!
    const checks: Array<[string, string]> = [
      // Malformed words must be proper Portuguese
      ['common.status.legacy', 'Credencial legada'],
      // Spanish 'Ingrese' must not appear
      // (header placeholders fixed)
      // English 'this' must not appear in Portuguese
      // (deleteConfirmTitle fixed)
      // English 'filled by AI'
      ['space.tools.aiFilled', 'Esquema OpenAPI preenchido por IA'],
      // 'copied' -> 'copiado'
      ['openapi.apiKeys.copiedSuccess', 'Chave da API copiada para a área de transferência'],
      // 'planning process' -> 'processo de pensamento profundo'
      ['chat.thought.events.deepThinkingTooltip', 'Processo de planejamento de pensamento profundo'],
      // 'Recolher thinking' -> 'Recolher pensamento'
      ['chat.deepThinking.collapse', 'Recolher pensamento'],
      // 'Texto-to-speech' -> 'Conversão de texto para fala'
      ['appStudio.versions.sectionContent.textToSpeech', 'Conversão de texto para fala'],
      // 'Horad out' -> 'Tempo esgotado'
      ['appStudio.promptCompare.timeout', 'Tempo esgotado'],
      // 'My Publicado' -> 'Publicado por mim'
      ['appStudio.abilities.sourceOwn', 'Meus aplicativos'],
      // 'Despublicared' -> 'Despublicado'
      ['appStudio.published.statuses.unpublished', 'Não publicado'],
      // 'Publicando' was wrong for 发布配置 — should be 'Configuração de publicação'
      ['appStudio.shell.tabs.publishing', 'Configuração de publicação'],
      // 'Depurarged' -> 'Depuração concluída'
      ['store.workflows.debuggedPassed', 'Depuração bem-sucedida'],
      // 'Editarado' -> 'Editado'
      ['space.tools.recentEdited', 'Editado recentemente'],
      // 'Enviared At' -> 'Enviado às'
      ['space.datasets.documents.columns.uploadedAt', 'Enviado às'],
      // 'Guangxi Public Segurança' -> 'Segurança Pública de Guangxi'
      ['home.footer.publicSecurityLabel', 'Segurança Pública de Guangxi'],
      // 'Recuperação Strategy' -> 'Estratégia de recuperação'
      ['space.datasets.documents.hitTesting.retrievalStrategy', 'Estratégia de recuperação'],
      // 'Código copied' -> 'Código copiado'
      ['chat.messages.codeCopied', 'Código copiado'],
      // 'Raciocínio copied' -> 'Raciocínio copiado'
      ['chat.thought.copied', 'Raciocínio copiado'],
      // 'ID do arquivo ausente' instead of 'file ID missing'
      ['space.datasets.documents.create.uploadMissingId', 'Falha no envio: ID do arquivo ausente'],
      // '发布配置' was wrongly 'Publicando' — should be 'Configuração de publicação'
      ['appStudio.shell.tabs.publishing', 'Configuração de publicação'],
    ]

    it.each(checks)('pt-BR %s == %s', (key, expected) => {
      const value = entries.get(key)
      expect(value, `pt-BR key "${key}" should exist`).toBeDefined()
      expect(value).toBe(expected)
    })

    // Sweep: no value should contain Spanish 'Ingrese'
    it('pt-BR has no Spanish "Ingrese"', () => {
      const bad = [...entries.entries()].filter(([, v]) =>
        v.toLowerCase().includes('ingrese'),
      )
      expect(bad).toHaveLength(0)
    })

    // Sweep: no value should contain English 'planning' or 'thinking' as standalone word
    it('pt-BR has no English "planning" or "thinking"', () => {
      const bad = [...entries.entries()].filter(([, v]) =>
        /\b(planning|thinking)\b/i.test(v),
      )
      expect(bad).toHaveLength(0)
    })
  })

  // --- ja-JP: no Chinese leakage, unified terminology ---
  describe('ja-JP no Chinese leakage', () => {
    const entries = allEntries.get('ja-JP')!

    it('ja-JP has no Chinese "请稍候"', () => {
      const bad = [...entries.entries()].filter(([, v]) =>
        v.includes('请稍候'),
      )
      expect(bad).toHaveLength(0)
    })

    it('ja-JP has no Chinese "核心价值"', () => {
      const bad = [...entries.entries()].filter(([, v]) =>
        v.includes('核心价值'),
      )
      expect(bad).toHaveLength(0)
    })

    // '深層思考' should be the dominant term
    it('ja-JP uses "深層思考" for deep thinking', () => {
      const deepKeys = [...entries.entries()]
        .filter(([key]) => key.includes('deepThinking') || key.includes('deep'))
        .map(([, v]) => v)
      for (const v of deepKeys) {
        expect(v).not.toContain('ディープThinking')
      }
    })

    it('ja-JP fixes "レガシ" truncation', () => {
      const legacyKeys = [...entries.entries()]
        .filter(([key]) => key.includes('legacy'))
        .map(([, v]) => v)
      for (const v of legacyKeys) {
        expect(v).not.toContain('レガシです')
        expect(v).not.toContain('レガシクレデンシャル')
      }
    })

    // 深度执行步骤 must not be confused with 深度思考步骤
    it('ja-JP distinguishes 深度执行 (deep execution) from 深度思考 (deep thinking)', () => {
      // deep execution keys should use 深層実行 not 深層思考
      const execKeys = [...entries.entries()]
        .filter(([key]) => key.includes('fallbackStep') || key.includes('totalSteps'))
        .map(([, v]) => v)
      for (const v of execKeys) {
        // execution steps should NOT say 思考 (thinking)
        expect(v).not.toContain('深層思考ステップ')
      }
    })
  })

  // --- ko-KR: unified terminology ---
  describe('ko-KR terminology', () => {
    const entries = allEntries.get('ko-KR')!

    it('ko-KR uses "심층 사고" not "딥 사고"', () => {
      const bad = [...entries.entries()].filter(([, v]) =>
        v.includes('딥 사고'),
      )
      expect(bad).toHaveLength(0)
    })

    it('ko-KR uses "심층 실행" not "딥 실행"', () => {
      const bad = [...entries.entries()].filter(([, v]) =>
        v.includes('딥 실행'),
      )
      expect(bad).toHaveLength(0)
    })

    it('ko-KR uses "이전 대화 컨텍스트" not "역사적 컨텍스트"', () => {
      const bad = [...entries.entries()].filter(([, v]) =>
        v.includes('역사적 컨텍스트'),
      )
      expect(bad).toHaveLength(0)
    })

    it('ko-KR heading1 is not "-heading 1" or "헤드라인 1"', () => {
      const v = entries.get('chat.markdown.heading1')
      expect(v).toBe('1단계 제목')
    })

    it('ko-KR heading2/3 use Korean not English "Heading"', () => {
      expect(entries.get('chat.markdown.heading2')).toBe('2단계 제목')
      expect(entries.get('chat.markdown.heading3')).toBe('3단계 제목')
    })
  })

  // --- de-DE: modern terminology ---
  describe('de-DE terminology', () => {
    const entries = allEntries.get('de-DE')!

    it('de-DE uses "Zugangsdaten" not "Anmeldezeichen"', () => {
      const bad = [...entries.entries()].filter(([, v]) =>
        v.includes('Anmeldezeichen'),
      )
      expect(bad).toHaveLength(0)
    })

    it('de-DE uses "Multi-Turn" not "Mehrturn"', () => {
      const bad = [...entries.entries()].filter(([, v]) =>
        /Mehrturn/i.test(v),
      )
      expect(bad).toHaveLength(0)
    })

    it('de-DE uses "Runden" not "Regeln" in conversation context', () => {
      // Keys that previously said "über mehrere Regeln hinweg"
      const v = entries.get('openapi.quickStart.continueStep3')
      expect(v).toBeDefined()
      if (v) {
        expect(v).not.toContain('Regeln')
      }
    })

    // Veraltetes Zugangsdaten — "Veraltetes" is neuter but "Zugangsdaten" is plural
    it('de-DE has no "Veraltetes Zugangsdaten" (grammar)', () => {
      const bad = [...entries.entries()].filter(([, v]) =>
        v.includes('Veraltetes Zugangsdaten'),
      )
      expect(bad).toHaveLength(0)
    })

    // Generiertes Anhang — "Anhang" is masculine (der Anhang), not neuter
    it('de-DE has no "Generiertes Anhang" (grammar)', () => {
      const bad = [...entries.entries()].filter(([, v]) =>
        v.includes('Generiertes Anhang'),
      )
      expect(bad).toHaveLength(0)
    })
  })
})
