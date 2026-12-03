import { DEFAULT_LOCALE, type AppLocale } from '@/i18n/locale'

type ExampleText = {
  greeting: string
  followUp: string
  greetingChunks: readonly [string, string, string]
  followUpChunks: readonly [string, string, string]
}

const EXAMPLES: Record<AppLocale, ExampleText> = {
  'zh-CN': {
    greeting: '你好',
    followUp: '我上次说了什么',
    greetingChunks: [
      '你好！我是你的智能助手，随时准备为你提供帮助。',
      '无论是内容生成、问题解答，还是其他任务，我都会尽力为你提供准确、高效的服务。',
      '请告诉我你需要什么帮助吧！',
    ],
    followUpChunks: [
      '根据当前的对话记录，',
      '你上次说的是"你好"。',
      '如果你有其他问题或需要进一步的帮助，请随时告诉我！',
    ],
  },
  'en-US': {
    greeting: 'Hello',
    followUp: 'What did I say last time?',
    greetingChunks: [
      'Hello! I am your AI assistant and I am ready to help. ',
      'Whether you need content generation, question answering, or other tasks, I will do my best to provide accurate and efficient help. ',
      'Tell me what you need.',
    ],
    followUpChunks: [
      'Based on the current conversation, ',
      'you last said "Hello". ',
      'If you have any other questions or need further help, just let me know!',
    ],
  },
  'zh-TW': {
    greeting: '你好',
    followUp: '我上次說了什麼？',
    greetingChunks: [
      '你好！我是你的 AI 助手，隨時準備為你提供協助。',
      '無論是產生內容、回答問題或其他任務，我都會盡力提供準確、有效率的服務。',
      '請告訴我你需要什麼協助！',
    ],
    followUpChunks: [
      '根據目前的對話紀錄，',
      '你上次說的是「你好」。',
      '如果還有其他問題或需要進一步協助，請隨時告訴我！',
    ],
  },
  'pt-BR': {
    greeting: 'Olá',
    followUp: 'O que eu disse da última vez?',
    greetingChunks: [
      'Olá! Sou seu assistente de IA e estou pronto para ajudar. ',
      'Posso criar conteúdo, responder a perguntas e auxiliar em outras tarefas. ',
      'Diga-me do que você precisa.',
    ],
    followUpChunks: [
      'De acordo com nossa conversa, ',
      'você disse "Olá" da última vez. ',
      'Se tiver outras perguntas ou precisar de ajuda, é só me avisar!',
    ],
  },
  'ja-JP': {
    greeting: 'こんにちは',
    followUp: '前回は何と言いましたか？',
    greetingChunks: [
      'こんにちは！AIアシスタントです。',
      '文章の作成や質問への回答など、さまざまなタスクをお手伝いします。',
      '必要なことをお聞かせください。',
    ],
    followUpChunks: [
      '現在の会話履歴によると、',
      '前回は「こんにちは」とおっしゃいました。',
      'ほかに質問やご相談があれば、お気軽にお知らせください。',
    ],
  },
  'de-DE': {
    greeting: 'Hallo',
    followUp: 'Was habe ich zuletzt gesagt?',
    greetingChunks: [
      'Hallo! Ich bin Ihr KI-Assistent und helfe Ihnen gerne. ',
      'Ich kann Inhalte erstellen, Fragen beantworten und Sie bei weiteren Aufgaben unterstützen. ',
      'Sagen Sie mir, was Sie brauchen.',
    ],
    followUpChunks: [
      'Laut unserem bisherigen Gespräch ',
      'haben Sie zuletzt "Hallo" gesagt. ',
      'Wenn Sie weitere Fragen haben oder Hilfe brauchen, sagen Sie mir einfach Bescheid!',
    ],
  },
  'ko-KR': {
    greeting: '안녕하세요',
    followUp: '제가 지난번에 뭐라고 했나요?',
    greetingChunks: [
      '안녕하세요! AI 어시스턴트입니다. ',
      '콘텐츠 작성, 질문 답변 등 다양한 작업을 도와드릴 수 있습니다. ',
      '어떤 도움이 필요하신지 말씀해 주세요.',
    ],
    followUpChunks: [
      '현재 대화 기록에 따르면 ',
      '지난번에 "안녕하세요"라고 말씀하셨습니다. ',
      '다른 질문이나 도움이 필요하시면 언제든 말씀해 주세요!',
    ],
  },
}

const getExample = (locale: AppLocale) => EXAMPLES[locale] ?? EXAMPLES[DEFAULT_LOCALE]

export const getBlockApiShell = (apiEndpoint: string, locale: AppLocale = DEFAULT_LOCALE) => {
  const query = getExample(locale).greeting
  return `curl --location --request POST '${apiEndpoint}' \\
--header 'Authorization: Bearer YOUR_API_KEY' \\
--header 'Content-Type: application/json' \\
--data-raw '{
    "app_id": "f7826c92-c7b3-4dde-9fc2-a89788fb4936",
    "query": ${JSON.stringify(query)},
    "stream": false
}'`
}

export const getBlockApiOutput = (locale: AppLocale = DEFAULT_LOCALE) =>
  `{
  "code": "success",
  "data": {
    "agent_thoughts": [
      {
        "created_at": 0,
        "event": "agent_message",
        "id": "7afcd92b-e6db-43f0-a0ec-ced1a3ff44ff",
        "latency": 4.287119945976883,
        "observation": "",
        "thought": ${JSON.stringify(getExample(locale).greetingChunks.join(''))},
        "tool": "",
        "tool_input": {}
      },
      {
        "created_at": 0,
        "event": "agent_end",
        "id": "528277dd-e42f-490b-a789-503b3d8d4c1d",
        "latency": 0,
        "observation": "",
        "thought": "",
        "tool": "",
        "tool_input": {}
      }
    ],
    "answer": ${JSON.stringify(getExample(locale).greetingChunks.join(''))},
    "conversation_id": "8bc76677-9096-4e77-b46f-4e45cfbb6bd6",
    "end_user_id": "294eec6a-761f-4192-a0e7-71cf3defa7e8",
    "id": "c7f1868a-fe08-48a5-adef-a5e3dfbbca79",
    "image_urls": [],
    "latency": 4.287119945976883,
    "query": ${JSON.stringify(getExample(locale).greeting)},
    "total_token_count": 0
  },
  "message": ""
}`

export const getStreamApiShell = (apiEndpoint: string, locale: AppLocale = DEFAULT_LOCALE) => {
  const query = getExample(locale).greeting
  return `curl --location --request POST '${apiEndpoint}' \\
--header 'Authorization: Bearer YOUR_API_KEY' \\
--header 'Content-Type: application/json' \\
--data-raw '{
    "app_id": "f7826c92-c7b3-4dde-9fc2-a89788fb4936",
    "query": ${JSON.stringify(query)},
    "stream": true
}'`
}

export const getStreamApiOutput = (locale: AppLocale = DEFAULT_LOCALE) =>
  `event: agent_message
data:{"event": "agent_message", "thought": ${JSON.stringify(getExample(locale).greetingChunks[0])}, "observation": "", "tool": "", "tool_input": {}, "answer": ${JSON.stringify(getExample(locale).greetingChunks[0])}, "latency": 1.9211417119950056, "id": "285999ab-bdf4-4521-9fd6-e6f88c7b194f", "end_user_id": "d1d619ac-43a3-4c71-82f9-3f2e00f39a14", "conversation_id": "06becaaf-4118-49ee-b2b2-2d87dd84004f", "message_id": "86786759-1fea-4183-ab3b-16597635a1bc", "task_id": "2f498258-9041-4f4c-b8e3-a3a92df6c977"}

event: agent_message
data:{"event": "agent_message", "thought": ${JSON.stringify(getExample(locale).greetingChunks[1])}, "observation": "", "tool": "", "tool_input": {}, "answer": ${JSON.stringify(getExample(locale).greetingChunks[1])}, "latency": 2.118086097005289, "id": "285999ab-bdf4-4521-9fd6-e6f88c7b194f", "end_user_id": "d1d619ac-43a3-4c71-82f9-3f2e00f39a14", "conversation_id": "06becaaf-4118-49ee-b2b2-2d87dd84004f", "message_id": "86786759-1fea-4183-ab3b-16597635a1bc", "task_id": "2f498258-9041-4f4c-b8e3-a3a92df6c977"}

event: agent_message
data:{"event": "agent_message", "thought": ${JSON.stringify(getExample(locale).greetingChunks[2])}, "observation": "", "tool": "", "tool_input": {}, "answer": ${JSON.stringify(getExample(locale).greetingChunks[2])}, "latency": 2.2029259899863973, "id": "285999ab-bdf4-4521-9fd6-e6f88c7b194f", "end_user_id": "d1d619ac-43a3-4c71-82f9-3f2e00f39a14", "conversation_id": "06becaaf-4118-49ee-b2b2-2d87dd84004f", "message_id": "86786759-1fea-4183-ab3b-16597635a1bc", "task_id": "2f498258-9041-4f4c-b8e3-a3a92df6c977"}

event: agent_end
data:{"event": "agent_end", "thought": "", "observation": "", "tool": "", "tool_input": {}, "answer": "", "latency": 0, "id": "24a15124-2a9f-4fee-b574-a470b6e40ac9", "end_user_id": "d1d619ac-43a3-4c71-82f9-3f2e00f39a14", "conversation_id": "06becaaf-4118-49ee-b2b2-2d87dd84004f", "message_id": "86786759-1fea-4183-ab3b-16597635a1bc", "task_id": "2f498258-9041-4f4c-b8e3-a3a92df6c977"}

`

export const getContinueConversationShell = (
  apiEndpoint: string,
  locale: AppLocale = DEFAULT_LOCALE,
) => {
  const query = getExample(locale).followUp
  return `curl --location --request POST '${apiEndpoint}' \\
--header 'Authorization: Bearer YOUR_API_KEY' \\
--header 'Content-Type: application/json' \\
--data-raw '{
    "app_id": "f7826c92-c7b3-4dde-9fc2-a89788fb4936",
    "query": ${JSON.stringify(query)},
    "end_user_id": "d1d619ac-43a3-4c71-82f9-3f2e00f39a14",
    "conversation_id": "06becaaf-4118-49ee-b2b2-2d87dd84004f",
    "stream": false
}'`
}

export const getContinueConversationOutput = (locale: AppLocale = DEFAULT_LOCALE) =>
  `{
  "code": "success",
  "data": {
    "agent_thoughts": [
      {
        "created_at": 0,
        "event": "agent_message",
        "id": "6aab9a7f-3d80-4c9b-97ea-b8be8e7b3b07",
        "latency": 2.0619137420435436,
        "observation": "",
        "thought": ${JSON.stringify(getExample(locale).followUpChunks.join(''))},
        "tool": "",
        "tool_input": {}
      },
      {
        "created_at": 0,
        "event": "agent_end",
        "id": "34fd0861-73a2-420e-8411-2eb68bb73ab6",
        "latency": 0,
        "observation": "",
        "thought": "",
        "tool": "",
        "tool_input": {}
      }
    ],
    "answer": ${JSON.stringify(getExample(locale).followUpChunks.join(''))},
    "conversation_id": "06becaaf-4118-49ee-b2b2-2d87dd84004f",
    "end_user_id": "d1d619ac-43a3-4c71-82f9-3f2e00f39a14",
    "id": "bb732c00-0c7c-4541-be0a-52139d624425",
    "image_urls": [],
    "latency": 2.0619137420435436,
    "query": ${JSON.stringify(getExample(locale).followUp)},
    "total_token_count": 0
  },
  "message": ""
}`

export const getContinueConversationStreamShell = (
  apiEndpoint: string,
  locale: AppLocale = DEFAULT_LOCALE,
) => {
  const query = getExample(locale).followUp
  return `curl --location --request POST '${apiEndpoint}' \\
--header 'Authorization: Bearer YOUR_API_KEY' \\
--header 'Content-Type: application/json' \\
--data-raw '{
    "app_id": "f7826c92-c7b3-4dde-9fc2-a89788fb4936",
    "query": ${JSON.stringify(query)},
    "end_user_id": "d1d619ac-43a3-4c71-82f9-3f2e00f39a14",
    "conversation_id": "06becaaf-4118-49ee-b2b2-2d87dd84004f",
    "stream": true
}'`
}

export const getContinueConversationStreamOutput = (locale: AppLocale = DEFAULT_LOCALE) =>
  `event: agent_message
data:{"event": "agent_message", "thought": ${JSON.stringify(getExample(locale).followUpChunks[0])}, "observation": "", "tool": "", "tool_input": {}, "answer": ${JSON.stringify(getExample(locale).followUpChunks[0])}, "latency": 1.1744193939957768, "id": "a83b83d7-b612-4578-883e-c50a90b816c8", "end_user_id": "d1d619ac-43a3-4c71-82f9-3f2e00f39a14", "conversation_id": "06becaaf-4118-49ee-b2b2-2d87dd84004f", "message_id": "36c71581-482e-4925-8df7-04017486644e", "task_id": "8bd7125e-8d59-4094-b636-17672ecdd73c"}

event: agent_message
data:{"event": "agent_message", "thought": ${JSON.stringify(getExample(locale).followUpChunks[1])}, "observation": "", "tool": "", "tool_input": {}, "answer": ${JSON.stringify(getExample(locale).followUpChunks[1])}, "latency": 1.2800063659669831, "id": "a83b83d7-b612-4578-883e-c50a90b816c8", "end_user_id": "d1d619ac-43a3-4c71-82f9-3f2e00f39a14", "conversation_id": "06becaaf-4118-49ee-b2b2-2d87dd84004f", "message_id": "36c71581-482e-4925-8df7-04017486644e", "task_id": "8bd7125e-8d59-4094-b636-17672ecdd73c"}

event: agent_message
data:{"event": "agent_message", "thought": ${JSON.stringify(getExample(locale).followUpChunks[2])}, "observation": "", "tool": "", "tool_input": {}, "answer": ${JSON.stringify(getExample(locale).followUpChunks[2])}, "latency": 1.338575433997903, "id": "a83b83d7-b612-4578-883e-c50a90b816c8", "end_user_id": "d1d619ac-43a3-4c71-82f9-3f2e00f39a14", "conversation_id": "06becaaf-4118-49ee-b2b2-2d87dd84004f", "message_id": "36c71581-482e-4925-8df7-04017486644e", "task_id": "8bd7125e-8d59-4094-b636-17672ecdd73c"}

event: agent_end
data:{"event": "agent_end", "thought": "", "observation": "", "tool": "", "tool_input": {}, "answer": "", "latency": 0, "id": "57f6cb90-0d78-4675-a6d3-ef7b51f74c18", "end_user_id": "d1d619ac-43a3-4c71-82f9-3f2e00f39a14", "conversation_id": "06becaaf-4118-49ee-b2b2-2d87dd84004f", "message_id": "36c71581-482e-4925-8df7-04017486644e", "task_id": "8bd7125e-8d59-4094-b636-17672ecdd73c"}

`
