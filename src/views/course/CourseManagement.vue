<template>
  <div class="course-management">
    <!-- 表单筛选区域 -->
    <el-form :inline="true" label-width="70px" v-show="showSearch">
      <el-form-item label="课程编码">
        <el-input v-model="queryParams.courseCode" clearable placeholder="请输入课程编码" @keyup.enter="handleQuery"/>
      </el-form-item>
      <el-form-item label="课程名称">
        <el-input v-model="queryParams.name" clearable placeholder="请输入课程名称" @keyup.enter="handleQuery"/>
      </el-form-item>
      <el-form-item label="课程类型">
        <el-select v-model="queryParams.courseType" placeholder="请选择课程类型" clearable style="width: 200px;">
          <el-option label="必修" :value="1"></el-option>
          <el-option label="选修" :value="2"></el-option>
          <el-option label="公选" :value="3"></el-option>
        </el-select>
      </el-form-item>
      <el-form-item label="状态">
        <el-select v-model="queryParams.status" placeholder="请选择状态" clearable style="width: 200px;">
          <el-option label="启用" :value="1"></el-option>
          <el-option label="禁用" :value="0"></el-option>
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="handleQuery" :icon="Search">搜索</el-button>
        <el-button @click="resetQuery" :icon="Refresh">重置</el-button>
      </el-form-item>
    </el-form>

    <!-- 操作按钮区域 -->
    <el-row :gutter="10" class="mb8">
      <el-col :span="1.5">
        <el-button type="primary" plain :icon="Plus" @click="handleAdd">新增</el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button type="success" plain :icon="Edit" @click="handleUpdate()" :disabled="multipleSelection.length !== 1">
          修改
        </el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button type="danger" plain :icon="Delete" @click="handleDelete()" :disabled="multipleSelection.length < 1">
          删除
        </el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button type="warning" plain :icon="Download" @click="handleExport">导出</el-button>
      </el-col>

      <el-col :span="1.5" :offset="15">
        <el-tooltip :content="showSearch ? '隐藏搜索' : '显示搜索'" placement="top">
          <el-button plain :icon="Search" @click="toggleSearch" circle></el-button>
        </el-tooltip>
        <el-tooltip content="刷新" placement="top">
          <el-button plain :icon="Refresh" @click="refreshData" circle></el-button>
        </el-tooltip>
      </el-col>
    </el-row>

    <!-- 数据表格区域 -->
    <el-table v-loading="loading" :data="tableData" @selection-change="handleSelectionChange">
      <el-table-column type="selection" width="55" align="center"/>
      <el-table-column label="序号" align="center" type="index" width="60px"/>
      <el-table-column label="课程编码" align="center" prop="courseCode" width="100px"/>
      <el-table-column label="课程名称" align="center" prop="name" width="150px"/>
      <el-table-column label="总学时" align="center" prop="totalHours" width="70px"/>
      <!--      <el-table-column label="理论学时" align="center" prop="theoryHours" width="100px"/>-->
      <el-table-column label="课程类型" align="center" prop="courseType" width="100px">
        <template #default="scope">
          {{ getCourseTypeName(scope.row.courseType) }}
        </template>
      </el-table-column>
      <el-table-column label="考核方式" align="center" prop="assessmentType" width="100px">
        <template #default="scope">
          {{ getAssessmentTypeName(scope.row.assessmentType) }}
        </template>
      </el-table-column>
      <el-table-column label="选课时间" align="center" width="150px">
        <template #default="scope">
          <span v-if="scope.row.selectionStartTime && scope.row.selectionEndTime">
            {{ formatDateTime(scope.row.selectionStartTime) }}<br/>至<br/>{{ formatDateTime(scope.row.selectionEndTime) }}
          </span>
          <span v-else>无</span>
        </template>
      </el-table-column>
      <el-table-column label="当前/最大学生人数" align="center" width="110px">
        <template #default="scope">
          {{ scope.row.currentStudentCount ? scope.row.currentStudentCount : 0 }}/{{ scope.row.maxStudentCount ? scope.row.maxStudentCount : 0 }}
        </template>
      </el-table-column>
      <el-table-column label="任课教师" align="center" prop="teacherName" width="110px">
        <template #default="scope">
          <span v-if="scope.row.teacherName && scope.row.teacherName.length > 0">
            {{ scope.row.teacherName}}
          </span>
          <span v-else>未选择</span>
        </template>
      </el-table-column>
      <el-table-column label="状态" align="center" prop="status" width="100px">
        <template #default="scope">
          <el-tag :type="scope.row.status === 1 ? 'success' : 'info'">
            {{ getStatusName(scope.row.status) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" class-name="small-padding fixed-width">
        <template #default="scope">
          <el-button link type="primary" :icon="View" @click="handleView(scope.row)">查看</el-button>
          <el-button link type="primary" :icon="Edit" @click="handleUpdate(scope.row)">修改</el-button>
          <el-button link type="danger" :icon="Delete" @click="handleDelete(scope.row)">删除</el-button>
          <el-button link :type="scope.row.status === 1 ? 'danger' : 'success'"
                     @click="handleStatus(scope.row)">
            {{ scope.row.status === 1 ? '禁用' : '启用' }}
          </el-button>
          <el-button link type="primary" :icon="Edit" @click="handleStudent(scope.row)" v-if="scope.row.courseType == 1">授课班级</el-button>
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
    />

    <!-- 新增/编辑弹窗 -->
    <el-dialog :title="dialogTitle" v-model="dialogVisible" width="60%">
      <el-form :model="dialogForm" label-width="120px" :rules="rules" ref="dialogFormRef">
        <el-row>
          <el-col :span="12">
            <el-form-item label="课程编码" prop="courseCode">
              <el-input v-model="dialogForm.courseCode" placeholder="请输入课程编码"
                        :disabled="dialogType === 'edit'"></el-input>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="课程名称" prop="name">
              <el-input v-model="dialogForm.name" placeholder="请输入课程名称"></el-input>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row>
          <el-col :span="12">
            <el-form-item label="理论学时" prop="theoryHours">
              <el-input-number v-model="dialogForm.theoryHours" :min="0" controls-position="right" style="width: 100%"/>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="实践学时" prop="practiceHours">
              <el-input-number v-model="dialogForm.practiceHours" :min="0" controls-position="right"
                               style="width: 100%"/>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row>
          <el-col :span="24">
            <el-form-item label="总学时">
              <el-input-number v-model="dialogForm.totalHours" :min="0" controls-position="right" style="width: 100%"
                               disabled/>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row>
          <el-col :span="12">
            <el-form-item label="考核方式" prop="assessmentType">
              <el-select v-model="dialogForm.assessmentType" placeholder="请选择考核方式" style="width: 100%;">
                <el-option label="考试" :value="1"></el-option>
                <el-option label="考查" :value="2"></el-option>
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="课程类型" prop="courseType">
              <el-select v-model="dialogForm.courseType" placeholder="请选择课程类型" style="width: 100%;" :disabled="dialogType === 'edit'">
                <el-option label="必修" :value="1"></el-option>
                <el-option label="选修" :value="2"></el-option>
                <el-option label="公选" :value="3"></el-option>
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row>
          <el-col :span="12">
            <el-form-item label="选课开始时间" prop="selectionStartTime" v-if="dialogForm.courseType !== 1">
              <el-date-picker
                  v-model="dialogForm.selectionStartTime"
                  type="datetime"
                  placeholder="请选择选课开始时间"
                  style="width: 100%;"
                  value-format="YYYY-MM-DD HH:mm:ss">
              </el-date-picker>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="选课结束时间" prop="selectionEndTime" v-if="dialogForm.courseType !== 1">
              <el-date-picker
                  v-model="dialogForm.selectionEndTime"
                  type="datetime"
                  placeholder="请选择选课结束时间"
                  style="width: 100%;"
                  value-format="YYYY-MM-DD HH:mm:ss">
              </el-date-picker>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row>
          <el-col :span="12">
            <el-form-item label="学期" prop="semester">
              <el-input v-model="dialogForm.semester" placeholder="请输入学期(例如:2023-2024 1)"></el-input>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="最大学生人数" prop="maxStudentCount">
              <el-input-number v-model="dialogForm.maxStudentCount" :min="0" controls-position="right" style="width: 100%"/>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="24">
            <el-form-item label="上课时间地点信息" prop="scheduleInfo">
              <el-input
                  v-model="dialogForm.scheduleInfo"
                  type="textarea"
                  :rows="4"
                  placeholder="请输入上课时间地点信息">
              </el-input>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="24">
            <el-form-item label="课程描述" prop="description">
              <el-input
                  v-model="dialogForm.description"
                  type="textarea"
                  :rows="4"
                  placeholder="请输入课程描述">
              </el-input>
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>

      <template #footer>
        <span class="dialog-footer">
          <el-button @click="dialogVisible = false">取 消</el-button>
          <el-button type="primary" @click="handleDialogSubmit">确 定</el-button>
        </span>
      </template>
    </el-dialog>

    <!-- 查看详情弹窗 -->
    <el-dialog :title="detailDialogTitle" v-model="detailDialogVisible" width="50%">
      <el-form label-width="120px">
        <el-row>
          <el-col :span="12">
            <el-form-item>
              <template #label>
                <span class="bold-label">课程编码:</span>
              </template>
              <span class="form-value">{{ detailData.courseCode || '无' }}</span>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item>
              <template #label>
                <span class="bold-label">课程名称:</span>
              </template>
              <span class="form-value">{{ detailData.name || '无' }}</span>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row>
          <el-col :span="12">
            <el-form-item>
              <template #label>
                <span class="bold-label">理论学时:</span>
              </template>
              <span class="form-value">{{ detailData.theoryHours }}</span>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item>
              <template #label>
                <span class="bold-label">实践学时:</span>
              </template>
              <span class="form-value">{{ detailData.practiceHours }}</span>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row>
          <el-col :span="12">
            <el-form-item>
              <template #label>
                <span class="bold-label">总学时:</span>
              </template>
              <span class="form-value">{{ detailData.totalHours || '无' }}</span>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item>
              <template #label>
                <span class="bold-label">课程类型:</span>
              </template>
              <span class="form-value">{{ getCourseTypeName(detailData.courseType) || '无' }}</span>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row>
          <el-col :span="12">
            <el-form-item>
              <template #label>
                <span class="bold-label">考核方式:</span>
              </template>
              <span class="form-value">{{ getAssessmentTypeName(detailData.assessmentType) || '无' }}</span>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item>
              <template #label>
                <span class="bold-label">状态:</span>
              </template>
              <span class="form-value">
                <el-tag :type="detailData.status === 1 ? 'success' : 'info'">
                  {{ getStatusName(detailData.status) || '无' }}
                </el-tag>
              </span>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row>
          <el-col :span="12">
            <el-form-item>
              <template #label>
                <span class="bold-label">选课开始时间:</span>
              </template>
              <span class="form-value">{{ formatDateTime(detailData.selectionStartTime) || '无' }}</span>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item>
              <template #label>
                <span class="bold-label">选课结束时间:</span>
              </template>
              <span class="form-value">{{ formatDateTime(detailData.selectionEndTime) || '无' }}</span>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="24">
            <el-form-item>
              <template #label>
                <span class="bold-label">课程描述:</span>
              </template>
              <span class="form-value">{{ detailData.description || '无' }}</span>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="12">
            <el-form-item>
              <template #label>
                <span class="bold-label">学期:</span>
              </template>
              <span class="form-value">{{ detailData.courseTeachingVO.semester || '无' }}</span>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item>
              <template #label>
                <span class="bold-label">上课时间地点:</span>
              </template>
              <span class="form-value">{{ detailData.courseTeachingVO.scheduleInfo || '无' }}</span>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row>

          <el-col :span="24">
            <el-form-item>
              <template #label>
                <span class="bold-label">上课班级:</span>
              </template>
              <span class="form-value">{{ detailData.courseTeachingVO.className || '无' }}</span>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row>
          <el-col :span="12">
            <el-form-item>
              <template #label>
                <span class="bold-label">最大学生人数:</span>
              </template>
              <span class="form-value">{{ detailData.courseTeachingVO.maxStudentCount || '无' }}</span>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item>
              <template #label>
                <span class="bold-label">当前学生人数:</span>
              </template>
              <span class="form-value">{{ detailData.courseTeachingVO.currentStudentCount || '无' }}</span>
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>

      <template #footer>
        <span class="dialog-footer">
          <el-button @click="detailDialogVisible = false">关 闭</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import {reactive, ref, watch} from 'vue';
import {ElMessage, ElMessageBox} from 'element-plus';
import {Delete, Download, Edit, Plus, Refresh, Search, View} from "@element-plus/icons-vue";
import {
  addCourseService,
  deleteCourseService,
  exportCourseService,
  getCourseByIdService,
  getCourseListService,
  updateCourseService,
  updateCourseStatusService
} from "@/api/course.js";
import {useRouter} from "vue-router";

// 获取课程类型名称
const getCourseTypeName = (type) => {
  switch (type) {
    case 1:
      return '必修';
    case 2:
      return '选修';
    case 3:
      return '公选';
    default:
      return type || '-';
  }
};

// 获取考核方式名称
const getAssessmentTypeName = (type) => {
  switch (type) {
    case 1:
      return '考试';
    case 2:
      return '考查';
    default:
      return type || '-';
  }
};

// 获取状态名称
const getStatusName = (status) => {
  switch (status) {
    case 1:
      return '启用';
    case 0:
      return '禁用';
    default:
      return status || '-';
  }
};

// 格式化日期时间
const formatDateTime = (dateTimeStr) => {
  if (!dateTimeStr) return '无';
  return dateTimeStr.replace('T', ' ');
};

const queryParams = reactive({
  courseCode: '',
  name: '',
  courseType: '',
  status: '',
  pageNum: 1,
  pageSize: 10
});

// 控制搜索区域显示/隐藏
const showSearch = ref(true);

// 切换搜索区域显示状态
const toggleSearch = () => {
  showSearch.value = !showSearch.value;
};

const loading = ref(true);
const tableData = ref([]);
const total = ref(0);
const multipleSelection = ref([]);

const handleQuery = () => {
  queryParams.pageNum = 1;
  getList();
};

const resetQuery = () => {
  Object.assign(queryParams, {
    courseCode: '',
    name: '',
    courseType: '',
    status: '',
    pageNum: 1,
    pageSize: 10
  });
  handleQuery();
};

const refreshData = () => {
  loading.value = true;
  setTimeout(() => {
    getList();
    loading.value = false;
  }, 1000);
};

// 获取课程列表
const getList = async () => {
  loading.value = true;
  try {
    const res = await getCourseListService(queryParams);
    tableData.value = res.data.records || [];
    total.value = res.data.total || 0;
  } catch (error) {
    console.error('获取课程列表失败:', error);
    ElMessage.error('获取课程列表失败');
  } finally {
    loading.value = false;
  }
};

const handleSelectionChange = (selection) => {
  multipleSelection.value = selection;
};

// 弹窗相关数据
const dialogVisible = ref(false);
const dialogTitle = ref('新增课程');
const dialogType = ref('add'); // 'add' 或 'edit'
const dialogFormRef = ref();
const dialogForm = reactive({
  id: '',
  courseCode: '',
  name: '',
  description: '',
  theoryHours: 0,
  practiceHours: 0,
  totalHours: 0,
  courseType: '',
  assessmentType: '',
  status: 1,
  selectionStartTime: '',
  selectionEndTime: '',
  semester:'',
  maxStudentCount: 100,
  scheduleInfo:'',
});

// 监听理论学时和实践学时变化，自动计算总学时
watch([() => dialogForm.theoryHours, () => dialogForm.practiceHours], ([theory, practice]) => {
  dialogForm.totalHours = (Number(theory) || 0) + (Number(practice) || 0);
});

const rules = reactive({
  courseCode: [
    {required: true, message: '课程编码不能为空', trigger: 'blur'}
  ],
  name: [
    {required: true, message: '课程名称不能为空', trigger: 'blur'}
  ],
  courseType: [
    {required: true, message: '请选择课程类型', trigger: 'change'}
  ],
  assessmentType: [
    {required: true, message: '请选择考核方式', trigger: 'change'}
  ],
  status: [
    {required: true, message: '请选择状态', trigger: 'change'}
  ],
  selectionStartTime: [
    {required: true, message: '请选择选课开始时间', trigger: 'change'}
  ],
  selectionEndTime: [
    {required: true, message: '请选择选课结束时间', trigger: 'change'}
  ],
  semester: [
    {required: true, message: '请输入学期', trigger: 'change'}
  ],
  maxStudentCount: [
    {required: true, message: '请输入最大选课人数', trigger: 'change'}
  ],

});

// 打开新增弹窗
const handleAdd = () => {
  dialogTitle.value = '新增课程';
  dialogType.value = 'add';
  Object.assign(dialogForm, {
    id: '',
    courseCode: '',
    name: '',
    description: '',
    theoryHours: 0,
    practiceHours: 0,
    totalHours: 0,
    courseType: '',
    assessmentType: '',
    status: 1,
    selectionStartTime: '',
    selectionEndTime: '',
    semester: '',
    maxStudentCount: 100,
    scheduleInfo:'',
  });
  dialogVisible.value = true;
};

// 打开修改弹窗
const handleUpdate = async (row) => {
  dialogTitle.value = '修改课程';
  dialogType.value = 'edit';

  if (!row && multipleSelection.value.length === 0) {
    ElMessage.warning("请至少选择一条数据");
    return;
  }

  const selectedRow = row || multipleSelection.value[0];
  try {
    const response = await getCourseByIdService(selectedRow.id);
    const courseData = response.data;
    if (courseData.courseTeachingVO) {
      Object.assign(dialogForm, {
        ...courseData,
        semester: courseData.courseTeachingVO.semester,
        maxStudentCount: courseData.courseTeachingVO.maxStudentCount,
        scheduleInfo: courseData.courseTeachingVO.scheduleInfo
      });
    } else {
      Object.assign(dialogForm, courseData);
    }
    dialogVisible.value = true;
  } catch (error) {
    console.error('获取课程详情失败:', error);
    // ElMessage.error('获取课程详情失败');
  }
};

// 提交表单
const handleDialogSubmit = async () => {
  if (!dialogFormRef.value) return;

  await dialogFormRef.value.validate(async (valid) => {
    if (valid) {
      try {
        if (dialogType.value === 'add') {
          await addCourseService(dialogForm);
          ElMessage.success('新增成功');
        } else if (dialogType.value === 'edit') {
          await updateCourseService(dialogForm);
          ElMessage.success('修改成功');
        }
        await getList();
        dialogVisible.value = false;
      } catch (error) {
        console.error(error);
        // ElMessage.error(error.response?.data?.msg || (dialogType.value === 'add' ? '新增失败' : '修改失败'));
      }
    }
  });
};

// 删除课程
const handleDelete = (row) => {
  let ids = [];
  if (row) {
    // 单行删除
    ids.push(row.id);
  } else {
    // 批量删除
    if (multipleSelection.value.length === 0) {
      ElMessage.warning("请至少选择一条数据");
      return;
    }
    ids = multipleSelection.value.map(item => item.id);
  }

  // 弹窗确认删除
  ElMessageBox.confirm('此操作将永久删除该课程, 是否继续?', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    try {
      await deleteCourseService(ids);
      ElMessage.success('删除成功');
      await getList(); // 刷新数据
    } catch (error) {
      console.error('删除课程失败:', error);
      // ElMessage.error(error.response?.data?.msg || '删除失败');
    }
  }).catch(() => {
    ElMessage.info('已取消删除');
  });
};

// 导出课程数据
const handleExport = async () => {
  try {
    const response = await exportCourseService(queryParams);
    const blob = new Blob([response.data]);
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = '课程数据.xlsx';
    link.click();
    URL.revokeObjectURL(link.href);
    ElMessage.success('导出成功');
  } catch (error) {
    console.error('导出失败:', error);
    // ElMessage.error(error.response?.data?.msg || '导出失败');
  }
};

// 启用/禁用课程
const handleStatus = async (row) => {
  try {
    await ElMessageBox.confirm(
        `此操作将${row.status === 1 ? '禁用' : '启用'}该课程，是否继续？`,
        '提示',
        {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        }
    );

    await updateCourseStatusService({id: row.id, status: row.status === 1 ? 0 : 1,courseType: row.courseType});
    ElMessage.success(`${row.status === 1 ? '禁用' : '启用'}成功`);
    await getList();
  } catch (error) {
    if (error !== 'cancel') {
      // ElMessage.error(error.response?.data?.msg || '操作失败');
      console.error(error);
    }
  }
};

const handleSizeChange = (val) => {
  queryParams.pageSize = val;
  getList();
};

const handleCurrentChange = (val) => {
  queryParams.pageNum = val;
  getList();
};

// 查看详情弹窗相关
const detailDialogVisible = ref(false);
const detailDialogTitle = ref('查看详情');
const detailData = ref({});

// 查看详情
const handleView = async (row) => {
  try {
    const response = await getCourseByIdService(row.id);
    detailData.value = response.data;
    detailDialogVisible.value = true;
  } catch (error) {
    console.error('获取课程详情失败:', error);
    // ElMessage.error('获取课程详情失败');
  }
};
const router = useRouter();

// 授课班级管理
const handleStudent = (row) => {
  // 跳转到课程班级管理页面
  router.push({
    path: '/course/class',
    query: {
      courseId: row.id,
      courseName: row.name,
      classIds: row.classIds
    }
  });
};

// 初始化加载数据
getList();
</script>

<style lang="scss" scoped>
.course-management {
  .el-form-item {
    margin-bottom: 15px;
  }

  .el-table {
    margin-top: 15px;
  }

  .el-pagination {
    margin-top: 15px;
    text-align: right;
  }

  .bold-label {
    font-weight: bold;
    font-size: 16px;
  }

  .el-dialog {
    .el-form {
      .el-select {
        width: 100%;
      }
    }
  }
}
</style>
