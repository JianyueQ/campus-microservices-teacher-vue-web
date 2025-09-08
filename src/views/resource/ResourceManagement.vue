<template>
  <div class="resource-management">
    <div class="layout-container">
      <!-- 左侧课程树 -->
      <el-aside ref="asideRef" :width="asideWidth" class="course-aside">
        <div class="tree-container">
          <el-input
              v-model="searchCourse"
              placeholder="请输入课程名称"
              :prefix-icon="Search"
              clearable
              @keyup.enter="filterCourse"
              style="margin-bottom: 10px;"
          />
          <el-tree
              :data="courseData"
              node-key="id"
              default-expand-all
              :props="courseProps"
              @node-click="handleCourseClick"
              :filter-node-method="filterNode"
              ref="courseTreeRef"
          >
          </el-tree>
        </div>
      </el-aside>

      <!-- 分隔线 -->
      <div class="resize-handle" @mousedown.prevent="startResize"></div>

      <!-- 右侧资源展示区域 -->
      <div class="main-content">
        <!-- 操作栏 -->
        <div class="action-bar">
          <el-button type="primary" :icon="Plus" @click="handleAddFolder" :disabled="!currentCourse">新建文件夹
          </el-button>
          <el-button type="success" :icon="Upload" @click="handleUploadFile" :disabled="!currentCourse">上传文件
          </el-button>
          <el-button :icon="Refresh" @click="loadResourceList">刷新</el-button>
        </div>

        <!-- 课程信息展示 -->
        <div class="course-info" v-if="currentCourse">
          <el-tag type="primary">当前课程: {{ currentCourse.name }}</el-tag>
        </div>

        <!-- 路径导航 -->
        <div class="breadcrumb">
          <el-breadcrumb separator="/">
            <el-breadcrumb-item>
              <el-link @click="navigateTo(-1)">根目录</el-link>
            </el-breadcrumb-item>
            <el-breadcrumb-item v-for="(folder, index) in breadcrumb" :key="index">
              <el-link @click="navigateTo(index)">{{ folder.title }}</el-link>
            </el-breadcrumb-item>
          </el-breadcrumb>
        </div>

        <!-- 资源展示区域 -->
        <div class="resource-container">
          <div v-if="resourceList.length === 0" class="empty-container">
            <el-empty description="暂无资源"/>
          </div>
          <div v-else class="resource-grid">
            <!-- 文件夹 -->
            <div
                v-for="resource in resourceList"
                :key="resource.id"
                class="resource-item"
                @dblclick="handleResourceClick(resource)"
            >
              <div class="resource-icon">
                <el-icon v-if="resource.resourceType === 5" :size="48" color="#409EFF">
                  <Folder/>
                </el-icon>
                <el-icon v-else-if="resource.resourceType === 1" :size="48" color="#67C23A">
                  <Document/>
                </el-icon>
                <el-icon v-else-if="resource.resourceType === 2" :size="48" color="#E6A23C">
                  <VideoCamera/>
                </el-icon>
                <el-icon v-else-if="resource.resourceType === 3" :size="48" color="#F56C6C">
                  <Document/>
                </el-icon>
                <el-icon v-else-if="resource.resourceType === 4" :size="48" color="#909399">
                  <Link/>
                </el-icon>
                <el-icon v-else :size="48" color="#67C23A">
                  <Document/>
                </el-icon>
              </div>
              <div class="resource-info">
                <div class="resource-title" :title="resource.title">
                  {{ resource.title }}
                </div>
                <div class="resource-meta">
                  <span v-if="resource.resourceType !== 5">{{ getResourceTypeName(resource.resourceType) }}</span>
                  <span v-if="resource.downloadCount !== null">下载: {{ resource.downloadCount }}</span>
                  <span v-if="resource.resourceType !== 5 && resource.fileNames">{{
                      getFileName(resource.fileNames)
                    }}</span>
                  <span v-if="resource.resourceType !== 5 && resource.fileSizes">{{
                      formatFileSize(resource.fileSizes)
                    }}</span>
                  <span>{{ formatDate(resource.createTime) }}</span>
                </div>
              </div>
              <div class="resource-actions">
                <el-dropdown @command="handleResourceAction">
                  <el-button link>
                    <el-icon>
                      <More/>
                    </el-icon>
                  </el-button>
                  <template #dropdown>
                    <el-dropdown-menu>
                      <el-dropdown-item
                          v-if="resource.resourceType === 5"
                          :command="{action: 'rename', data: resource}"
                      >
                        重命名
                      </el-dropdown-item>
                      <el-dropdown-item
                          :command="{action: 'delete', data: resource}"
                      >
                        删除
                      </el-dropdown-item>
                      <el-dropdown-item
                          v-if="resource.resourceType !== 5"
                          :command="{action: 'download', data: resource}"
                      >
                        下载
                      </el-dropdown-item>
                      <el-dropdown-item
                          v-if="resource.resourceType !== 5"
                          :command="{action: 'preview', data: resource}"
                      >
                        预览
                      </el-dropdown-item>
                    </el-dropdown-menu>
                  </template>
                </el-dropdown>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 新建文件夹对话框 -->
    <el-dialog v-model="folderDialogVisible" title="新建文件夹" width="500px">
      <el-form :model="folderForm" :rules="folderRules" ref="folderFormRef" label-width="80px">
        <el-form-item label="文件夹名" prop="title">
          <el-input v-model="folderForm.title" placeholder="请输入文件夹名称"/>
        </el-form-item>
        <el-form-item label="描述" prop="description">
          <el-input
              v-model="folderForm.description"
              type="textarea"
              :rows="3"
              placeholder="请输入文件夹描述（可选）"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="folderDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="submitFolderForm">确定</el-button>
        </span>
      </template>
    </el-dialog>

    <!-- 上传文件对话框 -->
    <el-dialog v-model="uploadDialogVisible" title="上传文件" width="900px">
      <el-form :model="uploadForm" :rules="uploadRules" ref="uploadFormRef" label-width="80px">
        <el-form-item label="资源类型" prop="resourceType">
          <el-select v-model="uploadForm.resourceType" placeholder="请选择资源类型" style="width: 100%">
            <el-option label="课件" :value="1"></el-option>
            <el-option label="视频" :value="2"></el-option>
            <el-option label="文档" :value="3"></el-option>
            <el-option label="链接" :value="4"></el-option>
          </el-select>
        </el-form-item>
        <el-form-item label="资源标题" prop="title">
          <el-input v-model="uploadForm.title" placeholder="请输入资源标题"/>
        </el-form-item>
        <el-form-item label="资源描述" prop="description">
          <el-input
              v-model="uploadForm.description"
              type="textarea"
              :rows="3"
              placeholder="请输入资源描述（可选）"
          />
        </el-form-item>
        <el-form-item label="上传文件" prop="files">
          <el-upload
              v-model:file-list="uploadForm.files"
              :auto-upload="false"
              :multiple="true"
              drag
          >
            <el-icon class="el-icon--upload">
              <upload-filled/>
            </el-icon>
            <div class="el-upload__text">
              将文件拖到此处，或<em>点击上传</em>
            </div>
            <template #tip>
              <div class="el-upload__tip">
                支持多文件上传
              </div>
            </template>
          </el-upload>
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="uploadDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="submitUploadForm" :loading="uploadLoading">上传</el-button>
        </span>
      </template>
    </el-dialog>

    <!-- 重命名对话框 -->
    <el-dialog v-model="renameDialogVisible" title="重命名" width="500px">
      <el-form :model="renameForm" :rules="renameRules" ref="renameFormRef" label-width="80px">
        <el-form-item label="文件夹名" prop="title">
          <el-input v-model="renameForm.title" placeholder="请输入文件夹名称"/>
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="renameDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="submitRenameForm">确定</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import {nextTick, onMounted, reactive, ref, watch} from 'vue'
import {ElMessage, ElMessageBox} from 'element-plus'
import {
  Document,
  Folder,
  Link,
  More,
  Plus,
  Refresh,
  Search,
  Upload,
  UploadFilled,
  VideoCamera
} from '@element-plus/icons-vue'
import {
  addResourceService,
  deleteResourceService,
  getResourceListService,
  updateResourceService,
} from '@/api/resource.js'
import {getCourseListService} from "@/api/studentManagement.js";
import {uploadResourceFileService} from "@/api/uploadFile.js";


// 数据相关
const resourceList = ref([])
const breadcrumb = ref([])
const currentPath = ref([])
const currentCourse = ref(null)

// 课程树相关
const courseData = ref([])
const courseProps = {
  children: 'children',
  label: 'name'
}
const searchCourse = ref('')
const courseTreeRef = ref()
const asideRef = ref()
const asideWidth = ref('200px')
const isResizing = ref(false)
const startX = ref(0)
const startWidth = ref(0)

// 表单引用
const folderFormRef = ref()
const uploadFormRef = ref()
const renameFormRef = ref()

// 对话框控制
const folderDialogVisible = ref(false)
const uploadDialogVisible = ref(false)
const renameDialogVisible = ref(false)

// 添加上传加载状态
const uploadLoading = ref(false)


// 获取资源类型名称
const getResourceTypeName = (type) => {
  const types = {
    1: '课件',
    2: '视频',
    3: '文档',
    4: '链接',
    5: '文件夹'
  }
  return types[type] || '未知'
}

// 获取文件名
const getFileName = (fileNames) => {
  if (!fileNames) return ''
  const names = fileNames.split(',')
  return names.length > 0 ? names[0] : ''
}

// 格式化文件大小
const formatFileSize = (fileSize) => {
  if (!fileSize) return ''

  const size = parseInt(fileSize)
  if (isNaN(size)) return ''

  if (size < 1024) {
    return size + ' B'
  } else if (size < 1024 * 1024) {
    return (size / 1024).toFixed(2) + ' KB'
  } else if (size < 1024 * 1024 * 1024) {
    return (size / (1024 * 1024)).toFixed(2) + ' MB'
  } else {
    return (size / (1024 * 1024 * 1024)).toFixed(2) + ' GB'
  }
}

// 文件夹表单
const folderForm = reactive({
  title: '',
  description: '',
  parentId: null
})

// 上传表单
const uploadForm = reactive({
  parentId: [],
  resourceType: 1,
  title: '',
  description: '',
  files: []
})

// 重命名表单
const renameForm = reactive({
  id: null,
  title: ''
})

// 表单校验规则
const folderRules = {
  title: [
    {required: true, message: '请输入文件夹名称', trigger: 'blur'}
  ]
}

const uploadRules = {
  resourceType: [
    {required: true, message: '请选择资源类型', trigger: 'change'}
  ],
  title: [
    {required: true, message: '请输入资源标题', trigger: 'blur'}
  ],
  files: [
    {required: true, message: '请上传文件', trigger: 'change'}
  ]
}

const renameRules = {
  title: [
    {required: true, message: '请输入文件夹名称', trigger: 'blur'}
  ]
}

// 格式化日期
const formatDate = (dateString) => {
  if (!dateString) return ''
  const date = new Date(dateString)
  return `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')}`
}

// 加载课程树数据
const loadTreeData = async () => {
  try {
    const res = await getCourseListService()

    if (res.data) {
      courseData.value = res.data.map(course => ({
        id: course.id,
        name: course.name,
        children: []
      }))

      // 默认加载第一个课程的资源
      if (courseData.value.length > 0) {
        await nextTick(() => {
          const firstCourse = courseData.value[0]
          currentCourse.value = firstCourse
          handleCourseClick(firstCourse)
        })
      }
    }
  } catch (error) {
    console.error('加载课程数据失败:', error)
  }
}

// 处理课程点击
const handleCourseClick = (course) => {
  currentCourse.value = course
  // 重置路径导航
  currentPath.value = []
  breadcrumb.value = []
  // 加载该课程下的资源
  loadResourceList()
}

// 树节点过滤方法
const filterNode = (value, data) => {
  if (!value) return true
  return data.name.includes(value)
}

// 处理课程搜索
const filterCourse = () => {
  // 实际过滤已经在watch中处理
}

// 开始拖拽
const startResize = (e) => {
  isResizing.value = true
  startX.value = e.clientX
  startWidth.value = parseInt(asideWidth.value) || 200
  document.addEventListener('mousemove', resize)
  document.addEventListener('mouseup', stopResize)
}

// 拖拽中
const resize = (e) => {
  if (!isResizing.value) return
  const diff = e.clientX - startX.value
  const newWidth = startWidth.value + diff
  if (newWidth >= 100 && newWidth <= 400) {
    asideWidth.value = `${newWidth}px`
  }
}

// 停止拖拽
const stopResize = () => {
  isResizing.value = false
  document.removeEventListener('mousemove', resize)
  document.removeEventListener('mouseup', stopResize)
}

// 加载资源列表
const loadResourceList = async () => {
  // 如果没有选择课程，则不加载资源
  if (!currentCourse.value) {
    resourceList.value = []
    return
  }

  try {
    const parentId = currentPath.value.length > 0
        ? currentPath.value[currentPath.value.length - 1].id
        : null

    const params = {
      parentId: parentId,
      courseId: currentCourse.value.id
    }

    const res = await getResourceListService(params)

    resourceList.value = res.data || []
    updateFolderOptions()
  } catch (error) {
    console.error('加载资源列表失败:', error)
  }
}

// 处理资源点击
const handleResourceClick = (resource) => {
  if (resource.resourceType === 5) {
    // 如果是文件夹，进入该文件夹
    currentPath.value.push({
      id: resource.id,
      title: resource.title
    })
    breadcrumb.value = [...currentPath.value]
    loadResourceList()
  } else {
    // 如果是文件，执行预览操作
    handlePreviewResource(resource)
  }
}

// 路径导航
const navigateTo = (index) => {
  if (index === -1) {
    // 返回根目录
    currentPath.value = []
    breadcrumb.value = []
  } else {
    // 返回指定层级
    currentPath.value = currentPath.value.slice(0, index + 1)
    breadcrumb.value = breadcrumb.value.slice(0, index + 1)
  }
  loadResourceList()
}

// 处理资源操作
const handleResourceAction = ({action, data}) => {
  switch (action) {
    case 'rename':
      handleRenameResource(data)
      break
    case 'delete':
      handleDeleteResource(data)
      break
    case 'download':
      handleDownloadResource(data)
      break
    case 'preview':
      handlePreviewResource(data)
      break
  }
}

// 新建文件夹
const handleAddFolder = () => {
  if (!currentCourse.value) {
    ElMessage.warning('请先选择课程')
    return
  }

  folderForm.title = ''
  folderForm.description = ''
  folderForm.parentId = currentPath.value.length > 0
      ? currentPath.value[currentPath.value.length - 1].id
      : null
  folderDialogVisible.value = true
}

// 提交文件夹表单
const submitFolderForm = () => {
  folderFormRef.value.validate(async (valid) => {
    if (valid) {
      try {

        const requestData = {
          title: folderForm.title,
          description: folderForm.description,
          resourceType: 5, // 文件夹类型
          parentId: folderForm.parentId,
          courseId: currentCourse.value ? currentCourse.value.id : null,
          courseName: currentCourse.value ? currentCourse.value.name : null
        }

        await addResourceService(requestData)
        ElMessage.success('文件夹创建成功')
        folderDialogVisible.value = false
        await loadResourceList()
      } catch (error) {
        console.error('创建文件夹失败:', error)
        ElMessage.error('创建文件夹失败')
      }
    }
  })
}

// 上传文件
const handleUploadFile = () => {
  if (!currentCourse.value) {
    ElMessage.warning('请先选择课程')
    return
  }

  // 构建当前路径的完整目录结构
  const fullPath = [];
  if (currentPath.value.length > 0) {
    // 将当前路径的所有节点ID添加到数组中
    currentPath.value.forEach(item => {
      fullPath.push(item.id);
    });
  }

  uploadForm.parentId = fullPath
  uploadForm.resourceType = 1
  uploadForm.title = ''
  uploadForm.description = ''
  uploadForm.files = []
  uploadDialogVisible.value = true
}

// 提交上传表单
const submitUploadForm = () => {
  uploadFormRef.value.validate(async (valid) => {
    if (valid) {
      try {
        // 设置加载状态
        uploadLoading.value = true

        // 构造文件上传数据
        const formData = new FormData()
        const fileNames = []
        const fileSizes = []

        uploadForm.files.forEach(file => {
          formData.append('files', file.raw)
          fileNames.push(file.name)
          fileSizes.push(file.size)
        })
        formData.append('type', uploadForm.resourceType)

        // 上传文件
        const uploadRes = await uploadResourceFileService(formData)
        const fileUrls = uploadRes.data

        // 保存资源信息
        const requestData = {
          title: uploadForm.title,
          description: uploadForm.description,
          resourceType: uploadForm.resourceType,
          fileUrls: fileUrls.join(','),
          fileNames: fileNames.join(','),
          fileSizes: fileSizes.join(','),
          // 获取实际选中的目录ID（最后一个元素）
          parentId: uploadForm.parentId.length > 0 ? uploadForm.parentId[uploadForm.parentId.length - 1] : null,
          courseId: currentCourse.value ? currentCourse.value.id : null,
          courseName: currentCourse.value ? currentCourse.value.name : null
        }

        await addResourceService(requestData)
        ElMessage.success('文件上传成功')
        uploadDialogVisible.value = false
        await loadResourceList()
      } catch (error) {
        console.error('文件上传失败:', error)
        ElMessage.error('文件上传失败')
      } finally {
        // 重置加载状态
        uploadLoading.value = false
      }
    }
  })
}


// 重命名资源
const handleRenameResource = (resource) => {
  renameForm.id = resource.id
  renameForm.title = resource.title
  renameDialogVisible.value = true
}

// 提交重命名表单
const submitRenameForm = () => {
  renameFormRef.value.validate(async (valid) => {
    if (valid) {
      try {
        const requestData = {
          id: renameForm.id,
          title: renameForm.title,
          // 添加课程ID参数
          courseId: currentCourse.value ? currentCourse.value.id : null
        }

        await updateResourceService(requestData)
        ElMessage.success('重命名成功')
        renameDialogVisible.value = false
        await loadResourceList()
      } catch (error) {
        console.error('重命名失败:', error)
        ElMessage.error('重命名失败')
      }
    }
  })
}

// 删除资源
const handleDeleteResource = (resource) => {
  ElMessageBox.confirm(
      `确定要删除"${resource.title}"吗？`,
      '提示',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
  ).then(async () => {
    try {
      // 根据后端接口要求，删除时需要传递id和fileUrls参数
      await deleteResourceService(resource.id, resource.fileUrls || '');
      ElMessage.success('删除成功')
      await loadResourceList()
    } catch (error) {
      console.error('删除失败:', error)
    }
  }).catch(() => {
    // 用户取消操作
  })
}

// 下载资源
const handleDownloadResource = (resource) => {
  // 这里可以实现下载逻辑，例如打开新窗口下载文件
  if (resource.fileUrls) {
    const urls = resource.fileUrls.split(',')
    urls.forEach(url => {
      window.open(url, '_blank')
    })
  }
  ElMessage.info('开始下载文件')
}


// 预览资源
const handlePreviewResource = (resource) => {
  if (!resource.fileUrls) {
    ElMessage.warning('该资源无法预览')
    return
  }

  const fileUrls = resource.fileUrls.split(',')
  const fileNames = resource.fileNames ? resource.fileNames.split(',') : []

  // 获取第一个文件进行预览
  const fileUrl = fileUrls[0]
  const fileName = fileNames.length > 0 ? fileNames[0] : '未知文件'

  // 根据文件类型进行不同的预览处理
  const fileExtension = fileName.substring(fileName.lastIndexOf('.') + 1).toLowerCase()

  // 可直接在浏览器中预览的文件类型
  const previewableExtensions = ['pdf', 'jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp', 'txt']

  // 视频文件类型
  const videoExtensions = ['mp4', 'avi', 'mov', 'wmv', 'flv', 'webm']

  // 音频文件类型
  const audioExtensions = ['mp3', 'wav', 'ogg', 'aac']

  if (previewableExtensions.includes(fileExtension)) {
    // 对于图片文件，创建一个弹窗预览
    if (['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp'].includes(fileExtension)) {
      previewImage(resource)
    } else {
      // PDF 和文本文件可以直接在新窗口打开预览
      window.open(fileUrl, '_blank')
    }
  } else if (videoExtensions.includes(fileExtension)) {
    // 视频文件创建视频播放器预览
    previewVideo(resource)
  } else if (audioExtensions.includes(fileExtension)) {
    // 音频文件创建音频播放器预览
    previewAudio(resource)
  } else {
    // 其他类型文件提示用户是否需要下载
    ElMessageBox.confirm(
        '该文件类型不支持在线预览，是否下载文件？',
        '文件下载',
        {
          confirmButtonText: '下载',
          cancelButtonText: '取消',
          type: 'info',
        }
    ).then(() => {
      // 用户确认下载后执行下载操作
      handleDownloadResource(resource)
    }).catch(() => {
      // 用户取消操作
      ElMessage.info('已取消下载')
    })
  }
}

// 预览视频文件
const previewVideo = (resource) => {
  const fileUrls = resource.fileUrls.split(',')
  const fileNames = resource.fileNames ? resource.fileNames.split(',') : []

  const fileUrl = fileUrls[0]
  const fileName = fileNames.length > 0 ? fileNames[0] : '未知视频文件'

  // 创建弹窗预览视频
  ElMessageBox({
    title: '视频预览: ' + fileName,
    message: `
      <div style="text-align: center;">
        <video controls style="width: 100%; max-width: 800px; max-height: 600px;">
          <source src="${fileUrl}" type="video/mp4">
          您的浏览器不支持视频播放。
        </video>
      </div>
    `,
    dangerouslyUseHTMLString: true,
    showCancelButton: false,
    showConfirmButton: true,
    confirmButtonText: '关闭',
    customClass: 'video-preview-dialog'
  })
}

// 预览音频文件
const previewAudio = (resource) => {
  const fileUrls = resource.fileUrls.split(',')
  const fileNames = resource.fileNames ? resource.fileNames.split(',') : []

  const fileUrl = fileUrls[0]
  const fileName = fileNames.length > 0 ? fileNames[0] : '未知音频文件'

  // 创建弹窗预览音频
  ElMessageBox({
    title: '音频预览: ' + fileName,
    message: `
      <div style="text-align: center;">
        <audio controls style="width: 100%;">
          <source src="${fileUrl}" type="audio/mpeg">
          您的浏览器不支持音频播放。
        </audio>
      </div>
    `,
    dangerouslyUseHTMLString: true,
    showCancelButton: false,
    showConfirmButton: true,
    confirmButtonText: '关闭'
  })
}

// 预览图片文件
const previewImage = (resource) => {
  const fileUrls = resource.fileUrls.split(',')
  const fileNames = resource.fileNames ? resource.fileNames.split(',') : []

  const fileUrl = fileUrls[0]
  const fileName = fileNames.length > 0 ? fileNames[0] : '未知图片文件'

  // 创建弹窗预览图片
  ElMessageBox({
    title: '图片预览: ' + fileName,
    message: `
      <div style="text-align: center;">
        <img src="${fileUrl}" style="max-width: 100%; max-height: 200px; object-fit: contain;" />
      </div>
    `,
    dangerouslyUseHTMLString: true,
    showCancelButton: false,
    showConfirmButton: true,
    confirmButtonText: '关闭',
    customClass: 'image-preview-dialog'
  })
}

// 监听搜索关键词变化，实现即时过滤
watch(searchCourse, (val) => {
  courseTreeRef.value?.filter(val)
})

// 初始化
onMounted(() => {
  loadTreeData()
})
</script>

<style lang="scss" scoped>
.resource-management {
  padding: 20px;
  background-color: #f5f5f5;
  min-height: calc(100vh - 120px);

  .layout-container {
    display: flex;
    height: calc(100vh - 160px);

    .course-aside {
      .tree-container {
        overflow-y: auto;
        height: 100%;
        background-color: white;
        padding: 15px;
        border-radius: 4px;
        box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
      }

      .el-tree {
        background-color: #f5f5f5;
      }
    }

    .resize-handle {
      width: 10px;
      cursor: col-resize;
      position: relative;
      z-index: 10;
      margin: 0 10px;
      border-left: 1px solid #999;
      background-size: 100% 4px;
      background-position: center;
      background-repeat: repeat-y;
    }

    .main-content {
      flex: 1;
      display: flex;
      flex-direction: column;
      overflow: hidden;

      .course-info {
        margin-bottom: 15px;
      }
    }
  }
}

.action-bar {
  margin-bottom: 20px;

  .el-button {
    margin-right: 10px;
  }
}

.breadcrumb {
  margin-bottom: 20px;
  padding: 15px;
  background-color: white;
  border-radius: 4px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.resource-container {
  flex: 1;
  overflow-y: auto;

  .empty-container {
    background-color: white;
    border-radius: 4px;
    padding: 50px 0;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  }

  .resource-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
    gap: 20px;
  }

  .resource-item {
    position: relative;
    display: flex;
    flex-direction: column;
    background-color: white;
    border-radius: 8px;
    padding: 20px;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
    transition: all 0.3s ease;
    cursor: pointer;

    &:hover {
      transform: translateY(-4px);
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    }

    .resource-icon {
      display: flex;
      justify-content: center;
      align-items: center;
      margin-bottom: 15px;
    }

    .resource-info {
      flex: 1;

      .resource-title {
        font-size: 14px;
        font-weight: 500;
        margin-bottom: 10px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .resource-meta {
        font-size: 12px;
        color: #999;

        span {
          display: block;
          margin-bottom: 4px;

          &:last-child {
            margin-bottom: 0;
          }
        }
      }
    }

    .resource-actions {
      position: absolute;
      top: 10px;
      right: 10px;
    }
  }
}

.dialog-footer {
  text-align: right;
}

// === 树形控件样式优化：去除背景区分度 ===
.el-tree-node__content {
  background-color: transparent !important;
  transition: none !important;
}

.el-tree-node__content:hover {
  background-color: transparent !important;
}

.el-tree-node__content.is-current {
  background-color: transparent !important;
}

.el-tree-node__expand-icon {
  color: #666;
}

.el-tree-node__label {
  color: #333;
}
</style>
<style>.video-preview-dialog {
  width: 80% !important;
  max-width: 900px !important;
}

.video-preview-dialog .el-message-box__content {
  padding: 20px 0;
}

.video-preview-dialog .el-message-box__message {
  overflow: hidden;
}

.image-preview-dialog {
  width: 80% !important;
  max-width: 800px !important;
}

.image-preview-dialog .el-message-box__content {
  padding: 20px 0;
}

.image-preview-dialog .el-message-box__message {
  overflow: hidden;
}

.image-preview-dialog .el-message-box__message img {
  max-width: 100%;
  max-height: 60vh;
  object-fit: contain;
}
</style>
