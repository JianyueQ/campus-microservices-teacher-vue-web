<template>
  <div class="student-management">
    <!-- 左侧树形菜单 -->
    <el-aside ref="asideRef" :width="asideWidth">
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

    <!-- 右侧主内容区域 -->
    <el-main ref="mainRef" style="padding: 20px;">
      <!-- 表单筛选区域 -->
      <el-form :inline="true" :model="queryParams" label-width="70px" v-show="showSearch" class="search-form">
        <el-form-item label="学号">
          <el-input
              v-model="queryParams.studentNo"
              placeholder="请输入学号"
              clearable
              @keyup.enter="handleQuery"
          />
        </el-form-item>
        <el-form-item label="姓名">
          <el-input
              v-model="queryParams.name"
              placeholder="请输入姓名"
              clearable
              @keyup.enter="handleQuery"
          />
        </el-form-item>
        <el-form-item label="手机号">
          <el-input
              v-model="queryParams.phone"
              placeholder="请输入手机号"
              clearable
              @keyup.enter="handleQuery"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :icon="Search" @click="handleQuery">搜索</el-button>
          <el-button :icon="Refresh" @click="resetQuery">重置</el-button>
        </el-form-item>
      </el-form>

      <!-- 操作按钮区域 -->
      <el-row :gutter="10" class="mb8">
        <el-col :span="1.5" :offset="22">
          <el-tooltip content="刷新" placement="top">
            <el-button :icon="Refresh" circle @click="refreshData"></el-button>
          </el-tooltip>
        </el-col>
        <el-col :span="1.5">
          <el-tooltip :content="showSearch ? '隐藏搜索' : '显示搜索'" placement="top">
            <el-button :icon="Search" circle @click="toggleSearch"></el-button>
          </el-tooltip>
        </el-col>
      </el-row>

      <!-- 数据表格区域 -->
      <el-table v-loading="loading" :data="tableData" @selection-change="handleSelectionChange" ref="studentTableRef">
        <el-table-column type="selection" width="55" align="center"/>
        <el-table-column label="序号" align="center" type="index" width="60"/>
        <el-table-column label="学号" align="center" prop="studentNo" width="120"/>
        <el-table-column label="姓名" align="center" prop="realName" width="100"/>
        <el-table-column label="手机号" align="center" prop="phone" width="120"/>
        <el-table-column label="性别" align="center" prop="gender" width="80">
          <template #default="scope">
            {{ scope.row.gender === 1 ? '男' : '女' }}
          </template>
        </el-table-column>
        <el-table-column label="邮箱" align="center" prop="email" width="150"/>
                <el-table-column label="操作" align="center" width="100">
                  <template #default="scope">
                    <el-button type="primary" size="small" @click="startPrivateChat(scope.row)">私聊</el-button>
                  </template>
                </el-table-column>
      </el-table>

      <!-- 分页区域 -->
      <el-pagination
          background
          layout="total, sizes, prev, pager, next, jumper"
          :total="total"
          :page-size="queryParams.pageSize"
          :current-page="queryParams.pageNum"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
          class="el-pagination"
      />

    </el-main>
  </div>
</template>

<script setup>
import {onMounted, reactive, ref, watch} from 'vue'
import {Refresh, Search} from '@element-plus/icons-vue'
import {ElMessage} from "element-plus";
import {getStudentListService, getCourseListService} from '@/api/studentManagement.js'
import {createChatSessionService} from '@/api/chat'
import { useRouter } from 'vue-router'

// 课程数据
const courseData = ref([])

// 课程树配置
const courseProps = {
  children: 'children',
  label: 'name'
}

// 查询参数
const queryParams = reactive({
  courseId: null,
  studentNo: '',
  name: '',
  phone: '',
  pageNum: 1,
  pageSize: 10
})

// 控制搜索区域显示/隐藏
const showSearch = ref(true)

// 表格相关数据
const loading = ref(false)
const tableData = ref([])
const total = ref(0)
const multipleSelection = ref([])
const studentTableRef = ref(null)

// 搜索关键词
const searchCourse = ref('')
const asideWidth = ref('200px') // 初始宽度
const isResizing = ref(false)
const startX = ref(0)
const startWidth = ref(0)

// 获取元素引用
const asideRef = ref(null)
const mainRef = ref(null)
const courseTreeRef = ref(null)

// 切换搜索区域显示状态
const toggleSearch = () => {
  showSearch.value = !showSearch.value;
};

// 处理课程树节点点击
const handleCourseClick = async (data) => {
  queryParams.courseId = data.id;
  queryParams.pageNum = 1;
  await loadStudentList();
}

// 加载学生列表
const loadStudentList = async () => {
  try {
    loading.value = true;
    const res = await getStudentListService({
      courseId: queryParams.courseId,
      studentNo: queryParams.studentNo,
      name: queryParams.name,
      phone: queryParams.phone,
      pageNum: queryParams.pageNum,
      pageSize: queryParams.pageSize
    });
    tableData.value = res.data.records || [];
    total.value = res.data.total || 0;
  } catch (error) {
    console.error('加载学生数据失败:', error);
  } finally {
    setTimeout(() => {
      loading.value = false;
    }, 500);
  }
}

// 处理搜索
const handleQuery = () => {
  queryParams.pageNum = 1;
  loadStudentList();
}

// 重置查询
const resetQuery = () => {
  loading.value = true;
  setTimeout(() => {
    queryParams.studentNo = '';
    queryParams.name = '';
    queryParams.phone = '';
    handleQuery();
    loading.value = false;
  }, 500);
}

// 处理分页大小变化
const handleSizeChange = (val) => {
  queryParams.pageSize = val;
  loadStudentList();
}

// 处理当前页变化
const handleCurrentChange = (val) => {
  queryParams.pageNum = val;
  loadStudentList();
}

// 处理表格选择变化
const handleSelectionChange = (selection) => {
  multipleSelection.value = selection;
}

// 刷新数据
const refreshData =() => {
  loading.value = true;
  setTimeout(() => {
    loadTreeData();
    loadStudentList();
    loading.value = false;
  }, 1000);
}

// 树节点过滤方法
const filterNode = (value, data) => {
  if (!value) return true;
  return data.name.includes(value);
}

// 处理课程搜索
const filterCourse = () => {
  ElMessage.info('执行搜索');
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
// 页面初始化
onMounted(() => {
  // 加载树形结构数据
  loadTreeData();
  // 默认加载所有学生
  loadStudentList();
})

// 加载课程树形结构数据
const loadTreeData = async () => {
  try {
    const res = await getCourseListService();
    if (res.data) {
      courseData.value = res.data.map(course => ({
        id: course.id,
        name: course.name,
        children: []
      }));

      // 如果有课程数据，默认选择第一个课程
      if (courseData.value.length > 0) {
        queryParams.courseId = courseData.value[0].id;
        // 加载选中课程的学生数据
        await loadStudentList();
      }
    }
  } catch (error) {
    console.error('加载课程数据失败:', error);
  }
}

// 获取路由实例
const router = useRouter()

// 私聊功能
const startPrivateChat = async (student) => {
  try {
    const params = {
      sessionType: 1, // 会话类型：1-私聊
      speakStatus: 1, // 发言状态：1-正常发言
      userId: student.id, // 用户id
      nickname: student.realName, // 会话内昵称
      userType: 1 // 用户类型：1-学生
    }

    const response = await createChatSessionService(params)

    if (response.code === 1) {
      // ElMessage.success('私聊会话创建成功')
      // 跳转到聊天页面
      router.push('/chat')
    } else {
      ElMessage.error(response.msg || '私聊会话创建失败')
    }
  } catch (error) {
    console.error('创建私聊会话失败:', error)
    ElMessage.error('创建私聊会话失败')
  }
}

// 监听搜索关键词变化，实现即时过滤
watch(searchCourse, (val) => {
  courseTreeRef.value.filter(val);
});
</script>

<style lang="scss" scoped>
.student-management {
  display: flex;

  .el-aside {
    .tree-container {
      overflow-y: auto;
      height: calc(770px - 100px);
    }

    .el-tree {
      background-color: #f5f5f5;
    }
  }

  .el-main {
    flex: 1;
    padding: 20px;

    .search-form {
      margin-bottom: 20px;

      .el-form-item {
        margin-bottom: 10px;
      }
    }

    .mb8 {
      margin-bottom: 12px;
    }
  }

  // === 分隔线样式 ===
  .resize-handle {
    width: 10px;
    cursor: col-resize;
    position: relative;
    z-index: 10;
    margin: 10px;
    border-left: 1px solid #999;
    background-size: 100% 4px;
    background-position: center;
    background-repeat: repeat-y;
  }

  .custom-tree-node {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 14px;
    padding-right: 8px;
  }

  .el-table {
    margin-top: 10px;
  }

  .el-pagination {
    margin-top: 20px;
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
}
</style>
