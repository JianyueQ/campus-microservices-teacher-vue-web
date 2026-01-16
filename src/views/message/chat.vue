<template>
  <div class="chat-container">
    <!-- 侧边栏 - 会话列表 -->
    <div class="sidebar">
      <div class="sidebar-header">
        <h3>聊天</h3>
      </div>

      <!-- 搜索框 -->
      <div class="search-box">
        <el-input
            v-model="searchParams.sessionName"
            placeholder="搜索会话"
            @input="searchSessions"
            clearable
        >
          <template #prefix>
            <el-icon>
              <Search/>
            </el-icon>
          </template>
        </el-input>
      </div>

      <!-- 会话列表 -->
      <div class="session-list">
        <div
            v-for="session in sessionList"
            :key="session.id"
            class="session-item"
            :class="{ active: currentSessionId === session.id }"
            @click="selectSession(session.id)"
        >
          <div class="session-avatar">
            <img :src="session.avatar || defaultAvatar" alt="头像"/>
          </div>
          <div class="session-info">
            <div class="session-name">{{ session.sessionName }}</div>
            <div class="session-preview">
              <span class="last-message">{{ session.lastMessageContent }}</span>
              <span class="last-time">{{ formatDate(session.lastMessageTime) }}</span>
            </div>
          </div>
          <div class="session-unread" v-if="session.unreadCount > 0">
            {{ session.unreadCount }}
          </div>
        </div>
      </div>
    </div>

    <!-- 聊天区域 -->
    <div class="chat-area" v-if="currentSessionId">
      <div class="chat-header">
        <div class="header-info">
          <div class="session-avatar">
            <img :src="currentSession?.avatar || defaultAvatar" alt="头像"/>
          </div>
          <div class="session-name">{{ currentSession?.sessionName }}</div>
        </div>
      </div>

      <!-- 消息列表 -->
      <div class="message-container" ref="messageContainer">
        <div
            v-for="(message, index) in messageList"
            :key="index"
            class="message-item"
            :class="{ 'message-right': message.senderId === currentUserId }"
        >
          <div class="message-avatar">
            <img :src="message.avatar || message.senderAvatar || defaultAvatar" alt="头像"/>
          </div>
          <div class="message-content">
            <div class="message-sender">{{ message.nickname || message.senderName }}</div>
            <div class="message-text">{{ message.content }}</div>
            <div class="message-time">{{ formatDate(message.sendTime) }}</div>
          </div>
        </div>
      </div>

      <!-- 消息输入区域 -->
      <div class="message-input-area">
        <el-input
            v-model="messageInput"
            type="textarea"
            :rows="4"
            placeholder="输入消息... (按Enter发送，按Shift+Enter换行)"
            @keyup.enter="handleEnter"
        />
        <div class="message-actions">
          <el-button @click="clearMessageInput" v-if="messageInput.trim()" style="margin-right: 10px;">
            清空
          </el-button>
          <el-button type="primary" @click="sendChatMessage" :disabled="!messageInput.trim()">
            发送
          </el-button>
        </div>
      </div>
    </div>

    <!-- 空状态 -->
    <div class="empty-state" v-else>
      <el-empty description="请选择一个会话开始聊天"/>
    </div>

  </div>
</template>

<script setup>
import {nextTick, onMounted, onUnmounted, ref} from 'vue'
import {Search} from '@element-plus/icons-vue'
import {createChatSessionService, listChatMessageService, listChatSessionService, sendMessageService} from '@/api/chat'
import {useUserInfoStore} from '@/stores/user'
import defaultAvatarUrl from '@/assets/images/default.png'


// WebSocket相关
let websocket = null

// 状态变量
const sessionList = ref([])
const sessionListCache = ref([]) // 会话列表缓存
const currentSessionId = ref(null)
const currentSession = ref(null)
const messageList = ref([])
const messageInput = ref('')
const showCreateSessionDialog = ref(false)

// 获取当前用户信息
const userStore = useUserInfoStore()
const currentUserId = ref(userStore.getInfo().id)
const sessionForm = ref({
  sessionType: 2,
  sessionName: '',
  avatar: '',
  speakStatus: 1,
  userId: '',
  userType: 1,
  nickname: ''
})
const searchParams = ref({
  sessionName: '',
  nickname: ''
})

// 默认头像
const defaultAvatar = ref(defaultAvatarUrl)

// 获取会话列表
const getSessionList = async () => {
  try {
    const params = {
      pageNum: 1,
      pageSize: 50,
      sessionName: '', // 不在获取时进行搜索
      nickname: ''
    }
    const response = await listChatSessionService(params)
    if (response.code === 1) {
      sessionListCache.value = response.data.records // 保存到缓存
      // 应用当前搜索条件
      applySessionSearch();
    }
  } catch (error) {
    console.error('获取会话列表失败:', error)
  }
}

// 获取消息列表
const getMessageList = async (sessionId) => {
  try {
    const response = await listChatMessageService(sessionId)
    if (response.code === 1) {
      messageList.value = response.data.map(msg => ({
        ...msg,
        senderAvatar: msg.avatar || (msg.senderId === currentUserId.value ? userStore.getInfo().avatar : defaultAvatar.value),
        senderName: msg.nickname || (msg.senderId === currentUserId.value ? userStore.getInfo().nickname : '对方')
      }))
      // 滚动到底部
      await nextTick()
      const container = document.querySelector('.message-container')
      if (container) {
        container.scrollTop = container.scrollHeight
      }
    }
  } catch (error) {
    console.error('获取消息列表失败:', error)
  }
}

// 选择会话
const selectSession = async (sessionId) => {
  currentSessionId.value = sessionId
  // 找到当前会话信息
  currentSession.value = sessionList.value.find(session => session.id === sessionId)
  await getMessageList(sessionId)
}

// 发送消息
const sendChatMessage = async () => {
  if (!messageInput.value.trim() || !currentSessionId.value) return

  try {
    const params = {
      sessionId: currentSessionId.value,
      messageType: 1, // 文本消息
      content: messageInput.value.trimEnd(), // 移除末尾的换行符
      quoteMessageId: null,
      status: 1
    }

    const response = await sendMessageService(params)
    if (response.code === 1) {
      // 创建本地消息对象
      const newMessage = {
        senderId: currentUserId.value,
        messageType: 1,
        content: messageInput.value.trimEnd(),
        sendTime: new Date().toISOString(),
        avatar: userStore.getInfo().avatar || defaultAvatar.value,
        nickname: userStore.getInfo().nickname || '我'
      };

      // 添加到消息列表
      messageList.value.push(newMessage);

      // 清空输入框
      messageInput.value = '';

      // 滚动到底部
      await nextTick();
      const container = document.querySelector('.message-container');
      if (container) {
        // 使用平滑滚动并避免阻塞
        container.scrollTop = container.scrollHeight;
      }

      // 更新会话列表中的最后消息信息
      // await getSessionList() // 暂时注释掉，避免发送消息时重复调用API

      // 手动更新当前会话的最后消息信息
      const currentSessionInCache = sessionListCache.value.find(s => s.id === currentSessionId.value);
      if (currentSessionInCache) {
        currentSessionInCache.lastMessageContent = messageInput.value.trimEnd();
        currentSessionInCache.lastMessageTime = new Date().toISOString();

        // 同时更新当前显示的会话列表
        const currentSessionInList = sessionList.value.find(s => s.id === currentSessionId.value);
        if (currentSessionInList) {
          currentSessionInList.lastMessageContent = messageInput.value.trimEnd();
          currentSessionInList.lastMessageTime = new Date().toISOString();
        }
      }
    }
  } catch (error) {
    console.error('发送消息失败:', error)
  }
}

// 处理回车键
const handleEnter = (event) => {
  if (event.shiftKey) {
    // 按住Shift+Enter时换行
    return
  }
  event.preventDefault() // 阻止默认换行行为
  sendChatMessage() // 发送消息
}

// 清空消息输入框
const clearMessageInput = () => {
  messageInput.value = ''
}

// 创建会话
const createSession = async () => {
  try {
    const params = {...sessionForm.value}
    // 根据会话类型调整参数
    if (params.sessionType === 1) {
      // 私聊需要移除群聊相关参数
      delete params.sessionName
      delete params.avatar
      delete params.speakStatus
    } else {
      // 群聊需要移除私聊相关参数
      delete params.userId
      delete params.userType
    }

    const response = await createChatSessionService(params)
    if (response.code === 1) {
      showCreateSessionDialog.value = false
      // 重置表单
      sessionForm.value = {
        sessionType: 2,
        sessionName: '',
        avatar: '',
        speakStatus: 1,
        userId: '',
        userType: 1,
        nickname: ''
      }
      // 重新获取会话列表
      await getSessionList()
    }
  } catch (error) {
    console.error('创建会话失败:', error)
  }
}

// 搜索会话
const searchSessions = () => {
  applySessionSearch();
}

// 应用会话搜索
const applySessionSearch = () => {
  const keyword = searchParams.value.sessionName.toLowerCase();
  if (!keyword) {
    // 如果没有搜索关键词，显示所有会话
    sessionList.value = sessionListCache.value;
  } else {
    // 根据关键词过滤会话列表
    sessionList.value = sessionListCache.value.filter(session =>
      session.sessionName.toLowerCase().includes(keyword)
    );
  }
}

// 格式化时间
const formatDate = (dateString) => {
  if (!dateString) return ''
  const date = new Date(dateString)
  return date.toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

// 初始化WebSocket连接
const initWebSocket = () => {
  const userId = userStore.getInfo().id
  if (!userId) {
    console.error('无法获取用户ID，WebSocket连接失败')
    return
  }

  // 使用代理地址连接WebSocket
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const wsUrl = `${protocol}//${window.location.host}/websocket/chat/${userId}`;

  try {
    websocket = new WebSocket(wsUrl);

    websocket.onopen = () => {
      console.log('聊天WebSocket连接已建立')
    }

    websocket.onmessage = (event) => {
      const data = JSON.parse(event.data)
      // 处理接收到的消息
      if (data.type === 'chat_message' && currentSessionId.value === data.sessionId) {
        // 如果是当前会话的消息，则添加到消息列表
        const newMessage = {
          senderId: data.senderId,
          messageType: data.messageType,
          content: data.content,
          sendTime: data.sendTime,
          senderAvatar: data.avatar || (data.senderId === currentUserId.value ? userStore.getInfo().avatar : defaultAvatar.value),
          senderName: data.nickname || (data.senderId === currentUserId.value ? userStore.getInfo().nickname : '对方')
        }
        messageList.value.push(newMessage)

        // 滚动到底部
        nextTick(() => {
          const container = document.querySelector('.message-container')
          if (container) {
            // 使用setTimeout减少阻塞
            setTimeout(() => {
              container.scrollTop = container.scrollHeight;
            }, 0);
          }
        })
      } else if (data.type === 'new_message_notification') {
        // 如果是其他会话的新消息通知，更新会话列表
        getSessionList() // 重新获取会话列表以更新未读消息数
      }

      // 更新当前会话在会话列表中的最后消息信息
      if (data.type === 'chat_message') {
        const sessionInCache = sessionListCache.value.find(s => s.id === data.sessionId);
        if (sessionInCache) {
          sessionInCache.lastMessageContent = data.content;
          sessionInCache.lastMessageTime = data.sendTime;
          // 如果是当前会话，也更新到当前会话列表显示
          if (currentSessionId.value === data.sessionId) {
            const sessionInList = sessionList.value.find(s => s.id === data.sessionId);
            if (sessionInList) {
              sessionInList.lastMessageContent = data.content;
              sessionInList.lastMessageTime = data.sendTime;
            }
          }
        }
      }
    }

    websocket.onclose = () => {
      console.log('聊天WebSocket连接已关闭')
    }

    websocket.onerror = (error) => {
      console.error('聊天WebSocket连接出错:', error)
    }
  } catch (error) {
    console.error('聊天WebSocket连接创建失败:', error)
  }
}

// 关闭WebSocket连接
const closeWebSocket = () => {
  if (websocket) {
    websocket.close()
    websocket = null
  }
}

// 初始化
onMounted(async () => {
  await getSessionList()
  initWebSocket() // 初始化WebSocket连接
})

// 在组件卸载时关闭WebSocket连接
onUnmounted(() => {
  closeWebSocket()
})
</script>

<style scoped>
.chat-container {
  display: flex;
  height: calc(100vh - 100px);
  background-color: #f5f5f5;
}

.sidebar {
  width: 300px;
  background-color: white;
  border-right: 1px solid #e4e7ed;
  display: flex;
  flex-direction: column;
}

.sidebar-header {
  padding: 20px;
  border-bottom: 1px solid #e4e7ed;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.sidebar-header h3 {
  margin: 0;
  font-size: 18px;
}

.search-box {
  padding: 10px 15px;
  border-bottom: 1px solid #e4e7ed;
}

.session-list {
  flex: 1;
  overflow-y: auto;
}

.session-item {
  display: flex;
  align-items: center;
  padding: 12px 15px;
  cursor: pointer;
  border-bottom: 1px solid #f0f0f0;
}

.session-item:hover {
  background-color: #f5f7fa;
}

.session-item.active {
  background-color: #ecf5ff;
}

.session-avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  overflow: hidden;
  margin-right: 10px;
}

.session-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.session-info {
  flex: 1;
  min-width: 0;
}

.session-name {
  font-weight: 500;
  margin-bottom: 4px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.session-preview {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12px;
  color: #909399;
}

.last-message {
  flex: 1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.last-time {
  margin-left: 8px;
  white-space: nowrap;
}

.session-unread {
  background-color: #f56c6c;
  color: white;
  border-radius: 50%;
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  flex-shrink: 0;
}

.chat-area {
  flex: 1;
  display: flex;
  flex-direction: column;
  background-color: white;
}

.chat-header {
  padding: 15px 20px;
  border-bottom: 1px solid #e4e7ed;
  display: flex;
  justify-content: space-between;
  align-items: center;
  background-color: white;
}

.header-info {
  display: flex;
  align-items: center;
}

.header-info .session-avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  overflow: hidden;
  margin-right: 10px;
}

.header-info .session-name {
  font-size: 16px;
  font-weight: 500;
}

.message-container {
  flex: 1;
  overflow-y: auto;
  padding: 20px;
  background-color: #fafafa;
  display: flex;
  flex-direction: column;
}

.message-item {
  display: flex;
  margin-bottom: 15px;
  max-width: 80%;
}

.message-item.message-right {
  margin-left: auto;
  flex-direction: row-reverse;
}

.message-avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  overflow: hidden;
  margin: 0 10px;
}

.message-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.message-content {
  display: flex;
  flex-direction: column;
}

.message-sender {
  font-size: 12px;
  color: #909399;
  margin-bottom: 4px;
}

.message-text {
  background-color: white;
  padding: 10px 15px;
  border-radius: 8px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
  max-width: 400px;
  word-wrap: break-word;
  white-space: pre-wrap;
}

.message-item.message-right .message-text {
  background-color: #409eff;
  color: white;
}

.message-time {
  font-size: 12px;
  color: #c0c4cc;
  margin-top: 4px;
  text-align: right;
}

.message-input-area {
  padding: 20px;
  border-top: 1px solid #e4e7ed;
  background-color: white;
}

.message-actions {
  display: flex;
  justify-content: flex-end;
  margin-top: 10px;
}

.empty-state {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: white;
}
</style>
