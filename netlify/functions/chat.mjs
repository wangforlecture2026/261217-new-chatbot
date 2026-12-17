const MODEL = 'gpt-5.4-nano'

function failure(status, label, message) {
  return Response.json({ label, message }, { status })
}

export default async function chat(request) {
  if (request.method !== 'POST') return new Response(null, { status: 405, headers: { Allow: 'POST' } })

  const key = process.env.OPENAI_API_KEY?.trim()
  if (!key) return failure(503, '키 미설정', '서버에 OpenAI API 키를 설정한 뒤 다시 시도해 주세요.')

  const body = await request.json().catch(() => null)
  const messages = body?.messages
  if (!Array.isArray(messages) || messages.length % 2 !== 1 ||
      !messages.every((m, i) => m?.role === (i % 2 ? 'assistant' : 'user') &&
        typeof m.content === 'string' && m.content.trim())) {
    return failure(400, '입력 오류', '대화 형식을 확인해 주세요.')
  }

  // 이전 질문과 답변, 새 질문을 순서대로 담아 요청 본문을 만듭니다.
  const payload = {
    model: MODEL,
    instructions: '한국어로 핵심을 3~5문장 안에서 설명해 주세요',
    input: messages.map(({ role, content }) => ({ role, content })),
    max_output_tokens: 512,
    store: false,
  }

  const timeout = () => failure(504, '요청 시간 초과', '응답이 늦어지고 있어요. 질문을 짧게 줄여 다시 보내 주세요.')
  const signal = AbortSignal.timeout(20000)
  try {
    const response = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal,
    })
    const data = await response.json().catch(() => null)
    if (signal.aborted || [408, 504].includes(response.status)) return timeout()
    if (response.status === 401) return failure(401, '키 인증 실패', '서버에 등록한 API 키가 유효한지 확인해 주세요.')
    if (response.status === 429) {
      if (data?.error?.code === 'insufficient_quota') {
        return failure(429, '사용 한도 초과', 'OpenAI API의 잔액과 결제 한도를 확인해 주세요.')
      }
      return failure(429, '요청 제한', '잠시 후 다시 시도해 주세요. 계속되면 API 사용 한도를 확인해 주세요.')
    }
    if (response.status === 403) return failure(403, '접근 제한', 'API 키와 모델의 사용 권한을 확인해 주세요.')
    if (data?.error?.code === 'context_length_exceeded') return failure(400, '대화 길이 초과', '대화를 초기화하고 질문을 줄여 주세요.')
    if (!response.ok || data?.status !== 'completed') {
      return failure(502, '요청 실패', '답변을 완성하지 못했어요. 잠시 후 다시 보내 주세요.')
    }

    // REST 응답의 여러 출력 항목에서 챗봇 메시지의 답변 텍스트만 모읍니다.
    const answer = data.output
      .filter(item => item.type === 'message' && item.role === 'assistant')
      .flatMap(item => item.content)
      .filter(part => part.type === 'output_text')
      .map(part => part.text)
      .join('\n').trim()

    if (!answer) return failure(502, '답변 없음', '질문을 바꿔 다시 보내 주세요.')
    return Response.json({ answer })
  } catch {
    if (signal.aborted) return timeout()
    return failure(502, '연결 실패', 'OpenAI에 연결하지 못했어요. 잠시 후 다시 보내 주세요.')
  }
}
