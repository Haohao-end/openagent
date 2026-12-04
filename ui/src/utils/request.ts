import { apiPrefix, httpCode } from '@/config'
import { getActivePinia } from 'pinia'
import router from '@/router'
import { useCredentialStore } from '@/stores/credential'
import {
  clearStoredCredential,
  getCredentialAccessToken,
  getStoredCredential,
  type CredentialLike,
} from '@/utils/auth'
import { createRequestError, getErrorMessage, isRequestError } from '@/utils/error'
import { i18n } from '@/i18n'

// 1.超时时间为100s
const TIME_OUT = 100000

type QueryValue = string | number | boolean | null | undefined
type RequestParams = object
type RequestBody = BodyInit | Record<string, unknown> | null

type FetchOptionType = Omit<RequestInit, 'body' | 'headers'> & {
  params?: RequestParams
  headers?: HeadersInit
  body?: RequestBody
}

type ApiResponse<T = unknown> = {
  code: string
  message: string
  data: T
}

type StreamEventPayload<TData = unknown> = {
  event: string
  data: TData
}

type UploadOptions = {
  method?: string
  url?: string
  headers?: Record<string, string>
  data?: Document | XMLHttpRequestBodyInit | null
  onprogress?: NonNullable<XMLHttpRequestUpload['onprogress']>
  signal?: AbortSignal
}

type RequestOptions = RequestInit & {
  params?: RequestParams
  body?: RequestBody
  headers: Headers
}

type UnknownRecord = Record<string, unknown>

const isRecord = (value: unknown): value is UnknownRecord => {
  return typeof value === 'object' && value !== null
}

const isApiResponse = (value: unknown): value is ApiResponse => {
  if (!isRecord(value)) return false
  return (
    typeof value.code === 'string' &&
    typeof value.message === 'string' &&
    Object.prototype.hasOwnProperty.call(value, 'data')
  )
}

const isJsonBodyRecord = (body: unknown): body is Record<string, unknown> => {
  if (!isRecord(body)) return false
  return (
    !(body instanceof FormData) &&
    !(body instanceof Blob) &&
    !(body instanceof URLSearchParams) &&
    !(body instanceof ArrayBuffer) &&
    !ArrayBuffer.isView(body)
  )
}

const createDefaultHeaders = () => {
  return new Headers({
    'Content-Type': 'application/json',
  })
}

const mergeHeaders = (customHeaders?: HeadersInit) => {
  const headers = createDefaultHeaders()
  if (!customHeaders) return headers

  const nextHeaders = new Headers(customHeaders)
  nextHeaders.forEach((value, key) => headers.set(key, value))
  return headers
}

const createBaseFetchOptions = (): RequestOptions => {
  return {
    method: 'GET',
    mode: 'cors',
    credentials: 'include',
    headers: createDefaultHeaders(),
    redirect: 'follow',
  }
}

const appendParamsToUrl = (url: string, params?: RequestParams): string => {
  if (!params) return url
  const query = new URLSearchParams()

  Object.entries(params as Record<string, unknown>).forEach(([key, value]) => {
    if (value === null || value === undefined) return
    if (typeof value === 'object') {
      query.append(key, JSON.stringify(value))
      return
    }
    const scalarValue = value as QueryValue
    query.append(key, String(scalarValue))
  })

  const queryString = query.toString()
  if (!queryString) return url

  return url.includes('?') ? `${url}&${queryString}` : `${url}?${queryString}`
}

const normalizeRequestBody = (body: RequestBody | undefined): BodyInit | null | undefined => {
  if (body === undefined || body === null) return body
  if (isJsonBodyRecord(body)) return JSON.stringify(body)
  return body
}

const normalizeUnknownError = (error: unknown, fallback: string) => {
  if (isRequestError(error)) return error
  return createRequestError({
    message: getErrorMessage(error, fallback),
    cause: error,
  })
}

export const AUTH_REQUIRED_EVENT = 'llmops:auth-required'

const emitAuthRequired = (redirect: string) => {
  if (typeof window === 'undefined') return
  window.dispatchEvent(
    new CustomEvent(AUTH_REQUIRED_EVENT, {
      detail: { redirect },
    }),
  )
}

const handleUnauthorized = (clearCredential: () => void) => {
  clearCredential()
  const currentRoute = router.currentRoute.value
  emitAuthRequired(currentRoute.fullPath)
}

const NO_PROMPT_PUBLIC_GET_ROUTE_NAMES = new Set([
  'web-apps-index',
  'store-public-apps-list',
  'store-public-apps-preview',
  'store-tools-list',
  'store-skills-list',
  'store-mcp-list',
  'store-workflows-list',
  'store-workflows-preview',
  'openapi-index',
])

const shouldPromptLoginForMethod = (
  method: string | undefined,
  routeName: string,
) => {
  const normalizedMethod = String(method || '').toUpperCase()
  if (normalizedMethod !== 'GET') return true
  return !NO_PROMPT_PUBLIC_GET_ROUTE_NAMES.has(routeName)
}

const buildRequestOptions = (
  fetchOptions: FetchOptionType,
  forceMethod?: string,
): RequestOptions => {
  const headers = mergeHeaders(fetchOptions.headers)
  const options = Object.assign({}, createBaseFetchOptions(), fetchOptions, {
    headers,
  }) as RequestOptions

  if (forceMethod) {
    options.method = forceMethod
  }

  return options
}

const resolveApiUrl = (url: string) => {
  return `${apiPrefix}${url.startsWith('/') ? url : `/${url}`}`
}

const resolveCredentialContext = (): {
  credential: CredentialLike | null
  clearCredential: () => void
} => {
  const activePinia = getActivePinia()
  if (!activePinia) {
    return {
      credential: getStoredCredential(),
      clearCredential: clearStoredCredential,
    }
  }

  const credentialStore = useCredentialStore(activePinia)
  return {
    credential: credentialStore.credential,
    clearCredential: () => credentialStore.clear(),
  }
}

// 4.封装基础的fetch请求
const baseFetch = async <T>(url: string, fetchOptions: FetchOptionType): Promise<T> => {
  const options = buildRequestOptions(fetchOptions)
  const { credential, clearCredential } = resolveCredentialContext()
  const accessToken = getCredentialAccessToken(credential)

  if (accessToken) {
    options.headers.set('Authorization', `Bearer ${accessToken}`)
  }

  const method = String(options.method || 'GET').toUpperCase()
  const requestUrl = appendParamsToUrl(resolveApiUrl(url), method === 'GET' ? options.params : undefined)
  const normalizedBody = method === 'GET' ? undefined : normalizeRequestBody(options.body)

  const { params, body, signal: externalSignal, ...rawRequestInit } = options
  void params
  void body

  let isTimeoutAbort = false
  const controller = new AbortController()
  const timeoutId = globalThis.setTimeout(() => {
    isTimeoutAbort = true
    controller.abort()
  }, TIME_OUT)

  const abortListener = () => controller.abort()
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort()
    } else {
      externalSignal.addEventListener('abort', abortListener, { once: true })
    }
  }

  const requestInit: RequestInit = {
    ...rawRequestInit,
    method,
    signal: controller.signal,
  }

  if (normalizedBody !== undefined) {
    requestInit.body = normalizedBody
    if (normalizedBody instanceof FormData) {
      const headers = new Headers(requestInit.headers)
      headers.delete('Content-Type')
      requestInit.headers = headers
    }
  }

  try {
    const response = await globalThis.fetch(requestUrl, requestInit)
    const json: unknown = await response.json()

    if (!isApiResponse(json)) {
      throw createRequestError({
        message: i18n.global.t('common.requestErrors.invalidResponse'),
        status: response.status,
        response: json,
      })
    }

    if (json.code === httpCode.success) {
      return json as T
    }

    if (json.code === httpCode.unauthorized) {
      const routeName = String(router.currentRoute.value.name || '')
      if (shouldPromptLoginForMethod(method, routeName)) {
        handleUnauthorized(clearCredential)
      } else {
        clearCredential()
      }
      throw createRequestError({
        message: 'unauthorized',
        code: json.code,
        status: response.status,
        response: json,
      })
    }

    if (json.code === httpCode.notFound) {
      await router.push({ name: 'errors-not-found' })
      throw createRequestError({
        message: json.message || i18n.global.t('common.requestErrors.notFound'),
        code: json.code,
        status: response.status,
        response: json,
      })
    }

    if (json.code === httpCode.forbidden) {
      await router.push({ name: 'errors-forbidden' })
      throw createRequestError({
        message: json.message || i18n.global.t('common.requestErrors.forbidden'),
        code: json.code,
        status: response.status,
        response: json,
      })
    }

    throw createRequestError({
      message: json.message || i18n.global.t('common.requestErrors.requestFailed'),
      code: json.code,
      status: response.status,
      response: json,
    })
  } catch (error: unknown) {
    if (isRequestError(error)) {
      throw error
    }

    if (error instanceof DOMException && error.name === 'AbortError') {
      throw createRequestError({
        message: isTimeoutAbort ? i18n.global.t('common.requestErrors.timeout') : i18n.global.t('common.requestErrors.cancelled'),
        cause: error,
      })
    }

    throw normalizeUnknownError(error, i18n.global.t('common.requestErrors.requestFailed'))
  } finally {
    globalThis.clearTimeout(timeoutId)
    externalSignal?.removeEventListener('abort', abortListener)
  }
}

const parseStreamPayload = <TData>(payload: string): TData => {
  return JSON.parse(payload) as TData
}

const handleStream = <TData>(
  response: Response,
  onData: (data: StreamEventPayload<TData>) => void,
): Promise<void> => {
  return new Promise((resolve, reject) => {
    if (!response.ok) {
      reject(
        createRequestError({
          message: i18n.global.t('common.requestErrors.networkRequestFailed'),
          status: response.status,
        }),
      )
      return
    }

    const reader = response.body?.getReader()
    if (!reader) {
      reject(
        createRequestError({
          message: i18n.global.t('common.requestErrors.streamUnreadable'),
          status: response.status,
        }),
      )
      return
    }

    const decoder = new TextDecoder('utf-8')
    let buffer = ''
    let skipLeadingLf = false
    let event = ''
    let data = ''

    const emitEvent = () => {
      if (data === '') {
        event = ''
        return
      }
      const parsedData = parseStreamPayload<TData>(data)
      onData({ event: event || 'message', data: parsedData })
      event = ''
      data = ''
    }

    const rejectAndCancel = (error: unknown) => {
      void reader.cancel(error).catch(() => {})
      reject(normalizeUnknownError(error, i18n.global.t('common.requestErrors.streamParseFailed')))
    }

    const read = () => {
      reader
        .read()
        .then((result: ReadableStreamReadResult<Uint8Array>) => {
          if (result.done) {
            try {
              const finalLine = buffer.trim()
              if (finalLine.startsWith('event:')) event = finalLine.slice(6).trim()
              if (finalLine.startsWith('data:')) data += `${data ? '\n' : ''}${finalLine.slice(5).trim()}`
              emitEvent()
              resolve()
            } catch (error: unknown) {
              rejectAndCancel(error)
            }
            return
          }

          let chunk = decoder.decode(result.value, { stream: true })
          if (skipLeadingLf && chunk) {
            if (chunk.startsWith('\n')) chunk = chunk.slice(1)
            skipLeadingLf = false
          }
          if (chunk) skipLeadingLf = chunk.endsWith('\r')
          buffer += chunk
          const lines = buffer.split(/\r\n|\r|\n/)
          buffer = lines.pop() || ''

          try {
            lines.forEach((rawLine) => {
              const line = rawLine.trim()
              if (line.startsWith('event:')) {
                event = line.slice(6).trim()
              } else if (line.startsWith('data:')) {
                const payload = line.slice(5).trim()
                data = data ? `${data}\n${payload}` : payload
              }

              // 每个事件以空行结束，只有event和data同时存在才视为完整事件
              if (line === '') {
                emitEvent()
              }
            })
          } catch (error: unknown) {
            rejectAndCancel(error)
            return
          }

          read()
        })
        .catch((error: unknown) => {
          reject(normalizeUnknownError(error, i18n.global.t('common.requestErrors.streamReadFailed')))
        })
    }

    read()
  })
}

// 5.封装基于post的sse(流式事件响应)请求
export const ssePost = async <TData = unknown, TResponse = unknown>(
  url: string,
  fetchOptions: FetchOptionType,
  onData: (data: StreamEventPayload<TData>) => void,
): Promise<TResponse | void> => {
  const options = buildRequestOptions(fetchOptions, 'POST')
  const { credential, clearCredential } = resolveCredentialContext()
  const accessToken = getCredentialAccessToken(credential)
  if (accessToken) {
    options.headers.set('Authorization', `Bearer ${accessToken}`)
  }

  const requestUrl = resolveApiUrl(url)
  const normalizedBody = normalizeRequestBody(options.body)
  const { params, body, ...rawRequestInit } = options
  void params
  void body

  const requestInit: RequestInit = {
    ...rawRequestInit,
    method: 'POST',
  }

  if (normalizedBody !== undefined) {
    requestInit.body = normalizedBody
    if (normalizedBody instanceof FormData) {
      const headers = new Headers(requestInit.headers)
      headers.delete('Content-Type')
      requestInit.headers = headers
    }
  }

  const response = await globalThis.fetch(requestUrl, requestInit)

  if (response.status === 401) {
    handleUnauthorized(clearCredential)
    throw createRequestError({
      message: 'unauthorized',
      code: httpCode.unauthorized,
      status: response.status,
    })
  }

  const contentType = response.headers.get('Content-Type')
  if (contentType?.includes('application/json')) {
    const json: unknown = await response.json()
    if (isApiResponse(json) && json.code === httpCode.unauthorized) {
      handleUnauthorized(clearCredential)
      throw createRequestError({
        message: 'unauthorized',
        code: json.code,
        status: response.status,
        response: json,
      })
    }
    return json as TResponse
  }

  return await handleStream(response, onData)
}

export const upload = <T>(url: string, options: UploadOptions = {}): Promise<T> => {
  const urlWithPrefix = resolveApiUrl(url)

  const defaultOptions: Required<Pick<UploadOptions, 'method' | 'url' | 'headers'>> & {
    data: Document | XMLHttpRequestBodyInit | null
  } = {
    method: 'POST',
    url: urlWithPrefix,
    headers: {},
    data: null,
  }

  const mergedOptions = {
    ...defaultOptions,
    ...options,
    headers: {
      ...defaultOptions.headers,
      ...(options.headers || {}),
    },
  }

  const { credential, clearCredential } = resolveCredentialContext()
  const accessToken = getCredentialAccessToken(credential)
  if (accessToken) {
    mergedOptions.headers.Authorization = `Bearer ${accessToken}`
  }

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    const signal = mergedOptions.signal, abort = () => xhr.abort()
    const removeAbortListener = () => signal?.removeEventListener('abort', abort)
    const rejectAbort = () => reject(new DOMException('The operation was aborted.', 'AbortError'))

    xhr.open(mergedOptions.method, mergedOptions.url)
    Object.entries(mergedOptions.headers).forEach(([key, value]) => {
      xhr.setRequestHeader(key, value)
    })

    xhr.withCredentials = true
    xhr.responseType = 'json'
    xhr.timeout = TIME_OUT

    xhr.onreadystatechange = () => {
      if (xhr.readyState !== 4) return
      removeAbortListener()

      if (xhr.status !== 200) {
        reject(
          createRequestError({
            message: i18n.global.t('common.requestErrors.uploadFailed'),
            status: xhr.status,
            response: xhr.response,
          }),
        )
        return
      }

      const response: unknown = xhr.response

      if (!isApiResponse(response)) {
        reject(
          createRequestError({
            message: i18n.global.t('common.requestErrors.uploadInvalidResponse'),
            status: xhr.status,
            response,
          }),
        )
        return
      }

      if (response.code === httpCode.success) {
        resolve(response as T)
        return
      }

      if (response.code === httpCode.unauthorized) {
        handleUnauthorized(clearCredential)
        reject(
          createRequestError({
            message: 'unauthorized',
            code: response.code,
            status: xhr.status,
            response,
          }),
        )
        return
      }

      reject(
        createRequestError({
          message: response.message || i18n.global.t('common.requestErrors.uploadFailed'),
          code: response.code,
          status: xhr.status,
          response,
        }),
      )
    }

    xhr.ontimeout = () => {
      removeAbortListener()
      reject(
        createRequestError({
          message: i18n.global.t('common.requestErrors.uploadTimeout'),
          status: xhr.status,
        }),
      )
    }

    xhr.onerror = () => {
      removeAbortListener()
      console.error('[Upload] Network error')
      reject(
        createRequestError({
          message: i18n.global.t('common.requestErrors.networkError'),
          status: xhr.status,
        }),
      )
    }

    xhr.onabort = rejectAbort
    xhr.upload.onprogress = mergedOptions.onprogress || null
    if (signal?.aborted) return rejectAbort()
    signal?.addEventListener('abort', abort, { once: true })
    xhr.send(mergedOptions.data)
  })
}

export const request = <T>(url: string, options: FetchOptionType = {}) => {
  return baseFetch<T>(url, options)
}

export const get = <T>(url: string, options: FetchOptionType = {}) => {
  return request<T>(url, Object.assign({}, options, { method: 'GET' }))
}

export const post = <T>(url: string, options: FetchOptionType = {}) => {
  return request<T>(url, Object.assign({}, options, { method: 'POST' }))
}
