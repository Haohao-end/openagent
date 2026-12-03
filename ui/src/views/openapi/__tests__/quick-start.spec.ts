import { describe, expect, it } from 'vitest'
import type { AppLocale } from '@/i18n/locale'
import {
  getBlockApiOutput,
  getBlockApiShell,
  getContinueConversationOutput,
  getContinueConversationShell,
  getContinueConversationStreamOutput,
  getContinueConversationStreamShell,
  getStreamApiOutput,
  getStreamApiShell,
} from '@/views/openapi/quick-start'

const cases: [AppLocale, string, string][] = [
  ['zh-CN', '你好', '我上次说了什么'],
  ['en-US', 'Hello', 'What did I say last time?'],
  ['zh-TW', '你好', '我上次說了什麼？'],
  ['pt-BR', 'Olá', 'O que eu disse da última vez?'],
  ['ja-JP', 'こんにちは', '前回は何と言いましたか？'],
  ['de-DE', 'Hallo', 'Was habe ich zuletzt gesagt?'],
  ['ko-KR', '안녕하세요', '제가 지난번에 뭐라고 했나요?'],
]

const endpoint = 'https://example.test/api/openapi/chat'

const parseRequest = (shell: string) => {
  const body = shell.match(/--data-raw '([\s\S]*)'$/)?.[1]
  expect(body).toBeTruthy()
  return JSON.parse(body ?? '')
}

const parseEvents = (output: string) =>
  output.split('\n').filter((line) => line.startsWith('data:')).map((line) => JSON.parse(line.slice(5)))

describe('quick-start documentation examples', () => {
  it.each(cases)('generates valid localized JSON and SSE examples for %s', (locale, greeting, followUp) => {
    const block = JSON.parse(getBlockApiOutput(locale)).data
    const continued = JSON.parse(getContinueConversationOutput(locale)).data

    expect(block.query).toBe(greeting)
    expect(continued.query).toBe(followUp)
    expect(block.answer).toContain(greeting)
    expect(continued.answer).toContain(greeting)
    expect(continued.agent_thoughts[0].thought).toBe(continued.answer)

    expect(parseRequest(getBlockApiShell(endpoint, locale))).toMatchObject({ query: greeting, stream: false })
    expect(parseRequest(getStreamApiShell(endpoint, locale))).toMatchObject({ query: greeting, stream: true })
    expect(parseRequest(getContinueConversationShell(endpoint, locale))).toMatchObject({
      query: followUp, stream: false, end_user_id: expect.any(String), conversation_id: expect.any(String),
    })
    expect(parseRequest(getContinueConversationStreamShell(endpoint, locale))).toMatchObject({
      query: followUp, stream: true, end_user_id: expect.any(String), conversation_id: expect.any(String),
    })

    const firstEvents = parseEvents(getStreamApiOutput(locale))
    const nextEvents = parseEvents(getContinueConversationStreamOutput(locale))
    for (const events of [firstEvents, nextEvents]) {
      expect(events).toHaveLength(4)
      expect(events.slice(0, 3).map((event) => event.event)).toEqual([
        'agent_message', 'agent_message', 'agent_message',
      ])
      expect(events[3].event).toBe('agent_end')
    }
    expect(firstEvents.slice(0, 3).map((event) => event.answer).join('')).toBe(block.answer)
    expect(nextEvents.slice(0, 3).map((event) => event.answer).join('')).toBe(continued.answer)
  })

  it('keeps simplified Chinese as the default', () => {
    expect(JSON.parse(getBlockApiOutput()).data.query).toBe('你好')
  })
})
