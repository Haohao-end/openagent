import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

import LoginForm from '@/views/auth/components/LoginForm.vue'
import { createRequestError } from '@/utils/error'

const mocks = vi.hoisted(() => ({
  routerReplace: vi.fn(),
  credentialUpdate: vi.fn(),
  passwordLogin: vi.fn(),
  prepareRegister: vi.fn(),
  verifyRegister: vi.fn(),
  logout: vi.fn(),
  sendResetCode: vi.fn(),
  resetPassword: vi.fn(),
  verifyLoginChallenge: vi.fn(),
  resendLoginChallenge: vi.fn(),
  messageSuccess: vi.fn(),
  messageError: vi.fn(),
  messageWarning: vi.fn(),
  handleProvider: vi.fn(),
}))

vi.mock('vue-router', () => ({
  useRouter: () => ({
    replace: mocks.routerReplace,
  }),
}))

vi.mock('@/stores/credential', () => ({
  useCredentialStore: () => ({
    credential: {},
    update: mocks.credentialUpdate,
    clear: vi.fn(),
  }),
}))

vi.mock('@arco-design/web-vue', () => ({
  Message: {
    success: mocks.messageSuccess,
    error: mocks.messageError,
    warning: mocks.messageWarning,
  },
}))

vi.mock('@/services/auth', () => ({
  passwordLogin: mocks.passwordLogin,
  prepareRegister: mocks.prepareRegister,
  verifyRegister: mocks.verifyRegister,
  logout: mocks.logout,
  sendResetCode: mocks.sendResetCode,
  resetPassword: mocks.resetPassword,
  verifyLoginChallenge: mocks.verifyLoginChallenge,
  resendLoginChallenge: mocks.resendLoginChallenge,
}))

vi.mock('@/hooks/use-oauth', async () => {
  const { ref } = await import('vue')
  return {
    useProvider: () => ({
      loading: ref(false),
      redirect_url: ref(''),
      handleProvider: mocks.handleProvider,
    }),
  }
})

const formStub = {
  emits: ['submit'],
  template: '<form @submit.prevent="$emit(\'submit\', { errors: undefined })"><slot /></form>',
}

const formItemStub = {
  template: '<div><slot /></div>',
}

const inputStub = {
  props: ['modelValue', 'placeholder', 'readonly', 'maxlength', 'autocomplete', 'inputAttrs'],
  emits: ['update:modelValue', 'keyup.enter'],
  template: `
    <label>
      <slot name="prefix" />
      <input
        v-bind="inputAttrs"
        :value="modelValue"
        :placeholder="placeholder"
        :readonly="readonly"
        :maxlength="maxlength"
        :autocomplete="autocomplete"
        @input="$emit('update:modelValue', $event.target.value)"
        @keyup.enter="$emit('keyup.enter')"
      />
      <slot name="suffix" />
    </label>
  `,
}

const buttonStub = {
  props: ['disabled', 'loading'],
  emits: ['click'],
  template:
    '<button type="button" :disabled="disabled || loading" @click="$emit(\'click\')"><slot /></button>',
}

const linkStub = {
  emits: ['click'],
  template: '<button type="button" @click="$emit(\'click\')"><slot /></button>',
}

const checkboxStub = {
  props: ['modelValue'],
  emits: ['update:modelValue', 'change'],
  template: `
    <input
      type="checkbox"
      :checked="modelValue"
      @change="$emit('update:modelValue', $event.target.checked); $emit('change', $event.target.checked)"
    />
  `,
}

const renderForm = () => {
  return mount(LoginForm, {
    props: {
      embedded: true,
      redirectAfterLogin: false,
    },
    global: {
      mocks: {
        $t: (key: string) => ({
          'authForm.completeLoginVerification': '完成登录验证',
          'authForm.registerEmail': '注册邮箱',
          'authForm.registerPassword': '注册密码',
                    'authForm.haveAccount': '已有账号？',
          'authForm.noAccount': '没有账号？',
          'authForm.rememberPassword': '记住密码',
          'authForm.forgotPassword': '忘记密码?',
          'authForm.registerWithCode': '邮箱验证码注册',
          'authForm.backToLogin': '返回登录',
          'authForm.enterCodeAndNewPassword': '输入验证码并设置新密码',
          'authForm.registerEntryDescription': '使用邮箱完成注册，我们会向{email}发送验证码。',
          'authForm.registerDescription': '该邮箱尚未注册。请输入发送到{email}的验证码，完成注册并登录。',
          'authForm.challengeDescription.default': '请输入发送到{email}的验证码，完成本次登录验证。',
          'authForm.challengeDescription.defaultEmail': '绑定邮箱',
          'authForm.challengeDescription.newIp': '检测到本次登录来自新的 IP 环境。请输入发送到{email}的验证码，确认是你本人操作。',
          'authForm.welcomeLogin': '使用邮箱账号登录，继续你的 AI 工作台',
          'authForm.welcomeRegister': '使用邮箱完成注册，验证后即可登录',
          'authForm.welcomeRegisterVerify': '首次注册需要完成邮箱验证码验证',
          'authForm.validEmailRules': '请输入有效的邮箱地址',

          'authForm.accountEmail': '登录邮箱地址',
          'authForm.accountPassword': '账号密码',
          'authForm.registerVerificationCode': '注册邮箱验证码',
          'authForm.registerEmailPlaceholder': '请输入注册邮箱',
          'authForm.registerPasswordPlaceholder': '请设置密码（至少一个字母，一个数字，长度 8-16 位）',
          'authForm.loginChallengeCode': '登录安全验证码',
          'authForm.emailPlaceholder': '请输入邮箱',
          'authForm.verificationCodePlaceholder': '请输入6位验证码',
          'authForm.newPasswordPlaceholder': '请设置密码(至少一个字母,一个数字,长度8-16位)',
          'authForm.confirmPasswordPlaceholder': '请再次输入新密码',
          'authForm.enterEmail': '请输入邮箱',
          'authForm.enterValidEmail': '请输入有效的邮箱地址',
          'authForm.enterVerificationCode': '请输入验证码',
          'authForm.resendCode': '重新发送',
          'authForm.sendRegisterCode': '发送注册验证码',
          'authForm.sendCode': '发送验证码',
          'authForm.resetCodeSent': '如果该邮箱已注册，验证码已发送，请查收',
          'authForm.login': '登录',
          'authForm.thirdPartyLoginBound': '该邮箱已绑定第三方登录，可直接使用以下方式继续：',
          'authForm.welcomeChallenge': '检测到本次登录来自新的 IP 环境。请输入发送到{email}的验证码，确认是你本人操作。',

          'passwordResetForm.email': '找回密码邮箱',
          'passwordResetForm.code': '找回密码验证码',
          'passwordResetForm.newPassword': '新密码',
          'passwordResetForm.confirmPassword': '确认新密码',

          'auth.errors.newLoginEnvironment': '检测到新的登录环境，请完成邮箱验证码验证',
          'auth.errors.loginFailedCheckCredentials': '登录失败，请检查邮箱和密码后重试',
          'auth.errors.accountNotFoundOrWrongPassword': '账号不存在或者密码错误',
          'auth.errors.accountAlreadyExists': '账号已存在，请直接登录',
          'auth.errors.enterEmail': '请输入邮箱',
          'auth.errors.enterValidEmail': '请输入有效的邮箱地址',
          'auth.errors.enterPassword': '请输入密码',
          'auth.errors.strongPasswordRule': '密码最少包含一个字母、一个数字，并且长度在8~16',
          'auth.errors.registerFailed': '注册失败，请稍后重试',
          'auth.errors.sendCodeFailed': '发送验证码失败，请稍后重试',
          'auth.errors.loginSuccess': '登录成功',
          'auth.errors.loginSuccessRedirecting': '登录成功，正在跳转',
          'auth.errors.forbidden.title': '您没有权限访问此页面',
          'auth.errors.forbidden.description': '您没有权限访问此页面',

          'auth.oauth.authorizeFailed': '第三方授权失败: {error}',
          'auth.oauth.authorizeLoginFailed': '第三方授权登录失败，请重试',
          'auth.oauth.backToLogin': '返回首页登录',
          'auth.oauth.loggingIn': '第三方授权登录中...',
          'auth.oauth.noCode': '未获取到授权码(code)，请返回登录页重试',
          'auth.nameModal.rename': '重命名',
          'auth.nameModal.renameConversation': '重命名会话',
          'auth.nameModal.nameRequired': '名称不能为空',
          'auth.nameModal.namePlaceholder': '请输入会话名称',
          'auth.nameModal.cancel': '取消',
          'auth.nameModal.confirm': '确认',
          'appStudio.debug.stopResponse': '停止响应',
          'appStudio.published.leakAlert': 'AI 生成内容，可能存在信息泄露风险，请注意甄别',
          'chat.messageTrace.loadFailed': '追踪加载失败',
          'common.actions.submit': '提交',
          'pythonValidator.expectedIndentedBlock': '冒号后的代码块应缩进',
        })[key] ?? key,
      },
      stubs: {
        'a-form': formStub,
        'a-form-item': formItemStub,
        'a-input': inputStub,
        'a-input-password': inputStub,
        'a-button': buttonStub,
        'a-link': linkStub,
        'a-checkbox': checkboxStub,
        'icon-open-agent': true,
        'icon-user': true,
        'icon-lock': true,
        'icon-email': true,
        'icon-safe': true,
        'icon-left': true,
        'icon-github': true,
      },
    },
  })
}

const fillLoginForm = async (wrapper: ReturnType<typeof mount>, email: string, password: string) => {
  await wrapper.get('input[placeholder="登录邮箱地址"]').setValue(email)
  await wrapper.get('input[placeholder="账号密码"]').setValue(password)
}

const findButtonContainingText = (wrapper: ReturnType<typeof mount>, text: string) => {
  return wrapper.findAll('button').find((button) => button.text().includes(text))
}

const createAuthRequestError = (
  message: string,
  data: Record<string, unknown> = {},
  code = 'fail',
) => {
  return createRequestError({
    message,
    code,
    response: {
      code,
      message,
      data,
    },
  })
}

describe('LoginForm auto register flow', () => {
  it('gives login credential inputs accessible names', () => {
    const wrapper = renderForm()

    expect(wrapper.get('input[placeholder="登录邮箱地址"]').attributes('aria-label')).toBe('登录邮箱地址')
    expect(wrapper.get('input[placeholder="账号密码"]').attributes('aria-label')).toBe('账号密码')
  })

  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
    sessionStorage.clear()

    mocks.passwordLogin.mockReset()
    mocks.prepareRegister.mockReset()
  })

  it('switches to register verification after generic login failure when prepare-register succeeds', async () => {
    mocks.passwordLogin.mockRejectedValue(
      createAuthRequestError('账号不存在或者密码错误', {
        reason_code: 'INVALID_CREDENTIALS',
      }),
    )
    mocks.prepareRegister.mockResolvedValue({
      message: '验证码已发送到您的邮箱,请查收',
      data: {},
    })

    const wrapper = renderForm()
    await fillLoginForm(wrapper, 'new-user@example.com', 'Abcd1234')

    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(mocks.passwordLogin).toHaveBeenCalledWith('new-user@example.com', 'Abcd1234')
    expect(mocks.prepareRegister).toHaveBeenCalledWith('new-user@example.com', 'Abcd1234')
    expect(mocks.messageSuccess).toHaveBeenCalledWith('验证码已发送到您的邮箱,请查收')
    // switched to register verification view
    expect(wrapper.text()).toContain('首次注册需要完成邮箱验证码验证')
    expect(wrapper.get('input[readonly]').attributes('aria-label')).toBe('注册邮箱')
    expect(wrapper.get('input[placeholder="请输入6位验证码"]').attributes('autocomplete')).toBe('one-time-code')
    expect(wrapper.get('input[placeholder="请输入6位验证码"]').attributes('aria-label')).toBe('注册邮箱验证码')
    expect(findButtonContainingText(wrapper, '验证并完成注册')).toBeTruthy()
  })

  it('keeps the user on the login view when prepare-register reports the account already exists', async () => {
    mocks.passwordLogin.mockRejectedValue(
      createAuthRequestError('账号不存在或者密码错误', {
        reason_code: 'INVALID_CREDENTIALS',
      }),
    )
    mocks.prepareRegister.mockRejectedValue(
      createAuthRequestError('账号已存在，请直接登录', {
        reason_code: 'ACCOUNT_EXISTS',
      }),
    )

    const wrapper = renderForm()
    await fillLoginForm(wrapper, 'demo@example.com', 'Abcd1234')

    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(mocks.prepareRegister).toHaveBeenCalledWith('demo@example.com', 'Abcd1234')
    expect(wrapper.text()).toContain('账号不存在或者密码错误')
    expect(wrapper.text()).not.toContain('该邮箱尚未注册。')
    expect((wrapper.get('input[placeholder="账号密码"]').element as HTMLInputElement).value).toBe('')
  })

  it('shows oauth-only guidance and provider suggestions when auto register falls back to an oauth-only account', async () => {
    mocks.passwordLogin.mockRejectedValue(
      createAuthRequestError('账号不存在或者密码错误', {
        reason_code: 'INVALID_CREDENTIALS',
      }),
    )
    mocks.prepareRegister.mockRejectedValue(
      createAuthRequestError('该账号尚未设置密码，请使用Google登录', {
        reason_code: 'OAUTH_ONLY_ACCOUNT',
        providers: ['google'],
      }),
    )

    const wrapper = renderForm()
    await fillLoginForm(wrapper, 'oauth-user@example.com', 'Abcd1234')

    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(wrapper.text()).toContain('该账号尚未设置密码，请使用Google登录')
    expect(wrapper.get('[data-testid="oauth-only-suggestions"]').text()).toContain(
      '该邮箱已绑定第三方登录，可直接使用以下方式继续：',
    )
    expect(wrapper.get('[data-testid="oauth-only-suggestions"]').text()).toContain('Google 登录')
  })

  it('provides an explicit register entry that sends a verification code and opens the register verify view', async () => {
    mocks.prepareRegister.mockResolvedValue({
      message: '验证码已发送到您的邮箱,请查收',
      data: {},
    })

    const wrapper = renderForm()
    await fillLoginForm(wrapper, 'register@example.com', 'Abcd1234')

    const registerEntryButton = findButtonContainingText(wrapper, '邮箱验证码注册')
    expect(registerEntryButton).toBeTruthy()

    await registerEntryButton!.trigger('click')
    await flushPromises()

    // first click opens the register form and submits the prepare request
    expect(wrapper.text()).toContain('使用邮箱完成注册，我们会向register@example.com发送验证码。')
    expect(findButtonContainingText(wrapper, '发送注册验证码')).toBeTruthy()

    const sendButton = findButtonContainingText(wrapper, '发送注册验证码')
    await sendButton!.trigger('click')
    await flushPromises()

    expect(mocks.prepareRegister).toHaveBeenCalledWith('register@example.com', 'Abcd1234')
    expect(wrapper.text()).toContain('首次注册需要完成邮箱验证码验证')
    expect(wrapper.get('input[readonly]').attributes('aria-label')).toBe('注册邮箱')
    expect(wrapper.get('input[placeholder="请输入6位验证码"]').attributes('autocomplete')).toBe('one-time-code')
    expect(wrapper.get('input[placeholder="请输入6位验证码"]').attributes('aria-label')).toBe('注册邮箱验证码')
  })

  it('falls back to a localized register verification message when the server omits it', async () => {
    mocks.prepareRegister.mockResolvedValue({ data: {} })

    const wrapper = renderForm()
    await fillLoginForm(wrapper, 'register@example.com', 'Abcd1234')
    await findButtonContainingText(wrapper, '邮箱验证码注册')!.trigger('click')
    await flushPromises()
    await findButtonContainingText(wrapper, '发送注册验证码')!.trigger('click')
    await flushPromises()

    expect(mocks.messageSuccess).toHaveBeenCalledWith('验证码已发送到您的邮箱,请查收')
  })

  it('uses the generic forgot-password message and proceeds to the reset step', async () => {
    mocks.sendResetCode.mockResolvedValue({
      message: '如果该邮箱已注册，验证码已发送，请查收',
      data: {},
    })

    const wrapper = renderForm()
    const forgotButton = findButtonContainingText(wrapper, '忘记密码?')

    expect(forgotButton).toBeTruthy()

    await forgotButton!.trigger('click')
    expect(wrapper.get('input[placeholder="请输入邮箱"]').attributes('autocomplete')).toBe('email')
    expect(wrapper.get('input[placeholder="请输入邮箱"]').attributes('aria-label')).toBe('找回密码邮箱')
    await wrapper.get('input[placeholder="请输入邮箱"]').setValue('missing@example.com')

    const sendCodeButton = findButtonContainingText(wrapper, '发送验证码')
    expect(sendCodeButton).toBeTruthy()

    await sendCodeButton!.trigger('click')
    await flushPromises()

    expect(mocks.sendResetCode).toHaveBeenCalledWith('missing@example.com')
    expect(mocks.messageSuccess).toHaveBeenCalledWith('如果该邮箱已注册，验证码已发送，请查收')
    expect(wrapper.text()).toContain('输入验证码并设置新密码')
    expect(wrapper.get('input[placeholder="请输入6位验证码"]').attributes('autocomplete')).toBe('one-time-code')
    expect(wrapper.get('input[placeholder="请输入6位验证码"]').attributes('aria-label')).toBe('找回密码验证码')
    expect(wrapper.get('input[placeholder^="请设置密码("]').attributes('autocomplete')).toBe('new-password')
    expect(wrapper.get('input[placeholder^="请设置密码("]').attributes('aria-label')).toBe('新密码')
    expect(wrapper.get('input[placeholder="请再次输入新密码"]').attributes('autocomplete')).toBe('new-password')
    expect(wrapper.get('input[placeholder="请再次输入新密码"]').attributes('aria-label')).toBe('确认新密码')
  })


  it('allows one-time-code autofill for a login security challenge', async () => {
    mocks.passwordLogin.mockResolvedValueOnce({
      data: {
        challenge_required: true,
        challenge_id: 'challenge-1',
        masked_email: 'd***@example.com',
      },
    })
    const wrapper = renderForm()
    try {
      await fillLoginForm(wrapper, 'demo@example.com', 'Abcd1234')
      await wrapper.find('form').trigger('submit')
      await flushPromises()
      expect(wrapper.get('input[aria-label="登录安全验证码"]').attributes('autocomplete')).toBe('one-time-code')
      expect(wrapper.get('input[aria-label="登录安全验证码"]').attributes('aria-label')).toBe('登录安全验证码')
    } finally {
      wrapper.unmount()
    }
  })

  it('provides browser autocomplete hints for email and password login', () => {
    const wrapper = renderForm()

    expect(wrapper.get('input[placeholder="登录邮箱地址"]').attributes('autocomplete')).toBe('username')
    expect(wrapper.get('input[placeholder="账号密码"]').attributes('autocomplete')).toBe('current-password')
  })
})
