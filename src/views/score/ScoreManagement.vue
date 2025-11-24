<template>
  <div class="score-management">
    <div class="layout-container">
      <!-- 左侧课程-学生树 -->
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
              :data="courseStudentTreeData"
              node-key="id"
              :default-expand-all="false"
              :props="treeProps"
              @node-click="handleNodeClick"
              :filter-node-method="filterNode"
              ref="courseTreeRef"
              @node-expand="handleNodeExpand"
          >
          </el-tree>
        </div>
      </el-aside>

      <!-- 分隔线 -->
      <div class="resize-handle" @mousedown.prevent="startResize"></div>

      <!-- 右侧成绩录入区域 -->
      <div class="main-content">
        <!-- 课程信息展示 -->
        <div class="course-info" v-if="currentCourse">
          <el-tag type="primary">当前课程: {{ currentCourse.courseName }}</el-tag>
          <el-tag type="success" style="margin-left: 15px;">学期: {{ currentSemester }}</el-tag>
        </div>

        <!-- 学生信息展示 -->
        <div class="student-info" v-if="currentStudent">
          <el-tag type="warning">当前学生: {{ currentStudent.studentName }}</el-tag>
          <el-tag style="margin-left: 15px;">学号: {{ currentStudent.studentNo }}</el-tag>
        </div>

        <!-- 成绩录入表单 -->
        <el-form
            v-if="currentCourse && currentStudent"
            :model="scoreForm"
            :rules="scoreRules"
            ref="scoreFormRef"
            label-width="100px"
            class="score-form"
        >
          <el-row :gutter="20">
            <el-col :span="12">
              <el-form-item label="课程名称">
                <el-input v-model="currentCourse.courseName" disabled></el-input>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="学生姓名">
                <el-input v-model="currentStudent.studentName" disabled></el-input>
              </el-form-item>
            </el-col>
          </el-row>

          <el-row :gutter="20">
            <el-col :span="12">
              <el-form-item label="成绩分数" prop="score">
                <el-input-number
                    v-model="scoreForm.score"
                    :min="0"
                    :max="100"
                    :precision="2"
                    placeholder="请输入成绩分数"
                    style="width: 100%"
                ></el-input-number>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="成绩等级" prop="gradeLevel">
                <el-select v-model="scoreForm.gradeLevel" placeholder="请选择成绩等级" style="width: 100%">
                  <el-option label="A+" value="A+"></el-option>
                  <el-option label="A" value="A"></el-option>
                  <el-option label="A-" value="A-"></el-option>
                  <el-option label="B+" value="B+"></el-option>
                  <el-option label="B" value="B"></el-option>
                  <el-option label="B-" value="B-"></el-option>
                  <el-option label="C+" value="C+"></el-option>
                  <el-option label="C" value="C"></el-option>
                  <el-option label="C-" value="C-"></el-option>
                  <el-option label="D" value="D"></el-option>
                  <el-option label="F" value="F"></el-option>
                </el-select>
              </el-form-item>
            </el-col>
          </el-row>

          <el-row :gutter="20">
            <el-col :span="12">
              <el-form-item label="考核方式" prop="assessmentType">
                <el-radio-group v-model="scoreForm.assessmentType">
                  <el-radio :label="1">考试</el-radio>
                  <el-radio :label="2">考查</el-radio>
                </el-radio-group>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="状态" prop="status">
                <el-select v-model="scoreForm.status" placeholder="请选择状态" style="width: 100%">
                  <el-option label="正常" :value="1"></el-option>
                  <el-option label="补考" :value="2"></el-option>
                  <el-option label="重修" :value="3"></el-option>
                </el-select>
              </el-form-item>
            </el-col>
          </el-row>

          <el-form-item label="学期" prop="semester">
            <el-input v-model="scoreForm.semester" placeholder="请输入学期，如：2023-2024-1"></el-input>
          </el-form-item>

          <el-form-item>
            <el-button type="primary" @click="submitScoreForm" :loading="submitLoading">保存成绩</el-button>
            <el-button @click="resetForm">重置</el-button>
          </el-form-item>
        </el-form>

        <!-- 未选择提示 -->
        <div v-else class="empty-prompt">
          <el-empty description="请从左侧选择课程和学生">
            <el-button type="primary" @click="loadTreeData">刷新数据</el-button>
          </el-empty>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import {onMounted, reactive, ref, watch} from 'vue'
import {ElMessage} from 'element-plus'
import {Search} from '@element-plus/icons-vue'
import {
  addGradeService,
  getCourseStudentTreeService,
  getGradeByCourseAndStudentService,
  updateGradeService
} from '@/api/score.js'

// 数据相关
const courseStudentTreeData = ref([])
const currentCourse = ref(null)
const currentStudent = ref(null)
const currentSemester = ref(new Date().getFullYear() + '-' + (new Date().getFullYear() + 1) + '-1')

// 树相关
const treeProps = {
  children: 'children',
  label: 'label'
}
const searchCourse = ref('')
const courseTreeRef = ref()
const asideRef = ref()
const asideWidth = ref('250px')
const isResizing = ref(false)
const startX = ref(0)
const startWidth = ref(0)
// 新增：记录当前展开的节点
const expandedNodeId = ref(null)

// 表单相关
const scoreFormRef = ref()
const submitLoading = ref(false)

// 表单数据
const scoreForm = reactive({
  score: null,
  gradeLevel: '',
  assessmentType: 1,
  status: 1,
  semester: currentSemester.value
})

// 表单校验规则
const scoreRules = {
  score: [
    {required: true, message: '请输入成绩分数', trigger: 'blur'},
    {type: 'number', min: 0, max: 100, message: '成绩应在0-100之间', trigger: 'blur'}
  ],
  gradeLevel: [
    {required: true, message: '请选择成绩等级', trigger: 'change'}
  ],
  assessmentType: [
    {required: true, message: '请选择考核方式', trigger: 'change'}
  ],
  status: [
    {required: true, message: '请选择状态', trigger: 'change'}
  ],
  semester: [
    {required: true, message: '请输入学期', trigger: 'blur'}
  ]
}

// 加载树形数据
const loadTreeData = async () => {
  try {
    const res = await getCourseStudentTreeService()

    if (res.data) {
      // 转换数据格式以适应树形控件
      courseStudentTreeData.value = res.data.map(course => ({
        id: 'course_' + course.courseId,
        label: course.courseName,
        courseId: course.courseId,
        courseName: course.courseName,
        children: course.children.map(student => ({
          id: 'student_' + student.studentId + '_' + course.courseId, // 使用 studentId + courseId 作为唯一标识
          label: student.studentName,
          studentId: student.studentId,
          studentName: student.studentName,
          studentNo: student.studentNo  // 添加studentNo字段
        }))
      }))
    }
  } catch (error) {
    console.error('加载课程学生数据失败:', error)
    ElMessage.error('加载数据失败')
  }
}

// 处理节点点击
const handleNodeClick = async (data) => {
  // 如果点击的是课程节点
  if (data.courseId) {
    currentCourse.value = {
      courseId: data.courseId,
      courseName: data.courseName
    }
    // 清空学生信息
    currentStudent.value = null
    return
  }

  // 如果点击的是学生节点
  if (data.studentId) {
    currentStudent.value = {
      studentId: data.studentId,
      studentName: data.studentName,
      studentNo: data.studentNo // 移除 || ''，确保正确获取学号
    }

    // 获取该学生该课程的成绩信息
    if (currentCourse.value) {
      await loadStudentGrade()
    }
  }
}

// 新增：处理节点展开事件
const handleNodeExpand = (data, node) => {
  // 如果是课程节点，需要特殊处理
  if (data.courseId) {
    // 收起所有其他课程节点
    courseStudentTreeData.value.forEach(course => {
      if (course.id !== data.id) {
        const courseNode = courseTreeRef.value.getNode(course.id);
        if (courseNode) {
          courseNode.expanded = false;
        }
      }
    });
  }
  // 如果是学生节点，只收起其他课程的展开状态
  else if (data.studentId) {
    // 找到当前学生所在的课程
    const currentCourseNode = courseTreeRef.value.getNode(data.id.split('_')[0]);
    if (currentCourseNode) {
      // 收起其他课程的展开状态
      courseStudentTreeData.value.forEach(course => {
        if (course.id !== currentCourseNode.data.id) {
          const courseNode = courseTreeRef.value.getNode(course.id);
          if (courseNode) {
            courseNode.expanded = false;
          }
        }
      });
    }
  }

  // 记录当前展开的节点
  expandedNodeId.value = data.id;
}

// 加载学生成绩信息
const loadStudentGrade = async () => {
  try {
    const res = await getGradeByCourseAndStudentService(
        currentCourse.value.courseId,
        currentStudent.value.studentId
    )

    if (res.data) {
      // 填充表单数据
      scoreForm.score = res.data.score
      scoreForm.gradeLevel = res.data.gradeLevel
      scoreForm.assessmentType = res.data.assessmentType
      scoreForm.status = res.data.status
      scoreForm.semester = res.data.semester
    } else {
      // 重置表单
      resetForm()
    }
  } catch (error) {
    console.error('加载学生成绩失败:', error)
    ElMessage.error('加载学生成绩失败')
    resetForm()
  }
}

// 树节点过滤方法
const filterNode = (value, data) => {
  if (!value) return true
  return data.label.includes(value)
}

// 处理课程搜索
const filterCourse = () => {
  // 实际过滤已经在watch中处理
}

// 开始拖拽
const startResize = (e) => {
  isResizing.value = true
  startX.value = e.clientX
  startWidth.value = parseInt(asideWidth.value) || 250
  document.addEventListener('mousemove', resize)
  document.addEventListener('mouseup', stopResize)
}

// 拖拽中
const resize = (e) => {
  if (!isResizing.value) return
  const diff = e.clientX - startX.value
  const newWidth = startWidth.value + diff
  if (newWidth >= 150 && newWidth <= 400) {
    asideWidth.value = `${newWidth}px`
  }
}

// 停止拖拽
const stopResize = () => {
  isResizing.value = false
  document.removeEventListener('mousemove', resize)
  document.removeEventListener('mouseup', stopResize)
}

// 提交成绩表单
const submitScoreForm = () => {
  scoreFormRef.value.validate(async (valid) => {
    if (valid) {
      try {
        submitLoading.value = true

        const requestData = {
          courseId: currentCourse.value.courseId,
          courseName: currentCourse.value.courseName,
          studentId: currentStudent.value.studentId,
          studentName: currentStudent.value.studentName,
          studentNo: currentStudent.value.studentNo,
          score: scoreForm.score,
          gradeLevel: scoreForm.gradeLevel,
          assessmentType: scoreForm.assessmentType,
          status: scoreForm.status,
          semester: scoreForm.semester
        }

        // 调用新增成绩的API
        await addGradeService(requestData)

        ElMessage.success('成绩新增成功')
      } catch (error) {
        console.error('新增成绩失败:', error)
      } finally {
        submitLoading.value = false
      }
    }
  })
}

// 重置表单
const resetForm = () => {
  scoreForm.score = null
  scoreForm.gradeLevel = ''
  scoreForm.assessmentType = 1
  scoreForm.status = 1
  scoreForm.semester = currentSemester.value
}

// 根据分数自动计算等级
const calculateGradeLevel = (score) => {
  if (score >= 95) return 'A+'
  if (score >= 90) return 'A'
  if (score >= 85) return 'A-'
  if (score >= 80) return 'B+'
  if (score >= 75) return 'B'
  if (score >= 70) return 'B-'
  if (score >= 65) return 'C+'
  if (score >= 60) return 'C'
  if (score >= 55) return 'C-'
  if (score >= 50) return 'D'
  return 'F'
}

// 监听分数变化，自动更新等级
watch(() => scoreForm.score, (newScore) => {
  if (newScore !== null && newScore !== undefined) {
    scoreForm.gradeLevel = calculateGradeLevel(newScore)
  }
})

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
.score-management {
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
      background-color: white;
      padding: 20px;
      border-radius: 4px;
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);

      .course-info, .student-info {
        margin-bottom: 20px;
      }

      .score-form {
        margin-top: 20px;
      }

      .empty-prompt {
        flex: 1;
        display: flex;
        flex-direction: column;
        justify-content: center;
        align-items: center;
      }
    }
  }
}

// === 树形控件样式优化 ===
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
