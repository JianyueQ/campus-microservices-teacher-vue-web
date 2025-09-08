<template>
  <div class="attendance-statistics">
    <el-row :gutter="20">
      <!-- 左侧树形菜单 -->
      <el-col :span="6">
        <el-card class="tree-card">
          <template #header>
            <div class="card-header">
              <span>课程列表</span>
            </div>
          </template>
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
        </el-card>
      </el-col>

      <!-- 右侧统计内容 -->
      <el-col :span="18">
        <el-card class="stat-card">
          <template #header>
            <div class="card-header">
              <span>考勤统计</span>
            </div>
          </template>

          <!-- 统计卡片 -->
          <el-row :gutter="20" class="stat-cards">
            <el-col :span="6">
              <el-card class="stat-item" shadow="hover">
                <div class="stat-content">
                  <div class="stat-number">{{ statistics.signedCount }}</div>
                  <div class="stat-label">已签到</div>
                </div>
              </el-card>
            </el-col>
            <el-col :span="6">
              <el-card class="stat-item late" shadow="hover">
                <div class="stat-content">
                  <div class="stat-number">{{ statistics.lateCount }}</div>
                  <div class="stat-label">迟到</div>
                </div>
              </el-card>
            </el-col>
            <el-col :span="6">
              <el-card class="stat-item absent" shadow="hover">
                <div class="stat-content">
                  <div class="stat-number">{{ statistics.absentCount }}</div>
                  <div class="stat-label">未签到</div>
                </div>
              </el-card>
            </el-col>
            <el-col :span="6">
              <el-card class="stat-item leave" shadow="hover">
                <div class="stat-content">
                  <div class="stat-number">{{ statistics.leaveCount }}</div>
                  <div class="stat-label">请假</div>
                </div>
              </el-card>
            </el-col>
          </el-row>

          <!-- 图表区域 -->
          <el-row :gutter="20" class="chart-row">
            <el-col :span="12">
              <el-card class="chart-card" shadow="never">
                <div ref="barChartRef" class="chart-container"></div>
              </el-card>
            </el-col>
            <el-col :span="12">
              <el-card class="chart-card" shadow="never">
                <div ref="pieChartRef" class="chart-container"></div>
              </el-card>
            </el-col>
          </el-row>

          <!-- 学生排行榜 -->
          <el-row :gutter="20" class="rank-row">
            <el-col :span="8">
              <el-card class="rank-card" shadow="never">
                <template #header>
                  <div class="card-header">
                    <span>迟到排行榜</span>
                  </div>
                </template>
                <div class="rank-list">
                  <el-table :data="lateStudents" style="width: 100%" max-height="300">
                    <el-table-column prop="studentName" label="学生姓名"/>
                    <el-table-column prop="count" label="迟到次数"/>
                  </el-table>
                </div>
              </el-card>
            </el-col>
            <el-col :span="8">
              <el-card class="rank-card" shadow="never">
                <template #header>
                  <div class="card-header">
                    <span>未签到排行榜</span>
                  </div>
                </template>
                <div class="rank-list">
                  <el-table :data="absentStudents" style="width: 100%" max-height="300">
                    <el-table-column prop="studentName" label="学生姓名"/>
                    <el-table-column prop="count" label="未签到次数"/>
                  </el-table>
                </div>
              </el-card>
            </el-col>
            <el-col :span="8">
              <el-card class="rank-card" shadow="never">
                <template #header>
                  <div class="card-header">
                    <span>请假排行榜</span>
                  </div>
                </template>
                <div class="rank-list">
                  <el-table :data="leaveStudents" style="width: 100%" max-height="300">
                    <el-table-column prop="studentName" label="学生姓名"/>
                    <el-table-column prop="count" label="请假次数"/>
                  </el-table>
                </div>
              </el-card>
            </el-col>
          </el-row>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import {onMounted, onUnmounted, ref} from 'vue'
import * as echarts from 'echarts'
import {Search} from '@element-plus/icons-vue'
import {
  getAbsentStudentsService,
  getAttendanceStatisticsService,
  getCourseListService,
  getLateStudentsService,
  getLeaveStudentsService
} from '@/api/attendance.js'

// 课程相关数据
const courseData = ref([])
const searchCourse = ref('')
const selectedCourseId = ref(null)
const courseTreeRef = ref(null)

// 树形控件配置
const courseProps = {
  children: 'children',
  label: 'name'
}

// 统计数据
const statistics = ref({
  signedCount: 0,
  lateCount: 0,
  absentCount: 0,
  leaveCount: 0
})

// 学生列表数据
const lateStudents = ref([])
const absentStudents = ref([])
const leaveStudents = ref([])

// 图表引用
const barChartRef = ref()
const pieChartRef = ref()
let barChart = null
let pieChart = null

// 获取课程列表
const loadTreeData = async () => {
  try {
    const res = await getCourseListService()
    if (res.data) {
      courseData.value = res.data.map(course => ({
        id: course.id,
        name: course.name,
        children: []
      }))
    }
  } catch (error) {
    console.error('加载课程数据失败:', error)
  }
}

// 处理课程树节点点击
const handleCourseClick = async (data) => {
  selectedCourseId.value = data.id
  await fetchData()
}

// 树节点过滤方法
const filterNode = (value, data) => {
  if (!value) return true
  return data.name.includes(value)
}

// 处理课程搜索
const filterCourse = () => {
  courseTreeRef.value.filter(searchCourse.value)
}

// 获取统计数据
const fetchStatistics = async () => {
  try {
    const res = await getAttendanceStatisticsService(selectedCourseId.value)
    if (res.data) {
      statistics.value = {
        signedCount: res.data.signedCount || 0,
        lateCount: res.data.lateCount || 0,
        absentCount: res.data.absentCount || 0,
        leaveCount: res.data.leaveCount || 0
      }
      // 更新图表
      updateCharts()
    }
  } catch (error) {
    console.error('获取考勤统计数据失败:', error)
  }
}

// 获取迟到学生列表
const fetchLateStudents = async () => {
  try {
    const res = await getLateStudentsService(selectedCourseId.value)
    if (res.data) {
      lateStudents.value = res.data
    }
  } catch (error) {
    console.error('获取迟到学生列表失败:', error)
  }
}

// 获取未签到学生列表
const fetchAbsentStudents = async () => {
  try {
    const res = await getAbsentStudentsService(selectedCourseId.value)
    if (res.data) {
      absentStudents.value = res.data
    }
  } catch (error) {
    console.error('获取未签到学生列表失败:', error)
  }
}

// 获取请假学生列表
const fetchLeaveStudents = async () => {
  try {
    const res = await getLeaveStudentsService(selectedCourseId.value)
    if (res.data) {
      leaveStudents.value = res.data
    }
  } catch (error) {
    console.error('获取请假学生列表失败:', error)
  }
}

// 初始化柱状图
const initBarChart = () => {
  if (barChartRef.value) {
    barChart = echarts.init(barChartRef.value)
    updateBarChart()
  }
}

// 初始化饼图
const initPieChart = () => {
  if (pieChartRef.value) {
    pieChart = echarts.init(pieChartRef.value)
    updatePieChart()
  }
}

// 更新柱状图
const updateBarChart = () => {
  if (!barChart) return

  const option = {
    title: {
      text: '考勤统计柱状图'
    },
    tooltip: {},
    xAxis: {
      type: 'category',
      data: ['已签到', '迟到', '未签到', '请假']
    },
    yAxis: {
      type: 'value'
    },
    series: [
      {
        name: '人数',
        type: 'bar',
        data: [
          statistics.value.signedCount,
          statistics.value.lateCount,
          statistics.value.absentCount,
          statistics.value.leaveCount
        ],
        itemStyle: {
          color: (params) => {
            const colors = ['#5cb87a', '#f0ad4e', '#d9534f', '#5bc0de']
            return colors[params.dataIndex]
          }
        }
      }
    ]
  }

  barChart.setOption(option)
}

// 更新饼图
const updatePieChart = () => {
  if (!pieChart) return

  const option = {
    title: {
      text: '考勤统计饼图'
    },
    tooltip: {
      trigger: 'item'
    },
    legend: {
      top: 'bottom'
    },
    series: [
      {
        name: '考勤统计',
        type: 'pie',
        radius: ['40%', '70%'],
        avoidLabelOverlap: false,
        itemStyle: {
          borderRadius: 10,
          borderColor: '#fff',
          borderWidth: 2
        },
        label: {
          show: false,
          position: 'center'
        },
        emphasis: {
          label: {
            show: true,
            fontSize: 20,
            fontWeight: 'bold'
          }
        },
        labelLine: {
          show: false
        },
        data: [
          {value: statistics.value.signedCount, name: '已签到'},
          {value: statistics.value.lateCount, name: '迟到'},
          {value: statistics.value.absentCount, name: '未签到'},
          {value: statistics.value.leaveCount, name: '请假'}
        ]
      }
    ]
  }

  pieChart.setOption(option)
}

// 更新所有图表
const updateCharts = () => {
  updateBarChart()
  updatePieChart()
}

// 初始化所有图表
const initCharts = () => {
  initBarChart()
  initPieChart()
}

// 窗口大小改变时重置图表大小
const resizeCharts = () => {
  if (barChart) {
    barChart.resize()
  }
  if (pieChart) {
    pieChart.resize()
  }
}

// 获取所有数据
const fetchData = async () => {
  if (!selectedCourseId.value) return

  await Promise.all([
    fetchStatistics(),
    fetchLateStudents(),
    fetchAbsentStudents(),
    fetchLeaveStudents()
  ])
}

// 刷新数据
const refreshData = () => {
  fetchData()
}

// 组件挂载时初始化
onMounted(() => {
  loadTreeData()
  initCharts()

  // 监听窗口大小变化
  window.addEventListener('resize', resizeCharts)
})

// 组件卸载时清理事件监听器
onUnmounted(() => {
  window.removeEventListener('resize', resizeCharts)
})
</script>

<style scoped lang="scss">
.attendance-statistics {
  padding: 20px;
  background-color: #f5f5f5;
  min-height: calc(100vh - 120px);
}

.tree-card {
  height: calc(100vh - 160px);

  .tree-container {
    height: calc(100% - 60px);
    overflow-y: auto;
  }
}

.stat-card {
  width: 100%;
  height: calc(100vh - 160px);
  overflow-y: auto;
}

.card-header {
  font-weight: bold;
  font-size: 18px;
}

.no-course-selected {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 300px;
}

.stat-cards {
  margin-bottom: 20px;
}

.stat-item {
  text-align: center;
  background-color: #eef9f0;
  border-left: 4px solid #5cb87a;

  &.late {
    background-color: #fdf5e9;
    border-left: 4px solid #f0ad4e;
  }

  &.absent {
    background-color: #fceaea;
    border-left: 4px solid #d9534f;
  }

  &.leave {
    background-color: #eaf7fb;
    border-left: 4px solid #5bc0de;
  }

  .stat-content {
    padding: 20px 0;
  }

  .stat-number {
    font-size: 32px;
    font-weight: bold;
    margin-bottom: 10px;
  }

  .stat-label {
    font-size: 16px;
    color: #666;
  }
}

.chart-row {
  margin-bottom: 20px;
}

.chart-card {
  height: 400px;
}

.chart-container {
  width: 100%;
  height: 350px;
}

.rank-row {
  .rank-card {
    height: 400px;
  }

  .card-header {
    font-size: 16px;
  }

  .rank-list {
    height: 320px;
  }
}

@media (max-width: 768px) {
  .stat-cards {
    .el-col {
      margin-bottom: 10px;
    }
  }

  .chart-row,
  .rank-row {
    .el-col {
      margin-bottom: 10px;
    }
  }
}
</style>
