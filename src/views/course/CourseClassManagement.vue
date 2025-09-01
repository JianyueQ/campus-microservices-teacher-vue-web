<template>
  <div class="course-class-management">
    <!-- 左侧树形菜单 -->
    <el-aside ref="asideRef" :width="asideWidth">
      <div class="tree-container">
        <el-input
            v-model="searchDept"
            placeholder="请输入学院/专业名称"
            :prefix-icon="Search"
            clearable
            @keyup.enter="filterDept"
            style="margin-bottom: 10px;"
        />
        <el-tree
            :data="deptData"
            node-key="id"
            default-expand-all
            :props="deptProps"
            @node-click="handleDeptClick"
            :filter-node-method="filterNode"
            ref="deptTreeRef"
        >
        </el-tree>
      </div>
    </el-aside>

    <!-- 分隔线 -->
    <div class="resize-handle" @mousedown.prevent="startResize"></div>

    <!-- 右侧主内容区域 -->
    <el-main ref="mainRef" style="padding: 20px;">
      <!-- 返回按钮-->
      <el-row :gutter="10" class="mb8" style="margin-bottom: 12px;">
        <el-col :span="1.5">
          <el-button type="primary" plain :icon="Back" @click="goBack">返回</el-button>
        </el-col>
      </el-row>

      <!-- 表单筛选区域 -->
      <el-form :inline="true" :model="queryParams" label-width="80px" v-show="showSearch" class="search-form">
        <el-form-item label="班级名称">
          <el-input
              v-model="queryParams.name"
              placeholder="请输入班级名称"
              clearable
              @keyup.enter="handleQuery"
          />
        </el-form-item>
        <el-form-item label="年级">
          <el-input
              v-model="queryParams.grade"
              placeholder="请输入年级"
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
        <el-col :span="1.5">
          <el-button type="primary" :icon="Plus" @click="handleChoose" :disabled="multipleSelection.length === 0">选取
          </el-button>
        </el-col>
        <el-col :span="1.5" :offset="19">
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
      <el-table
          v-loading="loading"
          :data="tableData"
          border
          @selection-change="handleSelectionChange"
          ref="classTableRef"
          style="width: 100%; margin-top: 15px;"
      >
        <el-table-column type="selection" width="55" align="center"/>
        <el-table-column label="序号" align="center" type="index" width="70"/>
        <el-table-column label="学院" prop="collegeName" align="center"/>
        <el-table-column label="专业" prop="majorName" align="center"/>
        <el-table-column label="班级" prop="name" align="center"/>
        <el-table-column label="年级" prop="grade" align="center"/>
        <el-table-column label="学生人数" prop="studentCount" align="center"/>
        <el-table-column label="操作" align="center" width="150">
          <template #default="scope">
            <el-button link type="primary" :icon="Check" @click="handleChooseSingle(scope.row)">选择</el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页区域 -->
      <el-pagination
          v-model:current-page="queryParams.pageNum"
          v-model:page-size="queryParams.pageSize"
          :page-sizes="[10, 20, 50, 100]"
          layout="total, sizes, prev, pager, next, jumper"
          :total="total"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
          style="margin-top: 20px; text-align: right;"
      />
    </el-main>
  </div>
</template>
<script setup>
import {inject, nextTick, onMounted, reactive, ref, watch} from 'vue'
import {Back, Check, Plus, Refresh, Search} from '@element-plus/icons-vue'
import {useRoute, useRouter} from "vue-router";
import {ElMessage, ElMessageBox} from "element-plus";
import {assignClassToCourseService, getClassListService, getCollegeMajorTreeService} from '@/api/course.js'

// 路由相关
const router = useRouter();
const route = useRoute();

// 学院/专业/班级数据
const deptData = ref([])

// 部门树配置
const deptProps = {
  children: 'children',
  label: 'name'
}

// 查询参数
const queryParams = reactive({
  collegeId: null,
  majorId: null,
  name: '',
  grade: '',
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
const classTableRef = ref(null)
// 已选班级ID列表
const selectedClassIds = ref([])
// 搜索关键词
const searchDept = ref('')
const asideWidth = ref('200px') // 初始宽度
const isResizing = ref(false)
const startX = ref(0)
const startWidth = ref(0)

// 获取元素引用
const asideRef = ref(null)
const mainRef = ref(null)
const deptTreeRef = ref(null)

// 课程ID
const courseId = ref(null);
//课程名称
const courseName = ref(null);
const removeTab = inject('removeTab');

// 切换搜索区域显示状态
const toggleSearch = () => {
  showSearch.value = !showSearch.value;
};

// 处理部门树节点点击
const handleDeptClick = async (data, node) => {
  // 根据节点类型加载数据
  if (data.children && data.children.length > 0) {
    // 点击学院节点
    queryParams.collegeId = data.id;
    queryParams.majorId = null;
  } else {
    // 点击专业节点
    queryParams.majorId = data.id;
    // 查找父级学院节点
    const collegeNode = findParentNode(deptData.value, data.id);
    queryParams.collegeId = collegeNode ? collegeNode.id : null;
  }

  queryParams.pageNum = 1;
  await loadClassList();
}

// 查找节点的父节点
const findParentNode = (nodes, targetId) => {
  for (const node of nodes) {
    if (node.children) {
      for (const child of node.children) {
        if (child.id === targetId) {
          return node;
        }
      }
      const found = findParentNode(node.children, targetId);
      if (found) {
        return found;
      }
    }
  }
  return null;
}

// 加载班级列表
const loadClassList = async () => {
  try {
    loading.value = true;
    const res = await getClassListService({
      courseId: queryParams.courseId,
      collegeId: queryParams.collegeId,
      majorId: queryParams.majorId,
      name: queryParams.name,
      grade: queryParams.grade,
      pageNum: queryParams.pageNum,
      pageSize: queryParams.pageSize
    });
    tableData.value = res.data.records || [];
    total.value = res.data.total || 0;

    // 设置已选班级的选中状态
    if (selectedClassIds.value.length > 0 && classTableRef.value) {
      await nextTick();
      //清空已选班级的选中状态
      classTableRef.value.clearSelection();
      tableData.value.forEach(row => {
        if (selectedClassIds.value.includes(row.id)) {
          classTableRef.value.toggleRowSelection(row, true);
        }
      });
    }
  } catch (error) {
    console.error('加载班级数据失败:', error);
  } finally {
    setTimeout(() => {
      loading.value = false;
    }, 500);
  }
}

// 处理搜索
const handleQuery = () => {
  queryParams.pageNum = 1;
  loadClassList();
}


// 重置查询
const resetQuery = () => {
  loading.value = true;
  setTimeout(() => {
    queryParams.className = '';
    queryParams.grade = '';
    handleQuery();
    loading.value = false;
  }, 500);
}

// 处理分页大小变化
const handleSizeChange = (val) => {
  queryParams.pageSize = val;
  loadClassList();
}

// 处理当前页变化
const handleCurrentChange = (val) => {
  queryParams.pageNum = val;
  loadClassList();
}

// 处理表格选择变化
const handleSelectionChange = (selection) => {
  multipleSelection.value = selection;
}

// 刷新数据
const refreshData = () => {
  loading.value = true;
  setTimeout(() => {
    loadTreeData();
    loadClassList();
    loading.value = false;
  }, 1000);
}
// 树节点过滤方法
const filterNode = (value, data) => {
  if (!value) return true;
  return data.name.includes(value);
}
// 处理部门搜索
const filterDept = () => {
  // 实际应该实现搜索功能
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

// 返回上一页
const goBack = () => {
  removeTab('/course/class');
  router.push('/course');
};

// 处理选择操作
const handleChoose = async () => {
  // 获取选中的班级
  const selectedClasses = multipleSelection.value;

  // 检查是否有选中项
  if (selectedClasses.length === 0) {
    ElMessage.warning('请至少选择一个班级');
    return;
  }

  // 提取classIds和计算学生总数
  const classIds = selectedClasses.map(item => item.id);
  const totalStudentCount = selectedClasses.reduce((sum, item) => sum + item.studentCount, 0);

  // 显示确认信息
  ElMessageBox.confirm(
      `确定要选择这 ${selectedClasses.length} 个班级吗？学生总人数为 ${totalStudentCount} 人`,
      '确认选择',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      }
  ).then(() => {
    // 调用API将数据传递给后端
    submitClassSelection(classIds, totalStudentCount);
  }).catch(() => {
    // 用户取消操作
    ElMessage.info('已取消选择');
  });
};

// 处理单个班级选择
const handleChooseSingle = async (row) => {
  // 单个班级选择
  const classIds = [row.id];
  const totalStudentCount = row.studentCount;

  // 显示确认信息
  ElMessageBox.confirm(
      `确定要选择班级 "${row.name}" 吗？学生人数为 ${row.studentCount} 人`,
      '确认选择',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      }
  ).then(() => {
    // 调用API将数据传递给后端
    submitClassSelection(classIds, totalStudentCount);
  }).catch(() => {
    // 用户取消操作
    ElMessage.info('已取消选择');
  });
};

// 向后端提交班级选择信息
const submitClassSelection = async (classIds, totalStudentCount) => {
  try {
    await assignClassToCourseService({
      courseId: courseId.value,
      courseName: courseName.value,
      classIds,
      totalStudentCount
    })
    ElMessage.success(`成功选择 ${classIds.length} 个班级，学生总人数 ${totalStudentCount} 人`);
    goBack();
  } catch (error) {
    console.error('提交班级选择失败:', error);
    // ElMessage.error('提交班级选择失败');
  }
};

// 页面初始化
onMounted(() => {
  courseId.value = route.query.courseId;
  courseName.value = route.query.courseName;
  if (!courseId.value && !courseName.value) {
    ElMessage.warning('未指定课程');
    goBack();
    return;
  }
  queryParams.courseId = courseId.value;
  // 解析已选班级ID
  if (route.query.classIds) {
    selectedClassIds.value = route.query.classIds.split(',').map(id => parseInt(id, 10));
  }
  // 加载树形结构数据
  loadTreeData();
  // 默认加载所有班级
  loadClassList();
})

// 加载树形结构数据
const loadTreeData = async () => {
  try {
    const res = await getCollegeMajorTreeService();
    deptData.value = res.data || [];
  } catch (error) {
    console.error('加载学院专业数据失败:', error);
  }
}

// 监听搜索关键词变化，实现即时过滤
watch(searchDept, (val) => {
  deptTreeRef.value.filter(val);
});
</script>


<style lang="scss" scoped>
.course-class-management {
  display: flex;
  //height: 100vh;

  .el-aside {
    .tree-container {
      //padding: 10px;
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
    //background-color: #ccc;
    cursor: col-resize;
    position: relative;
    z-index: 10;
    margin: 10px;
    border-left: 1px solid #999;
    //background-image: linear-gradient(to bottom, #f5f5f5 0%, #e0e0e0 50%, #f5f5f5 100%);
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
    background-color: transparent !important; /* 去除默认背景 */
    transition: none !important; /* 禁用悬停动画 */
  }

  .el-tree-node__content:hover {
    background-color: transparent !important; /* 悬停不改变背景 */
  }

  .el-tree-node__content.is-current {
    background-color: transparent !important; /* 当前节点也不变色 */
  }

  .el-tree-node__expand-icon {
    color: #666; /* 可选：统一图标颜色 */
  }

  .el-tree-node__label {
    color: #333; /* 统一文字颜色 */
  }
}
</style>

