import { ref } from 'vue'
import type {
  CreateWorkflowRequest,
  GetWorkflowsWithPageResponse,
  UpdateDraftGraphRequest,
  UpdateWorkflowRequest,
  WorkflowResultTraceData,
} from '@/models/workflow'
import {
  cancelPublishWorkflow,
  createWorkflow,
  debugWorkflow,
  deleteWorkflow,
  generateIconPreview,
  getDraftGraph,
  getWorkflow,
  getWorkflowResultTrace,
  getWorkflowsWithPage,
  publishWorkflow,
  regenerateIcon,
  shareWorkflow,
  updateDraftGraph,
  updateWorkflow,
} from '@/services/workflow'
import { useRouter } from 'vue-router'
import { Message, Modal } from '@arco-design/web-vue'
import { getErrorMessage } from '@/utils/error'
import { isValidWorkflowToolCallName } from '@/utils/workflow'
import { i18n } from '@/i18n'

const t = (key: string, params?: Record<string, unknown>) =>
  params ? i18n.global.t(key, params) : i18n.global.t(key)

export const useGetWorkflowsWithPage = () => {
  // 1.定义hooks所需数据
  const loading = ref(false)
  let latestRequest = 0
  const workflows = ref<GetWorkflowsWithPageResponse['data']['list']>([])
  const defaultPaginator = {
    current_page: 1,
    page_size: 20,
    total_page: 0,
    total_record: 0,
  }
  const paginator = ref({ ...defaultPaginator })

  // 2.定义加载数据函数
  const loadWorkflows = async (
    search_word: string = '',
    status: string = '',
    init: boolean = false,
  ) => {
    // 2.1 判断是否是初始化，并检查分页器
    if (init) {
      paginator.value = { ...defaultPaginator }
    } else if (loading.value || paginator.value.current_page > paginator.value.total_page) {
      return
    }

    const requestId = ++latestRequest
    try {
      // 2.2 调用接口获取响应数据
      loading.value = true
      const resp = await getWorkflowsWithPage({
        current_page: paginator.value.current_page,
        page_size: paginator.value.page_size,
        search_word,
        status,
      })
      if (requestId !== latestRequest) return
      const data = resp.data

      // 2.3 更新分页器
      paginator.value = data.paginator

      // 2.4 判断是否存在更多数据
      if (paginator.value.current_page <= paginator.value.total_page) {
        paginator.value.current_page += 1
      }

      // 2.5 判断是追加或者是覆盖数据
      if (init) {
        workflows.value = data.list
      } else {
        workflows.value.push(...data.list)
      }
    } catch (error) {
      if (requestId === latestRequest) throw error
    } finally {
      if (requestId === latestRequest) loading.value = false
    }
  }

  return { loading, workflows, paginator, loadWorkflows }
}

export const useCreateWorkflow = () => {
  // 1.定义hooks所需数据
  const loading = ref(false)
  const router = useRouter()
  let latestRequest = 0

  // 2.定义创建工作流处理器
  const handleCreateWorkflow = async (
    req: CreateWorkflowRequest,
    shouldNavigate: () => boolean = () => true,
  ) => {
    if (!isValidWorkflowToolCallName(req.tool_call_name)) {
      throw new Error(t('workflowEditor.workflowModal.toolCallNameRule'))
    }

    const requestId = ++latestRequest
    try {
      // 3.调用API接口创建工作流
      loading.value = true
      const resp = await createWorkflow(req)
      if (requestId !== latestRequest) return

      // 4.创建成功提示并跳转页面
      Message.success(t('workspace.workflow.createdSuccessfully'))
      if (!shouldNavigate()) return
      await router.push({
        name: 'space-workflows-detail',
        params: {
          workflow_id: resp.data.id,
        },
      })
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

  return { loading, handleCreateWorkflow }
}

export const useUpdateWorkflow = () => {
  // 1.定义hooks所需数据
  const loading = ref(false)
  let latestRequest = 0

  // 2.定义更新工作流处理器
  const handleUpdateWorkflow = async (workflow_id: string, req: UpdateWorkflowRequest) => {
    if (!isValidWorkflowToolCallName(req.tool_call_name)) {
      throw new Error(t('workflowEditor.workflowModal.toolCallNameRule'))
    }

    const requestId = ++latestRequest
    try {
      // 3.调用api接口更新工作流
      loading.value = true
      const resp = await updateWorkflow(workflow_id, req)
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

  return { loading, handleUpdateWorkflow }
}

export const useGetWorkflow = () => {
  // 1.定义hooks所需数据
  const loading = ref(false)
  let latestRequest = 0
  const workflow = ref<Record<string, any>>({})

  // 2.定义或区间数据函数
  const loadWorkflow = async (workflow_id: string) => {
    const requestId = ++latestRequest
    try {
      // 3.调用API接口获取工作流基础信息
      loading.value = true
      const resp = await getWorkflow(workflow_id)
      if (requestId === latestRequest) workflow.value = resp.data
    } catch (error: unknown) {
      if (requestId === latestRequest) throw error
    } finally {
      if (requestId === latestRequest) loading.value = false
    }
  }

  return { loading, workflow, loadWorkflow }
}

export const useDeleteWorkflow = () => {
  const handleDeleteWorkflow = (workflow_id: string, callback?: () => void) => {
    Modal.warning({
      title: t('workspace.workflow.deleteTitle'),
      content: t('workspace.workflow.deleteContent'),
      hideCancel: false,
      onOk: async () => {
        try {
          // 1.点击确定后向API接口发起请求
          const resp = await deleteWorkflow(workflow_id)
          Message.success(resp.message)
          // 2.调用callback函数指定回调功能
          callback && callback()
        } catch (error: unknown) {
          Message.error(getErrorMessage(error, t('workspace.workflow.deleteFailed')))
          throw error
        }
      },
    })
  }

  return { handleDeleteWorkflow }
}

export const useGetDraftGraph = () => {
  // 1.定义hooks所需数据
  const loading = ref(false)
  const nodes = ref<any[]>([])
  const edges = ref<any[]>([])
  let latestRequest = 0

  // 2.定义加载数据函数
  const loadDraftGraph = async (workflow_id: string) => {
    const requestId = ++latestRequest
    try {
      // 3.调用api获取数据
      loading.value = true
      const resp = await getDraftGraph(workflow_id)
      if (requestId !== latestRequest) return
      const data = resp.data

      // 4.处理节点数据并赋值
      nodes.value = data.nodes.map((node) => {
        // 5.删除不传递的数据并构建新节点数据存储到data中
        const { id, node_type: type, position, ...data } = node
        return { id, type, position, data }
      })

      // 6.处理边数据
      edges.value = data.edges.map((edge) => {
        // 7.将后端的字段名转换为 Vue Flow 的字段名
        const { source_handle, target_handle, ...rest } = edge

        // 对于 if_else 节点，如果 source_handle 是 null，默认设置为 "true"
        const finalSourceHandle = edge.source_type === 'if_else'
          ? (source_handle || 'true')
          : (source_handle || undefined)

        // 为 if_else 节点的边添加标签
        const label = edge.source_type === 'if_else'
          ? (finalSourceHandle === 'true' ? 'True' : 'False')
          : undefined

        return {
          ...rest,
          sourceHandle: finalSourceHandle,
          targetHandle: target_handle || undefined,
          label,
          animated: true,
          style: { strokeWidth: 2, stroke: '#9ca3af' },
        }
      })
    } catch (error: unknown) {
      if (requestId === latestRequest) throw error
    } finally {
      if (requestId === latestRequest) loading.value = false
    }
  }

  return { loading, nodes, edges, loadDraftGraph }
}

export const useUpdateDraftGraph = () => {
  // 1.定义hooks所需数据
  const loading = ref(false)

  // 2.定义更新草稿图配置处理器
  const handleUpdateDraftGraph = async (
    workflow_id: string,
    req: UpdateDraftGraphRequest,
    is_notify: boolean = true,
  ) => {
    try {
      // 3.调用api接口更新草稿图配置
      loading.value = true
      const resp = await updateDraftGraph(workflow_id, req)
      is_notify && Message.success(resp.message)
      return true
    } catch (error: unknown) {
      Message.error(getErrorMessage(error, t('workflowEditor.workflowModal.saveFailed')))
      return false
    } finally {
      loading.value = false
    }
  }

  // 3.定义图配置数据转请求数据函数
  const convertGraphToReq = (
    nodes: Record<string, any>[],
    edges: Record<string, any>[],
  ): UpdateDraftGraphRequest => {
    return {
      nodes: nodes.map((node) => {
        return {
          id: node.id,
          node_type: node.type,
          position: node.position,
          ...node.data,
        }
      }),
      edges: edges.map((edge) => {
        return {
          id: edge.id,
          source: edge.source,
          source_type: edge.source_type,
          target: edge.target,
          target_type: edge.target_type,
          // 对于 if_else 节点，source_handle 必须是 "true" 或 "false"
          // 保持原值，不做默认值处理（避免将 "false" 误改为 "true"）
          source_handle: edge.source_handle || null,
          target_handle: edge.target_handle || null,
        }
      }),
    }
  }

  return { loading, convertGraphToReq, handleUpdateDraftGraph }
}

export const usePublishWorkflow = () => {
  // 1.定义hooks所需数据
  const loading = ref(false)

  // 2.定义发布工作流处理器
  const handlePublishWorkflow = async (workflow_id: string) => {
    try {
      // 3.调用api接口发布工作流
      loading.value = true
      const resp = await publishWorkflow(workflow_id)
      Message.success(resp.message)
    } finally {
      loading.value = false
    }
  }

  return { loading, handlePublishWorkflow }
}

export const useCancelPublishWorkflow = () => {
  // 1.定义hooks所需数据
  const loading = ref(false)

  // 2.定义取消发布处理器
  const handleCancelPublish = async (workflow_id: string) => {
    try {
      // 3.调用api取消发布工作流
      loading.value = true
      const resp = await cancelPublishWorkflow(workflow_id)
      Message.success(resp.message)
    } catch (error: unknown) {
      Message.error(getErrorMessage(error, t('appStudio.shell.workflowActionFailed')))
      throw error
    } finally {
      loading.value = false
    }
  }

  return { loading, handleCancelPublish }
}

export const useDebugWorkflow = (getFallbackErrorMessage: () => string) => {
  // 1.定义hooks所需数据
  const loading = ref(false)
  const error = ref('')
  let latestRequest = 0
  let activeRequestController: AbortController | undefined

  // 2.定义调试会话处理器
  const handleDebugWorkflow = async (
    workflow_id: string,
    inputs: Record<string, unknown>,
    onData: (event_response: Record<string, unknown>) => void,
  ) => {
    const requestId = ++latestRequest
    activeRequestController?.abort()
    const controller = new AbortController()
    activeRequestController = controller
    try {
      loading.value = true
      const resp = await debugWorkflow(workflow_id, inputs, onData, controller.signal)

      // 2.1 判断响应内容是否存在，如果存在则表示该接口为非流式输出，意味着接口出错
      if (typeof resp === 'object' && resp !== null) {
        const message = 'message' in resp ? resp.message : undefined
        if (requestId === latestRequest) {
          error.value =
            typeof message === 'string' && message.trim()
              ? message
              : getFallbackErrorMessage()
        }
      }
    } finally {
      if (requestId === latestRequest) {
        loading.value = false
        if (activeRequestController === controller) activeRequestController = undefined
      }
    }
  }

  const cancelDebugWorkflow = () => {
    latestRequest += 1
    activeRequestController?.abort()
    activeRequestController = undefined
    loading.value = false
  }

  return { loading, error, handleDebugWorkflow, cancelDebugWorkflow }
}

export const useRegenerateIcon = () => {
  // 1.定义hooks所需数据
  const loading = ref(false)
  const icon = ref<string>('')

  // 2.定义重新生成图标函数
  const handleRegenerateIcon = async (workflow_id: string, shouldNotifyError = () => true) => {
    try {
      loading.value = true
      const resp = await regenerateIcon(workflow_id)
      icon.value = resp.data.icon
      return resp.data.icon
    } catch (error: unknown) {
      let errorMessage = t('appStudio.createModal.regenerateIconFailed')
      const normalizedMessage = getErrorMessage(error, '')
      if (normalizedMessage.includes('API_KEY')) {
        errorMessage = t('appStudio.createModal.iconServiceUnavailable')
      }
      if (shouldNotifyError()) Message.error(errorMessage)
      throw error
    } finally {
      loading.value = false
    }
  }

  return { loading, icon, handleRegenerateIcon }
}

export const useGenerateIconPreview = () => {
  // 1.定义hooks所需数据
  const loading = ref(false)
  const icon = ref<string>('')

  // 2.定义生成图标预览函数
  const handleGenerateIconPreview = async (name: string, description: string, shouldNotifyError = () => true) => {
    try {
      loading.value = true
      const resp = await generateIconPreview(name, description)
      icon.value = resp.data.icon
      return resp.data.icon
    } catch (error: unknown) {
      if (shouldNotifyError()) Message.error(getErrorMessage(error, t('workspace.generateIconFailed')))
      throw error
    } finally {
      loading.value = false
    }
  }

  return { loading, icon, handleGenerateIconPreview }
}

export const useGetPublicWorkflows = () => {
  // 1.定义hooks所需数据
  const loading = ref(false)
  const workflows = ref<GetWorkflowsWithPageResponse['data']['list']>([])
  let latestRequest = 0

  // 2.定义加载数据函数
  const loadPublicWorkflows = async (search_word: string = '') => {
    const requestId = ++latestRequest
    try {
      // 3.调用接口获取响应数据
      loading.value = true
      const resp = await getWorkflowsWithPage({
        current_page: 1,
        page_size: 100,
        search_word,
        status: '',
      }, true)
      if (requestId !== latestRequest) return
      workflows.value = resp.data.list
    } finally {
      if (requestId === latestRequest) {
        loading.value = false
      }
    }
  }

  return { loading, workflows, loadPublicWorkflows }
}

export const useShareWorkflow = () => {
  // 1.定义hooks所需数据
  const loading = ref(false)

  // 2.定义分享工作流处理器
  const handleShareWorkflow = async (workflow_id: string, is_public: boolean) => {
    try {
      loading.value = true
      const resp = await shareWorkflow(workflow_id, is_public)
      Message.success(resp.message)
    } catch (error: unknown) {
      Message.error(getErrorMessage(error, t('appStudio.shell.workflowActionFailed')))
      throw error
    } finally {
      loading.value = false
    }
  }

  return { loading, handleShareWorkflow }
}

export const useGetWorkflowResultTrace = () => {
  const loading = ref(false)
  const trace = ref<WorkflowResultTraceData | null>(null)
  let latestRequest = 0

  const clearWorkflowResultTrace = () => {
    latestRequest += 1
    loading.value = false
    trace.value = null
  }

  const loadWorkflowResultTrace = async (workflow_id: string, result_id: string) => {
    const requestId = ++latestRequest
    try {
      loading.value = true
      const resp = await getWorkflowResultTrace(workflow_id, result_id)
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

  return { loading, trace, loadWorkflowResultTrace, clearWorkflowResultTrace }
}
