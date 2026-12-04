import { ref } from 'vue'
import type {
  CompareMessagesData,
  GetConversationMessagesWithPageResponse,
  GetRecentConversationsResponse,
  MessageTraceData,
  ReplayMessageRequest,
  ReplaySnapshotData,
} from '@/models/conversation'
import { mergeChatHistoryMessages, type CallableTraceEvent } from '@/views/shared/chat-stream'
import {
  compareMessages,
  deleteConversation,
  deleteMessage,
  getRecentConversations,
  getConversationMessages,
  getConversationName,
  getMessageTrace,
  replayMessage,
  updateConversationIsPinned,
  updateConversationName,
} from '@/services/conversation'
import { Message, Modal } from '@arco-design/web-vue'
import { getErrorMessage } from '@/utils/error'
import { i18n } from '@/i18n'

const t = (key: string, params?: Record<string, unknown>) =>
  params ? i18n.global.t(key, params) : i18n.global.t(key)
export const useGetConversationMessagesWithPage = () => {
  // 1.定义hooks所需数据
  const loading = ref(false)
  let latestRequest = 0
  type ConversationMessage = GetConversationMessagesWithPageResponse['data']['list'][number] & {
    render_id: string
    callable_trace_events?: CallableTraceEvent[]
  }
  const messages = ref<ConversationMessage[]>([])
  const created_at = ref(0)
  const defaultPaginator = {
    current_page: 1,
    page_size: 5,
    total_page: 0,
    total_record: 0,
  }
  const paginator = ref({ ...defaultPaginator })

  // 2.定义加载数据函数
  const loadConversationMessagesWithPage = async (
    conversation_id: string,
    init: boolean = false,
  ) => {
    // 2.1 判断是否为初始化，如果是则先初始化分页器
    if (init) {
      paginator.value = { ...defaultPaginator }
      created_at.value = 0
    } else if (loading.value || paginator.value.current_page > paginator.value.total_page) {
      return
    }

    const requestId = ++latestRequest
    // 2.2 加载更多数据
    try {
      loading.value = true
      const resp = await getConversationMessages(conversation_id, {
        current_page: paginator.value.current_page,
        page_size: paginator.value.page_size,
        created_at: created_at.value,
      })
      if (requestId !== latestRequest) return
      const data = resp.data

      // 2.3 更新分页器
      paginator.value = data.paginator

      // 2.4 判断是否存在更多数据
      if (paginator.value.current_page <= paginator.value.total_page) {
        paginator.value.current_page += 1
      }

      // 2.5 追加或者覆盖数据
      if (init) {
        messages.value = mergeChatHistoryMessages([], data.list, 'conversation-history')
        // Keep a stable snapshot cursor so later page loads continue the same slice.
        created_at.value = messages.value[0]?.created_at ?? 0
      } else {
        messages.value = mergeChatHistoryMessages(
          messages.value,
          data.list,
          'conversation-history',
        )
      }
    } catch (error) {
      if (requestId === latestRequest) throw error
    } finally {
      if (requestId === latestRequest) loading.value = false
    }
  }

  return { loading, messages, paginator, loadConversationMessagesWithPage }
}

export const useDeleteConversation = () => {
  const handleDeleteConversation = (conversation_id: string, success_callback?: () => void) => {
    Modal.warning({
      title: t('workspace.conversation.deleteTitle'),
      content: t('workspace.conversation.deleteContent'),
      hideCancel: false,
      onOk: async () => {
        try {
          // 1.点击确定后向API接口发起请求
          const resp = await deleteConversation(conversation_id)
          Message.success(resp.message)

          // 2.调用callback函数指定回调功能
          success_callback && success_callback()
        } catch (error: unknown) {
          Message.error(getErrorMessage(error, t('workspace.conversation.deleteFailed')))
          throw error
        }
      },
    })
  }

  return { handleDeleteConversation }
}

export const useDeleteMessage = () => {
  // 1.定义hooks所需数据
  const loading = ref(false)
  let activeRequests = 0

  // 2.定义删除消息处理器
  const handleDeleteMessage = async (conversation_id: string, message_id: string) => {
    activeRequests++
    try {
      loading.value = true
      await deleteMessage(conversation_id, message_id)
    } finally {
      activeRequests--
      if (activeRequests <= 0) {
        activeRequests = 0
        loading.value = false
      }
    }
  }

  return { loading, handleDeleteMessage }
}

export const useGetConversationName = () => {
  // 1.定义hooks所需数据
  const loading = ref(false)
  let latestRequest = 0
  const name = ref<string>('')

  // 2.定义加载数据处理器
  const loadConversationName = async (conversation_id: string) => {
    const requestId = ++latestRequest
    try {
      loading.value = true
      const resp = await getConversationName(conversation_id)
      if (requestId !== latestRequest) return
      name.value = resp.data.name
    } finally {
      if (requestId === latestRequest) loading.value = false
    }
  }

  const clearConversationName = () => {
    latestRequest += 1
    loading.value = false
    name.value = ''
  }

  return { loading, name, loadConversationName, clearConversationName }
}

export const useUpdateConversationName = () => {
  // 1.定义hooks所需数据
  const loading = ref(false)
  let latestRequest = 0

  // 2.定义更新会话名字处理器
  const handleUpdateConversationName = async (conversation_id: string, name: string) => {
    const requestId = ++latestRequest
    try {
      loading.value = true
      const resp = await updateConversationName(conversation_id, name)
      if (requestId === latestRequest) {
        Message.success(resp.message)
      }
      return resp
    } finally {
      if (requestId === latestRequest) {
        loading.value = false
      }
    }
  }

  return { loading, handleUpdateConversationName }
}

export const useUpdateConversationIsPinned = () => {
  // 1.定义hooks所需数据
  const loading = ref(false)
  let latestRequest = 0

  // 2.定义更新置顶状态处理器
  const handleUpdateConversationIsPinned = async (
    conversation_id: string,
    is_pinned: boolean = false,
    success_callback?: () => void,
  ) => {
    const requestId = ++latestRequest
    try {
      loading.value = true
      const resp = await updateConversationIsPinned(conversation_id, is_pinned)
      if (requestId === latestRequest) {
        Message.success(resp.message)
        success_callback && success_callback()
      }
    } finally {
      if (requestId === latestRequest) {
        loading.value = false
      }
    }
  }

  return { loading, handleUpdateConversationIsPinned }
}

export type LoadRecentConversationsResult = 'APPLIED' | 'STALE' | 'ERROR'

export const useGetRecentConversations = () => {
  // 1.定义hooks所需数据
  const loading = ref(false)
  const conversations = ref<GetRecentConversationsResponse['data']>([])
  let latestRequest = 0

  const invalidateRecentConversations = () => {
    latestRequest++
    loading.value = false
  }

  // 2.定义加载最近会话列表处理器
  const loadRecentConversations = async (
    limit: number = 20,
  ): Promise<LoadRecentConversationsResult> => {
    const requestId = ++latestRequest
    try {
      loading.value = true
      const resp = await getRecentConversations(limit)
      if (requestId !== latestRequest) return 'STALE'
      const data = resp.data || []
      conversations.value = data
      return 'APPLIED'
    } catch (error) {
      if (requestId !== latestRequest) return 'STALE'
      return 'ERROR'
    } finally {
      if (requestId === latestRequest) loading.value = false
    }
  }

  return { loading, conversations, loadRecentConversations, invalidateRecentConversations }
}

export const useGetMessageTrace = () => {
  const loading = ref(false)
  const trace = ref<MessageTraceData | null>(null)
  let latestRequest = 0

  const clearMessageTrace = () => {
    latestRequest += 1
    loading.value = false
    trace.value = null
  }

  const loadMessageTrace = async (message_id: string) => {
    const requestId = ++latestRequest
    try {
      loading.value = true
      const resp = await getMessageTrace(message_id)
      if (requestId !== latestRequest) return
      trace.value = resp.data
      return resp.data
    } catch (error) {
      if (requestId !== latestRequest) return
      throw error
    } finally {
      if (requestId === latestRequest) loading.value = false
    }
  }

  return { loading, trace, loadMessageTrace, clearMessageTrace }
}

export const useCompareMessages = () => {
  const loading = ref(false)
  const comparison = ref<CompareMessagesData | null>(null)
  let latestRequest = 0

  const clearComparison = () => {
    latestRequest += 1
    loading.value = false
    comparison.value = null
  }

  const loadComparison = async (target_message_id: string, base_message_id: string) => {
    const requestId = ++latestRequest
    try {
      loading.value = true
      const resp = await compareMessages({ target_message_id, base_message_id })
      if (requestId !== latestRequest) return
      comparison.value = resp.data
      return resp.data
    } catch (error) {
      if (requestId !== latestRequest) return
      throw error
    } finally {
      if (requestId === latestRequest) loading.value = false
    }
  }

  return { loading, comparison, loadComparison, clearComparison }
}

export const useReplayMessage = () => {
  const loading = ref(false)
  const snapshot = ref<ReplaySnapshotData | null>(null)
  let latestRequest = 0

  const clearReplay = () => {
    latestRequest += 1
    loading.value = false
    snapshot.value = null
  }

  const executeReplay = async (message_id: string, req?: ReplayMessageRequest) => {
    const requestId = ++latestRequest
    try {
      loading.value = true
      const resp = await replayMessage(message_id, req)
      if (requestId !== latestRequest) return
      snapshot.value = resp.data
      return resp.data
    } catch (error) {
      if (requestId !== latestRequest) return
      throw error
    } finally {
      if (requestId === latestRequest) loading.value = false
    }
  }

  return { loading, snapshot, executeReplay, clearReplay }
}
