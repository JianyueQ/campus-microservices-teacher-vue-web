<template>
  <div class="grade-analysis">
    <el-row :gutter="20">
      <!-- 左侧树形菜单 -->
      <el-col :span="6">
        <el-card class="tree-card">
          <template #header>
            <div class="card-header">
              <span>课程与学生列表</span>
            </div>
          </template>
          <div class="tree-container">
            <el-input
                v-model="searchCourse"
                placeholder="请输入课程或学生姓名"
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
                @node-click="handleNodeClick"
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
              <span>成绩分析</span>
              <el-button
                  type="primary"
                  :icon="Refresh"
                  circle
                  @click="refreshData"
                  style="float: right;"
                  :disabled="!selectedCourseId"
              >
              </el-button>
            </div>
          </template>

          <div v-if="!selectedCourseId" class="no-course-selected">
            <el-empty description="请先选择课程"/>
          </div>

          <div v-else>
            <!-- 统计卡片 -->
            <el-row :gutter="20" class="stat-cards">
              <el-col :span="6">
                <el-card class="stat-item" shadow="hover">
                  <div class="stat-content">
                    <div class="stat-number">{{ statistics.averageScore }}</div>
                    <div class="stat-label">平均分</div>
                  </div>
                </el-card>
              </el-col>
              <el-col :span="6">
                <el-card class="stat-item excellent" shadow="hover">
                  <div class="stat-content">
                    <div class="stat-number">{{ statistics.excellentCount }}</div>
                    <div class="stat-label">优秀(90+)</div>
                  </div>
                </el-card>
              </el-col>
              <el-col :span="6">
                <el-card class="stat-item good" shadow="hover">
                  <div class="stat-content">
                    <div class="stat-number">{{ statistics.goodCount }}</div>
                    <div class="stat-label">良好(80-89)</div>
                  </div>
                </el-card>
              </el-col>
              <el-col :span="6">
                <el-card class="stat-item pass" shadow="hover">
                  <div class="stat-content">
                    <div class="stat-number">{{ statistics.passCount }}</div>
                    <div class="stat-label">及格(60-79)</div>
                  </div>
                </el-card>
              </el-col>
            </el-row>

            <!-- 图表展示 -->
<!--            <el-row :gutter="20" class="chart-row">-->
<!--              <el-col :span="12">-->
<!--                <el-card class="chart-card" shadow="never">-->
<!--                  <template #header>-->
<!--                    <div class="card-header">-->
<!--                      <span>平均分仪表盘</span>-->
<!--                    </div>-->
<!--                  </template>-->
<!--                  <div ref="gaugeChartRef" class="chart-container"></div>-->
<!--                </el-card>-->
<!--              </el-col>-->
<!--              <el-col :span="12">-->
<!--                <el-card class="chart-card" shadow="never">-->
<!--                  <template #header>-->
<!--                    <div class="card-header">-->
<!--                      <span>成绩分布</span>-->
<!--                    </div>-->
<!--                  </template>-->
<!--                  <div ref="barChartRef" class="chart-container"></div>-->
<!--                </el-card>-->
<!--              </el-col>-->
<!--            </el-row>-->

            <!-- 学生排行榜 -->
            <el-row :gutter="20" class="rank-row" v-if="selectedCourseId && !isStudentSelected">
              <el-col :span="12">
                <el-card class="rank-card" shadow="never">
                  <template #header>
                    <div class="card-header">
                      <span>成绩排行榜（前10名）</span>
                    </div>
                  </template>
                  <div class="rank-list">
                    <el-table :data="topStudents" style="width: 100%" max-height="300">
                      <el-table-column prop="ranking" label="排名" width="60"/>
                      <el-table-column prop="studentName" label="学生姓名"/>
                      <el-table-column prop="studentNo" label="学号"/>
                      <el-table-column prop="score" label="成绩"/>
                    </el-table>
                  </div>
                </el-card>
              </el-col>
              <el-col :span="12">
                <el-card class="rank-card" shadow="never">
                  <template #header>
                    <div class="card-header">
                      <span>需要关注的学生</span>
                    </div>
                  </template>
                  <div class="rank-list">
                    <el-table :data="atRiskStudents" style="width: 100%" max-height="300">
                      <el-table-column prop="studentName" label="学生姓名"/>
                      <el-table-column prop="studentNo" label="学号"/>
                      <el-table-column prop="score" label="成绩"/>
                    </el-table>
                  </div>
                </el-card>
              </el-col>
            </el-row>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import {onMounted, onUnmounted, ref, nextTick} from 'vue'
import {Refresh, Search} from '@element-plus/icons-vue'
import * as echarts from 'echarts'
import {
  getAtRiskStudentsService,
  getCourseStudentTreeService,
  getGradeStatisticsService,
  getTopStudentsService
} from '@/api/dataAnalysis.js'

// 课程相关数据
const courseData = ref([])
const searchCourse = ref('')
const selectedCourseId = ref(null)
const courseTreeRef = ref(null)
const isStudentSelected = ref(false)

// 图表引用
const gaugeChartRef = ref(null)
const barChartRef = ref(null)
let gaugeChart = null
let barChart = null

// 树形控件配置
const courseProps = {
  children: 'children',
  label: 'name'
}

// 统计数据
const statistics = ref({
  averageScore: 0,
  excellentCount: 0,
  goodCount: 0,
  passCount: 0,
  failCount: 0
})

// 学生列表数据
const topStudents = ref([])
const atRiskStudents = ref([])

// 获取课程列表
const loadTreeData = async () => {
  try {
    const res = await getCourseStudentTreeService()
    if (res.data) {
      courseData.value = res.data.map(course => ({
        id: course.courseId,
        name: course.courseName,
        type: 'course'

      }))
    }
  } catch (error) {
    console.error('加载课程数据失败:', error)
  }
}

// 处理树节点点击
const handleNodeClick = async (data) => {
  if (data.type === 'course') {
    selectedCourseId.value = data.id
    isStudentSelected.value = false
    await fetchData()
  }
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
    const res = await getGradeStatisticsService(selectedCourseId.value)
    if (res.data) {
      statistics.value = {
        averageScore: res.data.averageScore ? res.data.averageScore.toFixed(1) : 0,
        excellentCount: res.data.excellentCount || 0,
        goodCount: res.data.goodCount || 0,
        passCount: res.data.passCount || 0,
        failCount: res.data.failCount || 0
      }
    }
  } catch (error) {
    console.error('获取成绩统计数据失败:', error)
  }
}

// 获取成绩排行榜
const fetchTopStudents = async () => {
  try {
    const res = await getTopStudentsService(selectedCourseId.value)
    if (res.data) {
      topStudents.value = res.data.map((student, index) => ({
        ...student,
        ranking: index + 1
      }))
    }
  } catch (error) {
    console.error('获取成绩排行榜失败:', error)
  }
}

// 获取需要关注的学生
const fetchAtRiskStudents = async () => {
  try {
    const res = await getAtRiskStudentsService(selectedCourseId.value)
    if (res.data) {
      atRiskStudents.value = res.data
    }
  } catch (error) {
    console.error('获取需要关注的学生列表失败:', error)
  }
}

// 初始化图表
const initCharts = () => {
  if (gaugeChartRef.value) {
    gaugeChart = echarts.init(gaugeChartRef.value)
  }
  if (barChartRef.value) {
    barChart = echarts.init(barChartRef.value)
  }
}

// 更新图表
const updateCharts = () => {
  // 更新仪表盘图表
  if (gaugeChart) {
    const gaugeOption = {
      tooltip: {
        formatter: '{a} <br/>{b} : {c}'
      },
      series: [
        {
          name: '平均分',
          type: 'gauge',
          detail: {
            formatter: '{value}',
            fontSize: 20
          },
          data: [
            {
              value: parseFloat(statistics.value.averageScore) || 0,
              name: '平均分'
            }
          ],
          min: 0,
          max: 100,
          splitNumber: 10,
          axisLine: {
            lineStyle: {
              width: 10
            }
          },
          axisTick: {
            length: 10
          },
          splitLine: {
            length: 15
          }
        }
      ]
    }
    gaugeChart.setOption(gaugeOption, true)
  }

  // 更新柱状图
  if (barChart) {
    const barOption = {
      tooltip: {},
      xAxis: {
        type: 'category',
        data: ['优秀(90+)', '良好(80-89)', '及格(60-79)', '不及格(0-59)']
      },
      yAxis: {
        type: 'value'
      },
      series: [
        {
          name: '人数',
          type: 'bar',
          data: [
            statistics.value.excellentCount,
            statistics.value.goodCount,
            statistics.value.passCount,
            statistics.value.failCount
          ],
          itemStyle: {
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                {
                  offset: 0,
                  color: '#5cb87a'
                },
                {
                  offset: 1,
                  color: '#1976d2'
                }
              ]
            }
          }
        }
      ]
    }
    barChart.setOption(barOption, true)
  }
}

// 获取所有数据
const fetchData = async () => {
  if (!selectedCourseId.value) return

  await Promise.all([
    fetchStatistics(),
    fetchTopStudents(),
    fetchAtRiskStudents()
  ])

  // 等待DOM更新后更新图表
  await nextTick()
  updateCharts()
}

// 刷新数据
const refreshData = () => {
  fetchData()
}

// 窗口大小改变时重置图表大小
const resizeCharts = () => {
  if (gaugeChart) {
    gaugeChart.resize()
  }
  if (barChart) {
    barChart.resize()
  }
}

// 组件挂载时初始化
onMounted(() => {
  loadTreeData()
  initCharts()
  window.addEventListener('resize', resizeCharts)
})

// 组件卸载时清理事件监听器
onUnmounted(() => {
  window.removeEventListener('resize', resizeCharts)
  if (gaugeChart) {
    gaugeChart.dispose()
  }
  if (barChart) {
    barChart.dispose()
  }
})
</script>

<style scoped lang="scss">
.grade-analysis {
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

  &.excellent {
    background-color: #e6f4ea;
    border-left: 4px solid #5cb87a;
  }

  &.good {
    background-color: #e3f2fd;
    border-left: 4px solid #1976d2;
  }

  &.pass {
    background-color: #fdf5e9;
    border-left: 4px solid #f0ad4e;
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
