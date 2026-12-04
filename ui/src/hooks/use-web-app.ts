import { ref } from 'vue'
import { getWebApp, getWebAppConversations, stopWebAppChat, webAppChat } from '@/services/web-app'
import type { WebAppChatRequest } from '@/models/web-app'
import { Message } from '@arco-design/web-vue'
import { getErrorMessage } from '@/utils/error'
import { i18n } from '@/i18n'

const t = (key: string, params?: Record<string, unknown>) =>
  params ? i18n.global.t(key, params) : i18n.global.t(key)

const runWithLoading = async <T>(
  loadingRef: { value: boolean },
  fallbackMessage: string,
  runner: () => Promise<T>,
): Promise<T> => {
  try {
    loadingRef.value = true
    return await runner()
  } catch (error: unknown) {
    Message.error(getErrorMessage(error, fallbackMessage))
    throw error
  } finally {
    loadingRef.value = false
  }
}

export const useGetWebApp = () => {
  // 1.定义自定义hooks所需数据
  const loading = ref(false)
  const web_app = ref<Record<string, any>>({})
  let latestRequest = 0

  // 2.定义加载数据处理器
  const loadWebApp = async (token: string) => {
    const requestId = ++latestRequest
    try {
      loading.value = true
      const resp = await getWebApp(token)
      if (requestId !== latestRequest) return false
      web_app.value = resp.data
      return true
    } catch (error: unknown) {
      if (requestId !== latestRequest) return false
      Message.error(getErrorMessage(error, t('layout.webApp.loadAppFailed')))
      throw error
    } finally {
      if (requestId === latestRequest) loading.value = false
    }
  }

  return { loading, web_app, loadWebApp }
}

export const useWebAppChat = () => {
  // 1.定义hooks所需数据
  const loading = ref(false)

  // 2.定义WebApp对话处理器
  const handleWebAppChat = async (
    token: string,
    req: WebAppChatRequest,
    onData: (event_response: Record<string, any>) => void,
    signal?: AbortSignal,
  ) => {
    try {
      loading.value = true
      await webAppChat(token, req, onData, signal)
    } catch (error: unknown) {
      if (signal?.aborted) return
      Message.error(getErrorMessage(error, t('layout.webApp.sendFailed')))
      throw error
    } finally {
      loading.value = false
    }
  }

  return { loading, handleWebAppChat }
}

export const useStopWebAppChat = () => {
  // 1.定义hooks所需数据
  const loading = ref(false)

  // 2.定义停止WebApp对话处理器
  const handleStopWebAppChat = async (token: string, task_id: string) => {
    await runWithLoading(loading, t('layout.webApp.stopFailed'), async () => {
      await stopWebAppChat(token, task_id)
    })
  }

  return { loading, handleStopWebAppChat }
}

export const useGetAppConversations = () => {
  // 1.定义hooks所需数据
  const loading = ref(false)
  const pinned_conversations = ref<Record<string, any>[]>([])
  const unpinned_conversations = ref<Record<string, any>[]>([])
  let latestRequest = 0

  // 2.定义加载数据处理器
  const loadWebAppConversations = async (token: string) => {
    const requestId = ++latestRequest
    try {
      loading.value = true
      const [pinned_resp, unpinned_resp] = await Promise.all([
        getWebAppConversations(token, true),
        getWebAppConversations(token, false),
      ])
      if (requestId !== latestRequest) return false
      pinned_conversations.value = pinned_resp.data
      unpinned_conversations.value = unpinned_resp.data
      return true
    } catch (error: unknown) {
      if (requestId !== latestRequest) return false
      Message.error(getErrorMessage(error, t('layout.webApp.loadConversationListFailed')))
      throw error
    } finally {
      if (requestId === latestRequest) loading.value = false
    }
  }

  return { loading, pinned_conversations, unpinned_conversations, loadWebAppConversations }
}
