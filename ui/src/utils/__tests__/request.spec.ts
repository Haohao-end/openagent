import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { post, ssePost, upload } from '@/utils/request'
import { i18n, getAppLocale, setAppLocale, SUPPORTED_LOCALES } from '@/i18n'

const { routerPush } = vi.hoisted(() => ({
  routerPush: vi.fn().mockResolvedValue(undefined),
}))

vi.mock('@/router', () => ({
  default: {
    currentRoute: {
      value: {
        name: 'pages-home',
        fullPath: '/home',
      },
    },
    push: routerPush,
  },
}))

describe('request utils', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('uses stored credentials safely when no active pinia exists', async () => {
    localStorage.setItem(
      'credential',
      JSON.stringify({
        access_token: 'stored-token',
        expire_at: Math.floor(Date.now() / 1000) + 3600,
      }),
    )

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          code: 'success',
          message: 'ok',
          data: { ok: true },
        }),
        {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        },
      ),
    )
    vi.stubGlobal('fetch', fetchMock)

    const response = await post<{ data: { ok: boolean } }>('/notifications/test-1/read')

    expect(response.data.ok).toBe(true)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [, requestInit] = fetchMock.mock.calls[0]
    const headers = requestInit?.headers as Headers
    expect(headers.get('Authorization')).toBe('Bearer stored-token')
  })

  it('dispatches the last SSE event when EOF follows an unterminated data line', async () => {
    const onData = vi.fn()
    const body = new ReadableStream({
      start(controller) {
        controller.enqueue(new TextEncoder().encode('event: message\ndata: {"content":"final"}'))
        controller.close()
      },
    })
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(body, {
      status: 200,
      headers: { 'Content-Type': 'text/event-stream' },
    })))

    await ssePost('/stream', {}, onData)

    expect(onData).toHaveBeenCalledWith({ event: 'message', data: { content: 'final' } })
  })

  it('dispatches events separated by CR-only lines across chunks', async () => {
    const onData = vi.fn()
    const body = new ReadableStream({
      start(controller) {
        controller.enqueue(new TextEncoder().encode('event: message\rdata: {"content":"cr-only"}\r'))
        controller.enqueue(new TextEncoder().encode('\r'))
        controller.enqueue(new TextEncoder().encode('event: message\r\ndata: {"content":\r'))
        controller.enqueue(new TextEncoder().encode('\ndata: "crlf"}\r\r'))
        controller.close()
      },
    })
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(body, {
      status: 200,
      headers: { 'Content-Type': 'text/event-stream' },
    })))

    await ssePost('/stream', {}, onData)

    expect(onData).toHaveBeenCalledWith({ event: 'message', data: { content: 'cr-only' } })
    expect(onData).toHaveBeenNthCalledWith(2, { event: 'message', data: { content: 'crlf' } })
  })

  it('joins multiple SSE data fields before parsing JSON', async () => {
    const onData = vi.fn()
    const stream = 'event: message\ndata: {"content":\ndata: "joined"}\n\n'
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(stream, {
      status: 200,
      headers: { 'Content-Type': 'text/event-stream' },
    })))
    await ssePost('/stream', {}, onData)
    expect(onData).toHaveBeenCalledWith({ event: 'message', data: { content: 'joined' } })
  })

  it('dispatches data frames without an event field as message events', async () => {
    const onData = vi.fn()
    const stream = 'data: {"content":"default-event"}\n\n'
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(stream, {
      headers: { 'Content-Type': 'text/event-stream' },
    })))

    await ssePost('/stream', {}, onData)

    expect(onData).toHaveBeenCalledWith({ event: 'message', data: { content: 'default-event' } })
  })

  it('resets event names after empty SSE frames', async () => {
    const onData = vi.fn()
    const stream = 'event: empty-frame\n\ndata: {"content":"message"}\n\n'
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(stream, {
      status: 200, headers: { 'Content-Type': 'text/event-stream' },
    })))
    await ssePost('/stream', {}, onData)
    expect(onData).toHaveBeenCalledWith({ event: 'message', data: { content: 'message' } })
  })

  it('cancels the response stream when an SSE event cannot be parsed', async () => {
    const cancel = vi.fn()
    const body = new ReadableStream({
      start(controller) {
        controller.enqueue(new TextEncoder().encode('data: invalid-json\n\n'))
      },
      cancel,
    })
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(body, {
      status: 200,
      headers: { 'Content-Type': 'text/event-stream' },
    })))

    await expect(ssePost('/stream', {}, vi.fn())).rejects.toThrow()

    expect(cancel).toHaveBeenCalledOnce()
  })

  it('aborts uploads and rejects ones that stall instead of remaining pending', async () => {
    let xhrInstance!: XMLHttpRequest
    class FakeXMLHttpRequest {
      readyState = 0
      status = 0
      response = null
      timeout = 0
      ontimeout: ((event: ProgressEvent) => void) | null = null
      responseType: XMLHttpRequestResponseType = 'json'
      withCredentials = false
      upload = { onprogress: null as ((event: ProgressEvent) => void) | null }
      onreadystatechange: (() => void) | null = null
      onerror: (() => void) | null = null
      onabort: (() => void) | null = null
      abort = vi.fn(() => this.onabort?.())
      open = vi.fn()
      setRequestHeader = vi.fn()
      send = vi.fn()
      constructor() {
        xhrInstance = this as unknown as XMLHttpRequest
      }
    }
    vi.stubGlobal('XMLHttpRequest', FakeXMLHttpRequest)

    const controller = new AbortController()
    const cancelled = upload('/files/upload', { signal: controller.signal })
    const cancelledXhr = xhrInstance
    controller.abort(); expect(cancelledXhr.abort).toHaveBeenCalledOnce()
    await expect(cancelled).rejects.toMatchObject({ name: 'AbortError' })

    const request = upload('/files/upload')
    expect(xhrInstance.timeout).toBe(100000)
    expect(xhrInstance.ontimeout).toBeTypeOf('function')
    xhrInstance.ontimeout?.(new ProgressEvent('timeout'))
    await expect(request).rejects.toMatchObject({ message: '上传超时' })
  })

  it('does not log upload response bodies', async () => {
    const response = { code: 'success', message: 'ok', data: { id: 'private-file-id' } }
    class FakeXMLHttpRequest {
      readyState = 0
      status = 200
      response = response
      responseType: XMLHttpRequestResponseType = 'json'
      withCredentials = false
      upload = { onprogress: null as ((event: ProgressEvent) => void) | null }
      onreadystatechange: (() => void) | null = null
      onerror: (() => void) | null = null
      open = vi.fn()
      setRequestHeader = vi.fn()
      send = vi.fn(() => {
        this.readyState = 4
        this.onreadystatechange?.()
      })
    }
    const log = vi.spyOn(console, 'log').mockImplementation(() => {})
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.stubGlobal('XMLHttpRequest', FakeXMLHttpRequest)

    try {
      await expect(upload('/files/upload')).resolves.toEqual(response)
      expect(log).not.toHaveBeenCalled()
      expect(error).not.toHaveBeenCalled()
    } finally {
      log.mockRestore()
      error.mockRestore()
    }
  })
})


describe('localized request errors', () => {
  it.each(SUPPORTED_LOCALES)('uses the selected locale %s for request failures', async (locale) => {
    const previous = getAppLocale()
    const t = (key: string) => i18n.global.t(`common.requestErrors.${key}`)

    try {
      setAppLocale(locale)

      vi.stubGlobal('fetch', vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ invalid: true }), { status: 200 }),
      ))

      await expect(post('/invalid')).rejects.toMatchObject({
        message: t('invalidResponse'),
        status: 200,
      })

      for (const [code, key, status] of [
        ['not_found', 'notFound', 404],
        ['forbidden', 'forbidden', 403],
        ['fail', 'requestFailed', 400],
      ] as const) {
        vi.stubGlobal('fetch', vi.fn().mockResolvedValue(
          new Response(JSON.stringify({ code, message: '', data: null }), { status }),
        ))

        await expect(post('/failed')).rejects.toMatchObject({
          message: t(key),
          code,
          status,
        })
      }

      vi.stubGlobal('fetch', vi.fn().mockResolvedValue(
        new Response(JSON.stringify({
          code: 'fail',
          message: 'server-specific-error',
          data: null,
        }), { status: 400 }),
      ))

      await expect(post('/server-error')).rejects.toMatchObject({
        message: 'server-specific-error',
        code: 'fail',
        status: 400,
      })

      vi.stubGlobal('fetch', vi.fn().mockRejectedValue(null))

      await expect(post('/network-error')).rejects.toMatchObject({
        message: t('requestFailed'),
      })

      vi.stubGlobal('fetch', vi.fn().mockResolvedValue(
        new Response(null, { status: 503 }),
      ))

      await expect(ssePost('/stream', {}, vi.fn())).rejects.toMatchObject({
        message: t('networkRequestFailed'),
        status: 503,
      })

      vi.stubGlobal('fetch', vi.fn().mockResolvedValue(
        new Response(null, { status: 200 }),
      ))

      await expect(ssePost('/stream', {}, vi.fn())).rejects.toMatchObject({
        message: t('streamUnreadable'),
      })

      vi.stubGlobal('fetch', vi.fn().mockRejectedValue(
        new DOMException('Aborted', 'AbortError'),
      ))

      await expect(post('/cancelled')).rejects.toMatchObject({
        message: t('cancelled'),
      })

      vi.stubGlobal('fetch', vi.fn().mockResolvedValue(
        new Response(null, { status: 401 }),
      ))

      await expect(ssePost('/unauthorized', {}, vi.fn())).rejects.toMatchObject({
        message: 'unauthorized',
        code: 'unauthorized',
        status: 401,
      })
    } finally {
      setAppLocale(previous)
      vi.unstubAllGlobals()
    }
  })
})
