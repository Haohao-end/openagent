<script setup lang="ts">
import { useUpdateConversationName } from '@/hooks/use-conversation'
import { Message, type Form, type ValidatedError } from '@arco-design/web-vue'
import { getErrorMessage } from '@/utils/error'
import { onUnmounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'

// 1.定义自定义组件所需数据
const props = defineProps({
  conversation_id: { type: String, default: '', required: false },
  conversation_name: { type: String, default: '', required: false },
  visible: { type: Boolean, required: true },
  success_callback: { type: Function, required: false },
})
const { t } = useI18n()
const emits = defineEmits(['update:visible', 'update:conversation_id'])
const {
  loading: updateConversationNameLoading,
  handleUpdateConversationName, //
} = useUpdateConversationName()
const defaultForm = { name: '' }
const form = ref({ ...defaultForm })
const formRef = ref<InstanceType<typeof Form>>()
let saveSession = 0

// 2.定义隐藏模态窗函数
const hideModal = () => {
  saveSession += 1
  emits('update:visible', false)
}

// 3.定义表单提交函数
const saveName = async ({ errors }: { errors: Record<string, ValidatedError> | undefined }) => {
  // 3.1 判断表单是否出错
  if (errors || updateConversationNameLoading.value) return

  // 3.2 检测是保存还是新增，调用不同的API接口
  const requestSession = ++saveSession
  const conversationId = props.conversation_id
  const name = form.value.name
  const successCallback = props.success_callback
  try {
    await handleUpdateConversationName(conversationId, name)
  } catch (error: unknown) {
    if (requestSession === saveSession && props.visible) {
      Message.error(getErrorMessage(error, t('common.conversation.renameFailed')))
    }
    return
  }
  if (requestSession !== saveSession || !props.visible) return

  // 3.3 完成保存操作，隐藏模态窗并调用回调函数
  successCallback && successCallback(conversationId, name)
  emits('update:visible', false)
}

// 4.监听模态窗显示状态变化
watch(
  () => [props.visible, props.conversation_id] as const,
  ([newValue]) => {
    saveSession += 1
    // 4.1 清除表单校验信息
    formRef.value?.resetFields()

    // 4.2 关闭弹窗，需要清空表单数据
    if (!newValue) {
      form.value = { ...defaultForm }
      emits('update:conversation_id', '')
      return
    }

    // 4.3 打开弹窗时回填当前会话名称
    form.value.name = props.conversation_name
  },
  { flush: 'sync' },
)

onUnmounted(() => {
  saveSession += 1
})
</script>

<template>
  <a-modal
    :width="520"
    :visible="props.visible"
    hide-title
    :footer="false"
    modal-class="rounded-xl"
    @cancel="hideModal"
  >
    <!-- 顶部标题 -->
    <div class="flex items-center justify-between">
      <div class="text-lg font-bold text-gray-700">{{ t('auth.nameModal.rename') }}</div>
      <a-button type="text" class="!text-gray-700" size="small" @click="hideModal">
        <template #icon>
          <icon-close />
        </template>
      </a-button>
    </div>
    <!-- 中间表单 -->
    <div class="pt-6">
      <a-form ref="formRef" :model="form" layout="vertical" @submit="saveName">
        <a-form-item
          field="name"
          :label="t('auth.nameModal.nameLabel')"
          asterisk-position="end"
          :rules="[{ required: true, message: t('auth.nameModal.nameRequired') }]"
        >
          <a-input v-model:model-value="form.name" :placeholder="t('auth.nameModal.namePlaceholder')" />
        </a-form-item>
        <!-- 底部按钮 -->
        <div class="flex items-center justify-between">
          <div class=""></div>
          <a-space :size="16">
            <a-button class="rounded-lg" @click="hideModal">{{ t('auth.nameModal.cancel') }}</a-button>
            <a-button
              :loading="updateConversationNameLoading"
              type="primary"
              html-type="submit"
              class="rounded-lg"
            >
              {{ t('auth.nameModal.confirm') }}
            </a-button>
          </a-space>
        </div>
      </a-form>
    </div>
  </a-modal>
</template>

<style scoped></style>
