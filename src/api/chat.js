import request from '@/utils/request'

/**
 * 创建聊天会话
 */
export const createChatSessionService = (data) => {
  return request.post('/teacher/chat/createChatSession', data)
}

/**
 * 获取会话列表
 */
export const listChatSessionService = (params) => {
  return request.get('/teacher/chat/listChatSession', {params})
}

/**
 * 获取聊天消息列表
 */
export const listChatMessageService = (sessionId) => {
  return request.get(`/teacher/chat/listChatMessage/${sessionId}`)
}

/**
 * 发送消息
 */
export const sendMessageService = (data) => {
  return request.post('/teacher/chat/sendMessage', data)
}
