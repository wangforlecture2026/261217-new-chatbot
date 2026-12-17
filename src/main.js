import './style.css'

const form = document.querySelector('form')
const input = document.querySelector('textarea')
const send = document.querySelector('#send')
const status = document.querySelector('#status')
const welcome = document.querySelector('#welcome')
const chat = document.querySelector('#chat')
const messages = []
let active

function show(role, text) {
  const row = document.createElement('div')
  row.className = role
  row.textContent = text
  chat.append(row)
  row.scrollIntoView({ block: 'end' })
  return row
}

function resize() {
  input.style.height = 'auto'
  input.style.height = input.scrollHeight + 'px'
}

function setBusy(busy) {
  send.disabled = input.readOnly = busy
  if (!busy) {
    active = null
    resize()
    input.focus()
  }
}

document.querySelector('#reset').onclick = () => {
  active?.abort()
  messages.length = 0
  chat.replaceChildren()
  welcome.hidden = false
  status.textContent = '연결 미확인'
  input.value = ''
  setBusy(false)
}

document.querySelector('#examples').onclick = event => {
  const button = event.target.closest('button')
  if (button) {
    input.value = button.textContent
    form.requestSubmit()
  }
}

input.oninput = resize
input.onkeydown = event => {
  if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
    event.preventDefault()
    form.requestSubmit()
  }
}

form.onsubmit = async event => {
  event.preventDefault()
  const content = input.value.trim()
  if (!content || active) return

  const question = { role: 'user', content }
  const controller = new AbortController()
  active = controller
  setBusy(true)
  welcome.hidden = true
  input.value = ''
  resize()
  chat.querySelector('.error')?.remove()
  const bubble = show('user', content)
  status.textContent = '답변 작성 중…'
  const timer = setTimeout(() => controller.abort(), 26000)

  function fail(label, message) {
    bubble.remove()
    input.value = content
    status.textContent = label
    show('error', message)
  }

  try {
    const response = await fetch('/.netlify/functions/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: [...messages, question] }),
      signal: controller.signal,
    })
    const data = await response.json()
    if (active !== controller) return
    if (!response.ok || !data.answer?.trim()) {
      fail(data.label || '요청 실패', data.message || '답변을 받지 못했어요. 다시 보내 주세요.')
      return
    }
    show('assistant', data.answer)
    messages.push(question, { role: 'assistant', content: data.answer })
    status.textContent = '요청 성공'
  } catch {
    if (active !== controller) return
    if (controller.signal.aborted) fail('요청 시간 초과', '응답이 늦어지고 있어요. 다시 보내 주세요.')
    else fail('연결 실패', '네트워크와 Netlify 서버 실행 상태를 확인해 주세요.')
  } finally {
    clearTimeout(timer)
    if (active === controller) setBusy(false)
  }
}
