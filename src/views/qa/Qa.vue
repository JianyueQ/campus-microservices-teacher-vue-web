<template>
  <div class="app-container">
    <div class="chat-container">
      <div class="chat-header">
        <h2>AI 助手</h2>
        <p>随时为您解答问题</p>
      </div>
      <div class="chat-messages" ref="messageContainer">
        <div
            v-for="(message, index) in messages"
            :key="index"
            :class="['message', message.role]"
        >
          <div class="avatar">
            <!--用户的头像-->
            <img
                v-if="message.role === 'user' && userAvatar"
                :src="userAvatar"
                alt="用户头像"
                class="avatar-img"
            />
            <!-- AI头像使用固定图片 -->
            <img
                v-else-if="message.role === 'assistant'"
                src="@/assets/images/ai.png"
                alt="AI助手"
                class="avatar-img"
            />
            <!-- 默认用户图标 -->
            <i v-else-if="message.role === 'user'"
               class="el-icon-user"
               style="font-size: 20px; color: #409eff;">
            </i>
            <!-- 默认AI图标 -->
            <i v-else class="el-icon-headset" style="font-size: 20px; color: #67c23a;">
            </i>
          </div>
<!--          <div class="content">-->
<!--            <div class="text" v-html="formatMessage(message.content)"></div>-->
<!--          </div>-->
          <div class="content">
            <div class="text" v-html="formatMessage(message.content)"></div>
            <!-- 添加AI生成标识 -->
            <div v-if="message.role === 'assistant'" class="ai-disclaimer">
              内容为AI生成，请注意甄别
            </div>
          </div>
        </div>
        <div v-if="loading" class="message assistant">
          <div class="avatar">
            <img src="@/assets/images/ai.png" alt="AI助手" class="avatar-img" />
          </div>
          <div class="content">
            <div class="text typing-indicator">
              <span></span>
              <span></span>
              <span></span>
            </div>
          </div>
        </div>
      </div>

      <div class="chat-input">
        <el-input
            v-model="inputMessage"
            type="textarea"
            :rows="3"
            placeholder="请输入您的问题..."
            @keyup.enter.native="sendMessage"
            :disabled="loading"
        ></el-input>
        <div class="actions">
          <el-button
              type="primary"
              @click="sendMessage"
              :loading="loading"
              :disabled="!inputMessage.trim() || loading"
          >
            发送
          </el-button>
          <el-button @click="clearChat">清空记录</el-button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
// 监听更新后滚动到底部
import {computed, nextTick, onUnmounted, ref, watch} from 'vue'
import {useTokenStore} from "@/stores/token.js";
import {useUserInfoStore} from "@/stores/user.js";
// 获取用户信息存储
const userStore = useUserInfoStore();
// 获取用户头像
const userAvatar = computed(() => {
  // 优先使用持久化存储中的头像
  const avatar = userStore.getInfo().avatar;
  if (avatar == null) {
    return '/src/assets/images/default.png';
  } else {
    return avatar;
  }
});

// 响应式数据
const messages = ref([
  {
    role: 'assistant',
    content: '您好！我是您的AI助手，有什么我可以帮您的吗？'
  }
])
const inputMessage = ref('')
const loading = ref(false)
const messageContainer = ref(null)
let eventSource = null

const sendMessage = async () => {
  if (!inputMessage.value.trim() || loading.value) return

  const userMessage = inputMessage.value.trim()
  messages.value.push({
    role: 'user',
    content: userMessage
  })

  inputMessage.value = ''
  loading.value = true

  try {
    const assistantMessageIndex = messages.value.length
    messages.value.push({
      role: 'assistant',
      content: ''
    })

    const response = await fetch('/api/teacher/qa/ask-stream', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authentications': useTokenStore().token
      },
      body: JSON.stringify({question: userMessage})
    })

    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

    const reader = response.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';
    let fullContent = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      // 解码并添加到缓冲区
      buffer += decoder.decode(value, { stream: true });

      // 按行处理缓冲区
      const lines = buffer.split('\n');
      // 保留最后一行（可能不完整）
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (line.startsWith('data:') && line.length > 5) {
          const data = line.substring(5).trim();

          // 忽略控制消息
          if (data === '[DONE]' || !data) continue;

          try {
            let text = '';

            // 尝试解析JSON
            if (data.startsWith('{') || data.startsWith('"')) {
              const parsed = JSON.parse(data);
              text = parsed.content || parsed.data || parsed;
            } else {
              text = data;
            }

            // 确保text是字符串
            if (text && typeof text === 'string') {
              // 移除可能的引号
              if (text.startsWith('"') && text.endsWith('"')) {
                text = text.slice(1, -1);
              }
              fullContent += text;
            }
          } catch (error) {
            // 如果JSON解析失败，直接使用原始数据
            let cleanText = data;
            if (cleanText.startsWith('"') && cleanText.endsWith('"')) {
              cleanText = cleanText.slice(1, -1);
            }
            if (cleanText.trim() !== '') {
              fullContent += cleanText;
            }
          }

          // 更新显示内容
          messages.value[assistantMessageIndex].content = formatMessage(fullContent);
        }
      }
    }

    // 处理缓冲区中剩余的数据
    if (buffer.startsWith('data:') && buffer.length > 5) {
      const data = buffer.substring(5).trim();
      if (data !== '[DONE]' && data) {
        try {
          let text = '';
          if (data.startsWith('{') || data.startsWith('"')) {
            const parsed = JSON.parse(data);
            text = parsed.content || parsed.data || parsed;
          } else {
            text = data;
          }

          if (text && typeof text === 'string') {
            if (text.startsWith('"') && text.endsWith('"')) {
              text = text.slice(1, -1);
            }
            fullContent += text;
          }
        } catch {
          let cleanText = data;
          if (cleanText.startsWith('"') && cleanText.endsWith('"')) {
            cleanText = cleanText.slice(1, -1);
          }
          if (cleanText.trim() !== '') {
            fullContent += cleanText;
          }
        }

        messages.value[assistantMessageIndex].content = formatMessage(fullContent);
      }
    }

  } catch (error) {
    console.error('Error:', error)
    messages.value.push({
      role: 'assistant',
      content: '抱歉，我在处理您的问题时遇到了错误，请稍后再试。'
    })
  } finally {
    loading.value = false
  }
}


// 清空聊天记录
const clearChat = () => {
  messages.value = [
    {
      role: 'assistant',
      content: '您好！我是您的AI助手，有什么我可以帮您的吗？'
    }
  ]
}

// 滚动到底部
const scrollToBottom = () => {
  nextTick(() => {
    if (messageContainer.value) {
      messageContainer.value.scrollTop = messageContainer.value.scrollHeight
    }
  })
}

const formatMessage = (content) => {
  // 首先检查内容是否为空
  if (!content || content.trim() === '') {
    return '<p>暂无内容</p>';
  }

  // 处理数据前缀
  let cleanedContent = content.replace(/^data:\s*/gm, '');

  // 处理转义字符
  cleanedContent = cleanedContent
      .replace(/\\n/g, '\n')
      .replace(/\\r/g, '\r')
      .replace(/\\t/g, '\t')
      .replace(/\\"/g, '"')
      .replace(/\\\\/g, '\\');

  // 统一换行符并处理段落
  cleanedContent = cleanedContent
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n')
      .replace(/\n{3,}/g, '\n\n') // 多个连续换行转换为两个
      .trim();

  // 处理Markdown格式
  // 先处理代码块
  cleanedContent = cleanedContent.replace(/`([^`]*)`/g, '<code>$1</code>');

  // 处理加粗 - 使用更精确的匹配
  cleanedContent = cleanedContent.replace(/\*\*([^*]+?)\*\*/g, '<strong>$1</strong>');

  // 处理标题
  cleanedContent = cleanedContent
      .replace(/^###\s+(.*)$/gm, '<h3>$1</h3>')
      .replace(/^##\s+(.*)$/gm, '<h2>$1</h2>')
      .replace(/^#\s+(.*)$/gm, '<h1>$1</h1>');

  // 处理列表项
  cleanedContent = cleanedContent.replace(/^\*\s+(.*)$/gm, '<li>$1</li>');

  // 将连续地列表项包装在ul中
  cleanedContent = cleanedContent.replace(/(<li>.*<\/li>)(?=\s*<li>)/gs, '$1');
  cleanedContent = cleanedContent.replace(/(<li>.*<\/li>)(?!\s*<li>)/gs, '<ul>$1</ul>');

  // 处理分割线
  cleanedContent = cleanedContent.replace(/^---$/gm, '<hr>');

  // 最后处理换行和段落
  const paragraphs = cleanedContent.split('\n\n');
  const formattedParagraphs = paragraphs.map(paragraph => {
    // 如果已经是HTML标签，直接返回
    if (paragraph.match(/^<(\w+).*<\/\1>$/)) {
      return paragraph;
    }

    // 处理段落内的换行
    const lines = paragraph.split('\n');
    const formattedLines = lines.map(line => {
      // 如果行已经是HTML标签，直接返回
      if (line.match(/^<(\w+).*<\/\1>$/)) {
        return line;
      }
      return line;
    });

    return `<p>${formattedLines.join('<br>')}</p>`;
  });

  return formattedParagraphs.join('');
}


// 生命周期钩子
onUnmounted(() => {
  if (eventSource) {
    eventSource.close()
    eventSource = null
  }
})

watch(messages, scrollToBottom, {deep: true})
</script>

<style scoped>
.chat-container {
  display: flex;
  flex-direction: column;
  height: calc(80vh - 10px);
  background-color: #f5f7fa;
  border-radius: 5px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
}

.chat-header {
  padding: 6px;
  background-color: #fff;
  border-bottom: 1px solid #ebeef5;
  border-radius: 8px 8px 0 0;
}

.chat-header h2 {
  margin: 0 0 1px 0;
  color: #303133;
}

.chat-header p {
  margin: 0;
  color: #909399;
}

.chat-messages {
  flex: 1;
  overflow-y: auto;
  padding: 20px;
  background-color: #f5f7fa;
}

.message {
  display: flex;
  margin-bottom: 20px;
  animation: fadeIn 0.3s ease-in;
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.message.user {
  flex-direction: row-reverse;
}

.message .avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background-color: #409eff;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  flex-shrink: 0;
}

.message .avatar .avatar-img {
  width: 50px;
  height: 50px;
}

.message.user .avatar {
  background-color: #67c23a;
}

.message .content {
  max-width: 70%;
  margin: 0 15px;
}

.ai-disclaimer {
  font-size: 12px;
  color: #909399;
  margin-top: 8px;
  padding: 4px 8px;
  background-color: #f5f7fa;
  border-radius: 4px;
  display: inline-block;
  border: 1px solid #ebeef5;
}

.message .text {
  padding: 1px 10px;
  border-radius: 10px;
  background-color: #ffffff;
  box-shadow: 0 1px 40px rgba(0, 0, 0, 0.05);
  line-height: 1.5;
  white-space: pre-wrap;
  word-wrap: break-word;
}


/* 添加标题样式 */
.message h1, .message h2, .message h3 {
  margin: 0;
  padding: 0;
  color: #303133;
  font-weight: bold;
}

.message h1 {
  font-size: 1.5em;
  margin-bottom: 10px;
}

.message h2 {
  font-size: 1.3em;
  margin-bottom: 8px;
}

.message h3 {
  font-size: 1.2em;
  margin-bottom: 6px;
}

.message hr {
  margin: 10px 0;
  border: none;
  height: 1px;
  background-color: #ebeef5;
}

.message.assistant .text {
  background-color: #ffffff;
  border-top-left-radius: 0;
}

.message.user .text {
  background-color: #409eff;
  color: white;
  border-top-right-radius: 0;
}

.typing-indicator {
  display: flex;
  align-items: center;
}

.typing-indicator span {
  height: 8px;
  width: 8px;
  background-color: #909399;
  border-radius: 50%;
  display: inline-block;
  margin-right: 5px;
  animation: typing 1s infinite;
}

.typing-indicator span:nth-child(2) {
  animation-delay: 0.2s;
}

.typing-indicator span:nth-child(3) {
  animation-delay: 0.4s;
}

@keyframes typing {
  0%, 100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-5px);
  }
}

.chat-input {
  padding: 20px;
  background-color: #fff;
  border-top: 1px solid #ebeef5;
  border-radius: 0 0 8px 8px;
}

.actions {
  margin-top: 15px;
  text-align: right;
}

.actions .el-button {
  margin-left: 10px;
}


</style>
