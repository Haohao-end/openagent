import { ref } from 'vue'
import { useRoute } from 'vue-router'
import {
  type CreateApiKeyRequest,
  type GetApiKeysWithPageResponse,
  type UpdateApiKeyRequest,
} from '@/models/api-key'
import {
  createApiKey,
  deleteApiKey,
  getApiKeysWithPage,
  updateApiKey,
  updateApiKeyIsActive,
} from '@/services/api-key'
import { Message, Modal } from '@arco-design/web-vue'
import { useCredentialStore } from '@/stores/credential'
import { parsePositiveIntegerQuery } from '@/utils/query'
import { getErrorMessage } from '@/utils/error'
import { i18n } from '@/i18n'

const t = (key: string, params?: Record<string, unknown>) =>
  params ? i18n.global.t(key, params) : i18n.global.t(key)

export const useGetApiKeysWithPage = () => {
  // 1.定义hooks所需数据
  const route = useRoute()
  const credentialStore = useCredentialStore()
  const loading = ref(false)
  const api_keys = ref<GetApiKeysWithPageResponse['data']['list']>([])
  const defaultPaginator = {
    current_page: 1,
    page_size: 20,
    total_page: 0,
    total_record: 0,
  }
  const paginator = ref({ ...defaultPaginator })
  let latestLoadRequest = 0
  let latestRequestedPage: number | null = null

  // 2.定义加载数据函数
  const loadApiKeys = async (init: boolean = false) => {
    const targetPage = parsePositiveIntegerQuery(route.query?.current_page, 1)

    if (init) {
      paginator.value = { ...defaultPaginator }
    } else {
      if (
        paginator.value.total_page > 0 &&
        targetPage === (latestRequestedPage ?? paginator.value.current_page) &&
        paginator.value.current_page > paginator.value.total_page
      ) {
        return
      }
      if (loading.value && targetPage === (latestRequestedPage ?? 1)) {
        return
      }
    }

    latestRequestedPage = targetPage
    const requestId = ++latestLoadRequest
    const credential = credentialStore.credential

    try {
      loading.value = true
      const pageSize = parsePositiveIntegerQuery(route.query?.page_size, 20)
      let data = (
        await getApiKeysWithPage({
          current_page: targetPage,
          page_size: pageSize,
        })
      ).data
      if (requestId !== latestLoadRequest || credential !== credentialStore.credential) return
      if (data.paginator.total_record > 0 && data.paginator.current_page > data.paginator.total_page) {
        data = (await getApiKeysWithPage({ current_page: data.paginator.total_page, page_size: pageSize })).data
        if (requestId !== latestLoadRequest || credential !== credentialStore.credential) return
      }

      paginator.value = data.paginator
      api_keys.value = data.list
    } catch (error) {
      if (requestId === latestLoadRequest && credential === credentialStore.credential) throw error
    } finally {
      if (requestId === latestLoadRequest) loading.value = false
    }
  }

  return { loading, api_keys, paginator, loadApiKeys }
}

export const useDeleteApiKey = () => {
  const handleDeleteApiKey = (api_key_id: string, callback?: () => void) => {
    Modal.warning({
      title: t('workspace.apiKey.deleteTitle'),
      content: t('workspace.apiKey.deleteContent'),
      hideCancel: false,
      onOk: async () => {
        try {
          // 1.点击确定后向API接口发起请求
          const resp = await deleteApiKey(api_key_id)
          Message.success(resp.message)
          // 2.调用callback函数指定回调功能
          callback && callback()
        } catch (error: unknown) {
          Message.error(getErrorMessage(error, t('workspace.deleteFailed')))
          throw error
        }
      },
    })
  }

  return { handleDeleteApiKey }
}

export const useUpdateApiKey = () => {
  // 1.定义hooks所需数据
  const loading = ref(false)
  let latestRequest = 0

  // 2.定义更新处理器
  const handleUpdateApiKey = async (api_key_id: string, req: UpdateApiKeyRequest) => {
    const requestId = ++latestRequest
    try {
      loading.value = true
      const resp = await updateApiKey(api_key_id, req)
      if (requestId !== latestRequest) return
      Message.success(resp.message)
      return resp
    } catch (error) {
      if (requestId !== latestRequest) return
      throw error
    } finally {
      if (requestId === latestRequest) {
        loading.value = false
      }
    }
  }

  return { loading, handleUpdateApiKey }
}

export const useUpdateApiKeyIsActive = () => {
  // 1.定义hooks所需数据
  const loading = ref(false)
  let latestRequest = 0

  // 2.定义更新处理器
  const handleUpdateApiKeyIsActive = async (
    api_key_id: string,
    is_active: boolean,
    callback?: () => void,
  ) => {
    const requestId = ++latestRequest
    try {
      loading.value = true
      const resp = await updateApiKeyIsActive(api_key_id, is_active)
      if (requestId !== latestRequest) return
      Message.success(resp.message)
      callback && callback()
      return resp
    } catch (error) {
      if (requestId !== latestRequest) return
      throw error
    } finally {
      if (requestId === latestRequest) {
        loading.value = false
      }
    }
  }

  return { loading, handleUpdateApiKeyIsActive }
}

export const useCreateApiKey = () => {
  // 1.定义hooks所需数据
  const loading = ref(false)
  let latestRequest = 0

  // 2.定义更新处理器
  const handleCreateApiKey = async (req: CreateApiKeyRequest) => {
    const requestId = ++latestRequest
    try {
      loading.value = true
      const resp = await createApiKey(req)
      if (requestId !== latestRequest) return
      Message.success(resp.message || t('workspace.apiKey.createdSuccessfully'))
      return String(resp.data?.api_key || '')
    } catch (error) {
      if (requestId !== latestRequest) return
      throw error
    } finally {
      if (requestId === latestRequest) {
        loading.value = false
      }
    }
  }

  return { loading, handleCreateApiKey }
}
