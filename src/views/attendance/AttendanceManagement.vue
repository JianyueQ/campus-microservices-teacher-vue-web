<template>
  <div class="attendance-management">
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
    <el-main ref="mainRef">
      <el-row :gutter="10" class="mb8">
        <el-col :span="1.5" v-show="showSearch">
          <el-button type="primary" :icon="Plus" @click="showInitiateDialog">发起考勤</el-button>
        </el-col>
        <el-col :span="1.5" :offset="22">
          <el-tooltip content="刷新" placement="top">
            <el-button :icon="Refresh" circle @click="refreshData"></el-button>
          </el-tooltip>
        </el-col>
        <el-col :span="1.5">
          <el-tooltip :content="showSearch ? '隐藏' : '显示'" placement="top">
            <el-button :icon="Search" circle @click="toggleSearch"></el-button>
          </el-tooltip>
        </el-col>
      </el-row>

      <!-- 数据表格区域 -->
      <el-tabs v-model="activeTab" @tab-change="handleTabChange">
        <el-tab-pane label="进行中的考勤" name="ongoing">
          <el-table v-loading="loading" :data="ongoingAttendanceData" ref="ongoingTableRef">
            <el-table-column label="序号" align="center" type="index" width="60"/>
            <el-table-column label="课程名称" align="center" prop="courseName"/>
            <el-table-column label="教师姓名" align="center" prop="teacherName"/>
            <el-table-column label="考勤类型" align="center" prop="attendanceType">
              <template #default="scope">
                <el-tag v-if="scope.row.attendanceType === 1">普通考勤</el-tag>
                <el-tag v-else-if="scope.row.attendanceType === 2" type="warning">请假</el-tag>
                <el-tag v-else-if="scope.row.attendanceType === 3" type="success">补签</el-tag>
                <span v-else>未知</span>
              </template>
            </el-table-column>
            <el-table-column label="签到方式" align="center" prop="signInType">
              <template #default="scope">
                <el-tag v-if="scope.row.signInType === 1">位置签到</el-tag>
                <el-tag v-else-if="scope.row.signInType === 3" type="success">密码签到</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="剩余时间" align="center" prop="remainingTime">
              <template #default="scope">
                <el-tag :type="getRemainingTimeTagType(scope.row)">
                  {{ formatRemainingTime(scope.row) }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" align="center" width="280">
              <template #default="scope">
                <el-button link type="primary" :icon="View" @click="handleEdit(scope.row.id)">查看签到情况</el-button>
                <el-button link type="danger" :icon="Delete" @click="endAttendance(scope.row.id)">结束考勤</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>
        <el-tab-pane label="历史考勤记录" name="history">
          <el-table v-loading="loading" :data="historyAttendanceData" ref="historyTableRef">
            <el-table-column label="序号" align="center" type="index" width="60"/>
            <el-table-column label="课程名称" align="center" prop="courseName"/>
            <el-table-column label="教师姓名" align="center" prop="teacherName"/>
            <el-table-column label="考勤类型" align="center" prop="attendanceType">
              <template #default="scope">
                <el-tag v-if="scope.row.attendanceType === 1">普通考勤</el-tag>
                <el-tag v-else-if="scope.row.attendanceType === 2" type="warning">请假</el-tag>
                <el-tag v-else-if="scope.row.attendanceType === 3" type="success">补签</el-tag>
                <span v-else>未知</span>
              </template>
            </el-table-column>
            <el-table-column label="签到方式" align="center" prop="signInType">
              <template #default="scope">
                <el-tag v-if="scope.row.signInType === 1">位置签到</el-tag>
                <el-tag v-else-if="scope.row.signInType === 3" type="success">密码签到</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="状态" align="center" prop="status">
              <template #default="scope">
                <el-tag v-if="scope.row.status === 1" type="success">进行中</el-tag>
                <el-tag v-else-if="scope.row.status === 2" type="danger">已结束</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" align="center" width="280">
              <template #default="scope">
                <el-button link type="primary" :icon="View" @click="handleEdit(scope.row.id)">查看签到情况</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>
      </el-tabs>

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

    <!-- 发起考勤对话框 -->
    <el-dialog v-model="initiateDialogVisible" title="发起考勤" width="600px" @close="handleInitiateDialogClose">
      <el-form :model="initiateForm" :rules="initiateRules" ref="initiateFormRef" label-width="120px">
        <el-form-item label="课程" prop="courseId">
          <el-input v-model="initiateForm.courseName" disabled></el-input>
        </el-form-item>
        <el-form-item label="考勤类型" prop="attendanceType">
          <el-select v-model="initiateForm.attendanceType" placeholder="请选择考勤类型" style="width: 100%">
            <el-option label="普通考勤" :value="1"></el-option>
            <el-option label="请假" :value="2"></el-option>
            <el-option label="补签" :value="3"></el-option>
          </el-select>
        </el-form-item>
        <el-form-item label="考勤期限(分钟)" prop="duration">
          <el-input-number v-model="initiateForm.duration" :min="1" :max="180" style="width: 100%"></el-input-number>
        </el-form-item>
        <el-form-item label="签到方式" prop="signInType">
          <el-radio-group v-model="initiateForm.signInType" class="sign-in-type-group">
            <el-radio :value="1">位置签到</el-radio>
            <el-radio :value="3">密码签到</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="位置签到" v-if="initiateForm.signInType === 1">
          <div id="mapContainer" style="width: 100%; height: 300px;"></div>
          <div style="margin-top: 10px;">
            <el-text v-if="position.latitude && position.longitude">
              当前位置: 经度 {{ position.longitude }}, 纬度 {{ position.latitude }}
            </el-text>
            <el-text v-else>正在获取位置信息...</el-text>
          </div>
        </el-form-item>
        <el-form-item label="密码签到" v-if="initiateForm.signInType === 3" prop="signInPassword">
          <el-input
              v-model="initiateForm.signInPassword"
              placeholder="请输入签到密码"
              show-password style="width: 100%; margin-bottom: 10px;">
          </el-input>
          <div class="number-keyboard">
            <div class="keyboard-row" v-for="(row, rowIndex) in numberKeys" :key="rowIndex">
              <el-button
                  v-for="num in row"
                  :key="num"
                  @click="appendPassword(num)"
                  class="number-button"
                  type="primary"
                  plain>
                {{ num }}
              </el-button>
            </div>
          </div>
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="initiateDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="submitInitiateForm">确定</el-button>
        </span>
      </template>
    </el-dialog>

    <!-- 查看签到情况对话框 -->
    <el-dialog v-model="recordDialogVisible" title="查看签到情况" style="width: 800px; height: 600px"
               @close="handleRecordDialogClose" class="attendance-record-dialog">
      <el-tabs v-model="recordActiveTab" @tab-change="handleRecordTabChange">
        <el-tab-pane label="已签到" name="signed">
          <div class="student-grid-container">
            <div v-if="signedStudents.length === 0" class="no-data">
              <el-empty description="暂无已签到学生"/>
            </div>
            <div v-else class="student-grid">
              <div v-for="student in signedStudents" :key="student.id" class="student-card">
                <el-avatar :src="student.avatar" size="large"></el-avatar>
                <div class="student-name">{{ student.studentName }}</div>
                <div class="student-status">
                  <el-tag :type="getStudentStatusType(student.status)">
                    {{ getStudentStatusText(student.status) }}
                  </el-tag>
                </div>
              </div>
            </div>
          </div>
        </el-tab-pane>
        <el-tab-pane label="未签到" name="unsigned">
          <div class="student-grid-container">
            <div v-if="unsignedStudents.length === 0" class="no-data">
              <el-empty description="暂无未签到学生"/>
            </div>
            <div v-else class="student-grid">
              <!--              <div v-for="student in unsignedStudents" :key="student.id" class="student-card" @mouseenter="showStatusOptions(student)" @mouseleave="hideStatusOptions">-->
              <!--                <el-avatar :src="student.avatar" size="large"></el-avatar>-->
              <!--                <div class="student-name">{{ student.studentName }}</div>-->
              <!--                <div class="student-status">-->
              <!--                  <el-tag type="danger">未签到</el-tag>-->
              <!--                </div>-->

              <!--                &lt;!&ndash; 状态选择下拉菜单 &ndash;&gt;-->
              <!--                <div v-if="student.showOptions" class="status-options-dropdown">-->
              <!--                  <div class="dropdown-item" @click="updateStudentStatus(student, 1)">-->
              <!--                    <el-tag type="success">已签到</el-tag>-->
              <!--                  </div>-->
              <!--                  <div class="dropdown-item" @click="updateStudentStatus(student, 2)">-->
              <!--                    <el-tag type="warning">迟到</el-tag>-->
              <!--                  </div>-->
              <!--                  <div class="dropdown-item" @click="updateStudentStatus(student, 4)">-->
              <!--                    <el-tag type="info">请假</el-tag>-->
              <!--                  </div>-->
              <!--                </div>-->
              <!--              </div>-->
              <!-- 未签到学生卡片 -->
              <div v-for="student in unsignedStudents" :key="student.id" class="student-card"
                   @mouseenter="showStatusOptions(student)" @mouseleave="hideStatusOptions">
                <el-avatar :src="student.avatar" size="large"></el-avatar>
                <div class="student-name">{{ student.studentName }}</div>
                <div class="student-status">
                  <el-tag type="danger">未签到</el-tag>
                </div>

                <!-- 状态选择下拉菜单 -->
                <div v-if="student.showOptions" class="status-options-dropdown">
                  <div class="dropdown-item" @click="updateStudentStatus(student, 1)">
                    <el-tag type="success">已签到</el-tag>
                  </div>
                  <div class="dropdown-item" @click="updateStudentStatus(student, 2)">
                    <el-tag type="warning">迟到</el-tag>
                  </div>
                  <div class="dropdown-item" @click="updateStudentStatus(student, 4)">
                    <el-tag type="info">请假</el-tag>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </el-tab-pane>
      </el-tabs>
    </el-dialog>
  </div>
</template>

<script setup>
import {nextTick, onMounted, onUnmounted, reactive, ref, watch} from 'vue'
import {Delete, Plus, Refresh, Search, View} from '@element-plus/icons-vue'
import {ElMessage, ElMessageBox} from "element-plus";
import {
  endAttendanceService,
  getAttendanceInitiateListService,
  getAttendanceRecordListService,
  getAttendanceRemainingTimeService,
  getCourseListService,
  initiateAttendanceService,
  updateStudentAttendanceStatusService
} from '@/api/attendance.js'
import {useUserInfoStore} from "@/stores/user.js";

// 当前激活的标签页
const activeTab = ref('ongoing')

// 课程数据
const courseData = ref([])

// 数字键盘数据
const numberKeys = ref([
  [1, 2, 3],
  [4, 5, 6],
  [7, 8, 9],
  [0]
])

// 获取学生状态类型（用于标签颜色）
const getStudentStatusType = (status) => {
  switch (status) {
    case 1:
      return 'success'  // 已签到
    case 2:
      return 'warning'  // 迟到
    case 3:
      return 'danger'   // 未签到
    case 4:
      return 'info'     // 请假
    default:
      return ''
  }
}

// 获取学生状态文本
const getStudentStatusText = (status) => {
  switch (status) {
    case 1:
      return '已签到'
    case 2:
      return '迟到'
    case 3:
      return '未签到'
    case 4:
      return '请假'
    default:
      return '未知'
  }
}

// 课程树配置
const courseProps = {
  children: 'children',
  label: 'name'
}

// 查询参数
const queryParams = reactive({
  courseId: null,
  studentNo: '',
  studentName: '',
  status: '',
  pageNum: 1,
  pageSize: 10
})

// 控制搜索区域显示/隐藏
const showSearch = ref(true)

// 表格相关数据
const loading = ref(false)
const ongoingAttendanceData = ref([])
const historyAttendanceData = ref([])
const total = ref(0)

// 发起考勤对话框
const initiateDialogVisible = ref(false)
const initiateForm = reactive({
  courseId: null,
  courseName: '',
  attendanceType: 1,
  duration: 1,
  longitude: null,  // 添加经度字段
  latitude: null,    // 添加纬度字段
  signInType: 1,
})

const position = reactive({
  longitude: null,
  latitude: null,
})


const mapInstance = ref(null)
const geolocationInstance = ref(null)

const initiateRules = {
  attendanceType: [{required: true, message: '请选择考勤类型', trigger: 'change'}],
  duration: [{required: true, message: '请输入考勤时间', trigger: 'blur'}],
  signInPassword: [
    {
      required: true,
      message: '请输入签到密码',
      trigger: 'blur'
    },
    {
      validator: (rule, value, callback) => {
        if (initiateForm.signInType === 3) {
          if (!value || value.length === 0) {
            callback(new Error('请输入签到密码'));
          } else if (value.length !== 6) {
            callback(new Error('密码必须为6位'));
          } else if (!/^\d{6}$/.test(value)) {
            callback(new Error('密码必须为6位数字'));
          } else {
            callback();
          }
        } else {
          callback();
        }
      },
      trigger: 'blur'
    }
  ]
}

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
const ongoingTableRef = ref(null)
const historyTableRef = ref(null)
const recordTableRef = ref(null)
const initiateFormRef = ref(null)
const queryFormRef = ref(null)

// 切换搜索区域显示状态
const toggleSearch = () => {
  showSearch.value = !showSearch.value;
};

// 处理课程树节点点击
const handleCourseClick = async (data) => {
  queryParams.courseId = data.id;
  initiateForm.courseId = data.id;
  initiateForm.courseName = data.name;

  queryParams.pageNum = 1;
  await loadData();
}

// 提交发起考勤表单
const submitInitiateForm = () => {
  initiateFormRef.value.validate(async (valid) => {
    if (valid) {
      try {
        // 根据签到方式准备请求数据
        const requestData = {
          courseId: initiateForm.courseId,
          attendanceType: initiateForm.attendanceType,
          duration: initiateForm.duration,
          signInType: initiateForm.signInType,
        };

        // 如果是位置签到，添加经纬度信息
        if (initiateForm.signInType === 1) {
          requestData.longitude = initiateForm.longitude;
          requestData.latitude = initiateForm.latitude;
          requestData.address = initiateForm.address;
        }

        // 如果是密码签到，添加密码信息
        if (initiateForm.signInType === 3) {
          requestData.signInPassword = initiateForm.signInPassword;
        }

        await initiateAttendanceService(requestData);
        ElMessage.success('考勤发起成功');
        initiateDialogVisible.value = false;
        await loadData();
      } catch (error) {
        console.error('发起考勤失败:', error);
      }
    }
  });
}

// 结束考勤
const endAttendance = (id) => {
  ElMessageBox.confirm('确定要结束本次考勤吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    try {
      await endAttendanceService(id);
      ElMessage.success('考勤已结束');
      await loadData();
    } catch (error) {
      console.error('结束考勤失败:', error);
    }
  }).catch(() => {
    // 用户取消操作
  });
}

// 处理标签页切换
const handleTabChange = () => {
  queryParams.pageNum = 1;
  loadData();
}

// 处理搜索
const handleQuery = () => {
  queryParams.pageNum = 1;
  loadData();
}

// 处理分页大小变化
const handleSizeChange = (val) => {
  queryParams.pageSize = val;
  loadData();
}

// 处理当前页变化
const handleCurrentChange = (val) => {
  queryParams.pageNum = val;
  loadData();
}

// 刷新数据
const refreshData = () => {
  loading.value = true;
  // loadTreeData();
  loadData();
}


// 加载数据
const loadData = async () => {
  if (!queryParams.courseId) {
    return;
  }
  try {
    loading.value = true;
    if (activeTab.value === 'ongoing') {
      // 加载进行中的考勤列表
      const res = await getAttendanceInitiateListService({
        courseId: queryParams.courseId,
        status: 1, // 进行中
        pageNum: queryParams.pageNum,
        pageSize: queryParams.pageSize
      });
      ongoingAttendanceData.value = res.data.records || [];
      total.value = res.data.total || 0;


      // 如果有进行中的考勤，启动定时器
      if (ongoingAttendanceData.value.length > 0) {

        startTimer();
        // 使用nextTick确保DOM更新后再启动考勤定时器
        await nextTick(() => {
          startCourseTimer();
        });
      } else {

        stopAllTimers();
      }
    } else if (activeTab.value === 'history') {
      // 加载历史考勤列表
      const res = await getAttendanceInitiateListService({
        courseId: queryParams.courseId,
        status: 2, // 已结束
        pageNum: queryParams.pageNum,
        pageSize: queryParams.pageSize
      });
      historyAttendanceData.value = res.data.records || [];
      total.value = res.data.total || 0;

      // 停止定时器
      stopAllTimers();
    }
  } catch (error) {
    console.error('加载考勤数据失败:', error);
  } finally {
    setTimeout(() => {
      loading.value = false;
    }, 500);
  }
}

// 树节点过滤方法
const filterNode = (value, data) => {
  if (!value) return true;
  return data.name.includes(value);
}

// 处理课程搜索
const filterCourse = () => {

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
        initiateForm.courseId = courseData.value[0].id;
        initiateForm.courseName = courseData.value[0].name;

        // 加载选中课程的考勤数据
        await loadData();
      }
    }
  } catch (error) {
    console.error('加载课程数据失败:', error);
  }
}

// 显示发起考勤对话框
const showInitiateDialog = () => {
  if (!queryParams.courseId) {
    ElMessage.warning('请先选择课程');
    return;
  }
  initiateDialogVisible.value = true;
  // 在下一次DOM更新后初始化地图
  nextTick(() => {
    initMap();
  });
}

// 初始化地图
const initMap = () => {
  // 确保在 signInType 为 1 (位置签到) 时才初始化地图
  if (initiateForm.signInType !== 1) return;

  // 使用 nextTick 确保 DOM 已更新
  nextTick(() => {
    // 清空容器
    const mapContainer = document.getElementById('mapContainer');
    if (!mapContainer) {
      console.warn('地图容器未找到');
      return;
    }

    // 先清理现有实例
    if (mapInstance.value) {
      try {
        if (geolocationInstance.value) {
          mapInstance.value.removeControl(geolocationInstance.value);
          geolocationInstance.value = null;
        }
        mapInstance.value.destroy();
      } catch (e) {
        console.warn('地图清理失败:', e);
      } finally {
        mapInstance.value = null;
      }
    }

    // 确保 DOM 完全准备好后再创建地图
    setTimeout(() => {
      try {
        // 检查AMap是否已加载
        if (typeof window.AMap === 'undefined') {
          ElMessage.error('地图加载失败，请检查网络连接或刷新页面重试');
          return;
        }

        // 创建地图实例，设置更精确的初始配置
        mapInstance.value = new AMap.Map('mapContainer', {
          zoom: 15,
          resizeEnable: true,
          // 启用高精度定位
          GeoLocation: true
        });

        // 添加定位控件，优化配置以提高精度
        AMap.plugin(['AMap.Geolocation'], () => {
          try {
            geolocationInstance.value = new AMap.Geolocation({
              enableHighAccuracy: true,         // 启用高精度定位
              timeout: 10000,                   // 增加超时时间以获得更准确的位置
              buttonPosition: 'RB',
              buttonOffset: new AMap.Pixel(10, 20),
              showButton: true,
              showMarker: true,
              showCircle: true,
              // 添加更多配置以提高定位准确性
              panToLocation: true,              // 定位成功后自动移动到定位点
              zoomToAccuracy: true,             // 定位成功后自动调整精度范围
              useNative: true,                  // 优先使用原生定位
              needAddress: true,
            });

            mapInstance.value.addControl(geolocationInstance.value);

            // 获取当前位置
            geolocationInstance.value.getCurrentPosition((status, result) => {
              if (status === 'complete') {
                position.longitude = result.position.lng;
                position.latitude = result.position.lat;
                // 同时更新表单数据
                initiateForm.longitude = result.position.lng;
                initiateForm.latitude = result.position.lat;
                // console.log(result)
                // 在地图上添加标记
                const marker = new AMap.Marker({
                  position: [result.position.lng, result.position.lat],
                  title: '我的位置'
                });
                mapInstance.value.add(marker);
                mapInstance.value.setCenter([result.position.lng, result.position.lat]);
              } else {
                // 根据错误类型显示不同的提示信息
                console.error('定位失败:', result);
              }
            });
          } catch (e) {
            console.error('定位控件初始化失败:', e);
          }
        });
      } catch (e) {
        console.error('地图初始化失败:', e);
      }
    }, 100);
  });
}


// 关闭发起考勤对话框
const handleInitiateDialogClose = () => {
  initiateFormRef.value?.resetFields();
  // 重置位置信息
  position.longitude = null;
  position.latitude = null;
  initiateForm.longitude = null;
  initiateForm.latitude = null;
  initiateForm.signInPassword = '';

  // 销毁地图实例
  if (geolocationInstance.value) {
    try {
      if (mapInstance.value) {
        mapInstance.value.removeControl(geolocationInstance.value);
      }
    } catch (e) {
      console.warn('定位控件移除失败:', e);
    } finally {
      geolocationInstance.value = null;
    }
  }

  if (mapInstance.value) {
    try {
      mapInstance.value.destroy();
    } catch (e) {
      console.warn('地图销毁失败:', e);
    } finally {
      mapInstance.value = null;
    }
  }
}
// 密码输入相关方法
const appendPassword = (num) => {
  if (!initiateForm.signInPassword) {
    initiateForm.signInPassword = '';
  }
  // 限制密码长度为6位
  if (initiateForm.signInPassword.length < 6) {
    initiateForm.signInPassword += num;
  }
}

const attendanceTimers = ref({}) // 存储每个考勤项的定时器
// 添加一个存储原始剩余时间的对象
const originalRemainingTimes = ref({})
const timer = ref(null) // 添加定时器引用
// 计算剩余时间的标签类型
const getRemainingTimeTagType = (row) => {
  // 如果没有remainingTime属性或者为null，则显示info色
  if (row.remainingTime === undefined || row.remainingTime === null) return 'info';
  // 如果是时间字符串格式 HH:MM:SS
  if (typeof row.remainingTime === 'string') {
    const timeParts = row.remainingTime.split(':');
    const totalSeconds = parseInt(timeParts[0]) * 3600 + parseInt(timeParts[1]) * 60 + parseInt(timeParts[2]);
    if (totalSeconds <= 0) return 'danger';
    if (totalSeconds < 300) return 'warning'; // 少于5分钟显示警告色
    return 'success';
  }

  // 如果是数字格式（秒数）
  if (row.remainingTime <= 0) return 'danger';
  if (row.remainingTime < 300) return 'warning'; // 少于5分钟显示警告色
  return 'success';
};

// 格式化剩余时间显示
const formatRemainingTime = (row) => {
  // 如果没有remainingTime属性或者为null，则显示计算中
  if (row.remainingTime === undefined || row.remainingTime === null) return '计算中...';

  // 如果是时间字符串格式 HH:MM:SS，直接返回
  if (typeof row.remainingTime === 'string') {
    // 检查是否为 "00:00:00" 格式
    if (row.remainingTime === "00:00:00") return '已结束';
    return row.remainingTime;
  }

  // 如果是数字格式（秒数），转换为 HH:MM:SS 格式
  const remainingSeconds = row.remainingTime;
  if (remainingSeconds <= 0) return '已结束';

  const hours = Math.floor(remainingSeconds / 3600);
  const minutes = Math.floor((remainingSeconds % 3600) / 60);
  const seconds = remainingSeconds % 60;
  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
};


// 获取课程剩余时间
const fetchCourseRemainingTime = async (courseId) => {
  try {
    const res = await getAttendanceRemainingTimeService(courseId);
    console.log('获取课程剩余时间成功，课程ID:', courseId, '完整响应:', res);
    if (res.data && res.data.remainingTime !== undefined) {
      // 解析服务器返回的时间字符串为秒数
      const timeParts = res.data.remainingTime.split(':');
      const totalSeconds = parseInt(timeParts[0]) * 3600 + parseInt(timeParts[1]) * 60 + parseInt(timeParts[2]);

      // 为所有进行中的考勤项设置原始剩余时间和开始时间
      ongoingAttendanceData.value.forEach(item => {
        // 保存原始剩余时间
        originalRemainingTimes.value[item.id] = {
          seconds: totalSeconds,
          fetchedAt: Date.now()
        };
        // 设置当前显示的剩余时间
        item.remainingTime = totalSeconds;
      });

      // 触发视图更新
      if (ongoingAttendanceData.value.length > 0) {
        ongoingAttendanceData.value = [...ongoingAttendanceData.value];
      }

      // 检查是否返回"00:00:00"
      if (res.data.remainingTime === "00:00:00") {
        // 初始化计数器
        if (!zeroCount.value[courseId]) {
          zeroCount.value[courseId] = 0;
        }
        zeroCount.value[courseId]++;

        // 如果连续返回"00:00:00"超过2次，则停止定时器
        if (zeroCount.value[courseId] >= 2) {
          if (attendanceTimers.value[courseId]) {
            clearInterval(attendanceTimers.value[courseId]);
            delete attendanceTimers.value[courseId];
            delete zeroCount.value[courseId];
            console.log(`课程ID ${courseId} 的定时器已停止，因为连续返回"00:00:00"超过2次`);
          }
        }
      } else {
        // 如果不是"00:00:00"，重置计数器
        zeroCount.value[courseId] = 0;
      }
    } else {
      console.log('响应中没有找到 remainingTime 字段');
    }
  } catch (error) {
    console.error('获取课程剩余时间失败，课程ID:', courseId, error);
  }
};

// 为当前课程启动定时器获取剩余时间
const zeroCount = ref({}) // 用于记录每个考勤ID返回"00:00:00"的次数
// 为当前课程启动定时器获取剩余时间
const startCourseTimer = () => {
  // 清除已存在的考勤定时器
  Object.values(attendanceTimers.value).forEach(timer => clearInterval(timer));
  attendanceTimers.value = {};

  if (queryParams.courseId) {
    // 立即获取一次剩余时间
    fetchCourseRemainingTime(queryParams.courseId);

    // 每30秒更新一次剩余时间（避免频繁请求）
    attendanceTimers.value[queryParams.courseId] = setInterval(() => {
      fetchCourseRemainingTime(queryParams.courseId);
    }, 30000);
  }
};

// 启动定时器更新倒计时
const startTimer = () => {
  // 先清除已存在的定时器
  if (timer.value) {
    clearInterval(timer.value);
  }

  // 每秒更新一次倒计时
  timer.value = setInterval(() => {
    // 根据原始剩余时间和经过的时间计算当前剩余时间
    const now = Date.now();
    ongoingAttendanceData.value.forEach(item => {
      const original = originalRemainingTimes.value[item.id];
      if (original) {
        const elapsedSeconds = Math.floor((now - original.fetchedAt) / 1000);
        item.remainingTime = Math.max(0, original.seconds - elapsedSeconds);
      }
    });

    // 触发视图更新
    ongoingAttendanceData.value = [...ongoingAttendanceData.value];
  }, 1000);
};


// 停止所有定时器
const stopAllTimers = () => {
  // 停止主定时器
  if (timer.value) {
    clearInterval(timer.value);
    timer.value = null;
  }

  // 停止所有考勤定时器
  Object.values(attendanceTimers.value).forEach(timer => clearInterval(timer));
  attendanceTimers.value = {};

  // 清空计数器
  zeroCount.value = {};
};

// 页面销毁时清除定时器
onUnmounted(() => {
  stopAllTimers();
});

// 查看签到情况对话框相关数据
const recordDialogVisible = ref(false)
const recordActiveTab = ref('signed')
const currentAttendanceId = ref(null)
const currentCourseId = ref(null)
const signedStudents = ref([])
const unsignedStudents = ref([])


// 查看签到情况
const handleEdit = async (attendanceId) => {
  currentAttendanceId.value = attendanceId
  currentCourseId.value = queryParams.courseId
  recordDialogVisible.value = true
  recordActiveTab.value = 'signed'
  signedStudents.value = [] // 清空之前的数据
  unsignedStudents.value = [] // 清空之前的数据
  await loadAttendanceRecords('signed') // 默认加载已签到学生
}

// 加载考勤记录
const loadAttendanceRecords = async (tabName) => {
  if (!currentAttendanceId.value || !currentCourseId.value) return

  try {
    if (tabName === 'signed') {
      // 加载已签到学生 (状态1:已签到, 2:迟到, 4:请假)
      const signedRes = await getAttendanceRecordListService({
        courseId: currentCourseId.value,
        attendanceInitiateId: currentAttendanceId.value,
        status: '1,2,4' // 已签到、迟到、请假都属于已签到
      })
      signedStudents.value = signedRes.data || []
    } else if (tabName === 'unsigned') {
      // 加载未签到学生 (状态3:未签到)
      const unsignedRes = await getAttendanceRecordListService({
        courseId: currentCourseId.value,
        attendanceInitiateId: currentAttendanceId.value,
        status: '3' // 未签到
      })
      unsignedStudents.value = unsignedRes.data || []
    }
  } catch (error) {
    console.error('加载考勤记录失败:', error)
  }
}

// 处理记录标签页切换
const handleRecordTabChange = (tabName) => {
  // 根据标签页名称加载对应数据
  loadAttendanceRecords(tabName)
}


// 关闭查看签到情况对话框
const handleRecordDialogClose = () => {
  recordDialogVisible.value = false
  recordActiveTab.value = 'signed'
  currentAttendanceId.value = null
  currentCourseId.value = null
  signedStudents.value = []
  unsignedStudents.value = []
}

// WebSocket连接
let websocket = null

// 初始化WebSocket连接
const initWebSocket = () => {
  const infoStore = useUserInfoStore();
  const userId = infoStore.getInfo().teacherId
  if (!userId) {
    console.error('无法获取用户ID，WebSocket连接失败')
    return
  }

  // 使用代理地址连接WebSocket
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const wsUrl = `${protocol}//${window.location.host}/websocket/attendance/${userId}`;

  try {
    websocket = new WebSocket(wsUrl);

    websocket.onopen = () => {
      console.log('WebSocket连接已建立')
    }

    websocket.onmessage = (event) => {
      const data = JSON.parse(event.data)
      // 监听type为attendance_sign_in的消息
      if (data.type === 'attendance_sign_in' && recordDialogVisible.value) {
        // 刷新当前标签页的数据
        loadAttendanceRecords(recordActiveTab.value)
      }
    }

    websocket.onclose = () => {
      console.log('WebSocket连接已关闭')
    }

    websocket.onerror = (error) => {
      console.error('WebSocket连接出错:', error)
    }
  } catch (error) {
    console.error('WebSocket连接创建失败:', error)
  }
}

// 关闭WebSocket连接
const closeWebSocket = () => {
  if (websocket) {
    websocket.close()
    websocket = null
  }
}

// 显示状态选项
const showStatusOptions = (student) => {
  student.showOptions = true
}

// 隐藏状态选项
const hideStatusOptions = () => {
  // 可以选择隐藏所有学生的选项
  unsignedStudents.value.forEach(student => {
    student.showOptions = false
  })
}

// 更新学生考勤状态
const updateStudentStatus = async (student, status) => {
  try {
    const requestData = {
      courseId: currentCourseId.value,
      studentId: student.studentId,
      status: status,
      attendanceInitiateId: currentAttendanceId.value
    }

    await updateStudentAttendanceStatusService(requestData)

    // 更新本地数据
    student.status = status
    student.showOptions = false

    // 根据状态移动学生到相应的列表
    if (status === 1 || status === 2 || status === 4) {
      // 从"未签到"列表中移除
      unsignedStudents.value = unsignedStudents.value.filter(s => s.id !== student.id)

      // 添加到"已签到"列表
      signedStudents.value.push(student)
    }

    ElMessage.success('考勤状态更新成功')
  } catch (error) {
    console.error('更新考勤状态失败:', error)
  }
}

// 页面初始化
onMounted(() => {
  // 加载树形结构数据
  loadTreeData();
  // 默认加载进行中的考勤数据
  loadData();
  // 初始化WebSocket连接
  initWebSocket()
})
// 在组件卸载时停止定时器
onUnmounted(() => {
  closeWebSocket() // 关闭WebSocket连接
})
// 监听搜索关键词变化，实现即时过滤
watch(searchCourse, (val) => {
  courseTreeRef.value.filter(val);
});
// 监听签到方式变化，当切换到位置签到时重新初始化地图
watch(() => initiateForm.signInType, (newVal, oldVal) => {
  if (newVal === 1) {
    // 延迟一点时间确保DOM完全渲染
    setTimeout(() => {
      try {
        initMap();
      } catch (e) {
        console.error('地图初始化失败:', e);
      }
    }, 100);
  } else if (newVal === 3) {
    // 切换到密码签到时清空密码
    initiateForm.signInPassword = '';

    // 清理地图资源
    if (oldVal === 1 && mapInstance.value) {
      try {
        if (geolocationInstance.value) {
          mapInstance.value.removeControl(geolocationInstance.value);
          geolocationInstance.value = null;
        }
        mapInstance.value.destroy();
        mapInstance.value = null;
      } catch (e) {
        console.warn('地图清理失败:', e);
      }
    }
  }
});

</script>


<style lang="scss" scoped>
.attendance-management {
  display: flex;

  .el-aside {
    .tree-container {
      overflow-y: auto;
      height: calc(100vh - 120px);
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

  // 数字键盘样式
  .number-keyboard {
    width: 100%;
    margin-top: 10px;

    .keyboard-row {
      display: flex;
      justify-content: center;
      margin-bottom: 8px;

      .number-button {
        width: 60px;
        height: 60px;
        margin: 0 5px;
        font-size: 18px;
        font-weight: bold;
      }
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

// 学生网格布局样式
.student-grid-container {
  max-height: 400px;
  overflow-y: auto;
  padding: 10px 0;
}

.student-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
  gap: 20px;
  padding: 10px;
}

.student-card {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 15px 10px;
  border-radius: 8px;
  background-color: #f8f9fa;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  transition: all 0.3s ease;
  cursor: pointer;

  &:hover {
    background-color: #e9ecef;
    transform: translateY(-2px);
    box-shadow: 0 4px 8px rgba(0, 0, 0, 0.15);
  }

  .el-avatar {
    margin-bottom: 10px;
  }

  .student-name {
    font-size: 14px;
    font-weight: 500;
    margin-bottom: 8px;
    text-align: center;
  }

  .student-status {
    .el-tag {
      font-size: 12px;
    }
  }

  // 状态选项下拉菜单
  .status-options-dropdown {
    position: absolute;
    top: 0; /* 修改为顶部对齐 */
    left: 50%;
    transform: translateX(-50%);
    background-color: white;
    border-radius: 4px;
    box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
    z-index: 100;
    padding: 5px 0;
    min-width: 80px;
    margin-top: -10px; /* 调整位置使其向上偏移 */

    .dropdown-item {
      padding: 8px 12px;
      cursor: pointer;
      text-align: center;
      border-bottom: 1px solid #eee;

      &:last-child {
        border-bottom: none;
      }

      &:hover {
        background-color: #f5f7fa;
      }

      .el-tag {
        cursor: pointer;
        font-size: 12px;
      }
    }
  }
}

// 无数据提示样式
.no-data {
  padding: 40px 0;
  text-align: center;
}

// 考勤记录对话框样式
.attendance-record-dialog {
  .el-dialog__body {
    padding: 10px 20px 20px 20px;
  }
}
</style>
