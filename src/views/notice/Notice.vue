<template>
  <div class="announcement">
    <!-- 表单筛选区域 -->
    <el-form :inline="true" label-width="80px">
      <el-form-item label="公告标题">
        <el-input v-model="queryParams.title" clearable placeholder="请输入公告标题" @keyup.enter="handleQuery"/>
      </el-form-item>
      <el-form-item label="操作人员">
        <el-input v-model="queryParams.createBy" clearable placeholder="请输入操作人员" @keyup.enter="handleQuery"/>
      </el-form-item>
      <el-form-item label="类型" style="width: 280px;">
        <el-select v-model="queryParams.announcementType" placeholder="请选择类型" clearable>
          <el-option label="公告" :value="1"></el-option>
          <el-option label="通知" :value="2"></el-option>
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
        <el-button type="success" plain :icon="EditPen" @click="handleUpdate()"
                   :disabled="multipleSelection.length !== 1">修改
        </el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button type="danger" plain :icon="Delete" @click="handleDelete()" :disabled="multipleSelection.length < 1">
          删除
        </el-button>
      </el-col>
      <el-col :span="1.5" :offset="17">
        <el-tooltip content="隐藏搜索" placement="top">
          <el-button plain :icon="Search" @click="hideSearch" circle></el-button>
        </el-tooltip>
      </el-col>
      <el-col :span="1.5">
        <el-tooltip content="刷新" placement="top">
          <el-button plain :icon="Refresh" @click="refreshData" circle></el-button>
        </el-tooltip>
      </el-col>
    </el-row>

    <!-- 数据表格区域 -->
    <el-table v-loading="loading" :data="tableData" @selection-change="handleSelectionChange">
      <el-table-column type="selection" width="55" align="center"/>
      <el-table-column label="序号" align="center" type="index" width="70px"/>
      <el-table-column label="公告标题" align="center" prop="title" width="250px"/>
      <el-table-column label="公告类型" align="center" prop="type" width="250px">
        <template #default="scope">
          <el-tag :type="scope.row.announcementType === '1' ? '' : 'warning'">
            {{ scope.row.announcementType === '1' ? '公告' : '通知' }}
          </el-tag>
<!--          <el-tag :type="getTagType(scope.row.announcementType)">-->
<!--            {{ getTagText(scope.row.announcementType) }}-->
<!--          </el-tag>-->
        </template>
      </el-table-column>
      <el-table-column label="状态" align="center" prop="status" width="100px">
        <template #default="scope">
          <el-tag :type="scope.row.announcementStatus === '0' ? '' : 'info'">
            {{ scope.row.announcementStatus === '0' ? '正常' : '关闭' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="创建者" align="center" prop="createBy" width="100px"/>
      <el-table-column label="创建时间" align="center" prop="createTime" width="180px"/>
      <el-table-column label="操作" align="center" class-name="small-padding fixed-width">
        <template #default="scope">
          <el-button link type="primary" :icon="Search" @click="handleView(scope.row)">查看</el-button>
          <el-button link type="primary" :icon="EditPen" @click="handleUpdate(scope.row)">修改</el-button>
          <el-button link type="danger" :icon="Delete" @click="handleDelete(scope.row)">删除</el-button>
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

    <!-- 弹窗 -->
    <el-dialog :title="dialogTitle" v-model="dialogVisible" width="50%">
      <el-form :model="dialogForm" label-width="120px" :rules="rules">
        <el-form-item label="公告标题" prop="title">
          <el-input v-model="dialogForm.title" placeholder="请输入公告标题"></el-input>
        </el-form-item>
        <el-form-item label="公告类型" prop="announcementType">
          <el-select v-model="dialogForm.announcementType" placeholder="请选择公告类型">
            <el-option label="公告" value="1"></el-option>
            <el-option label="通知" value="2"></el-option>
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-radio-group v-model="dialogForm.announcementStatus">
            <el-radio :label="'0'">正常</el-radio>
            <el-radio :label="'1'">关闭</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="内容">
          <el-input v-model="dialogForm.content" type="textarea" placeholder="请输入公告内容"></el-input>
        </el-form-item>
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
          <el-col :span="24">
            <el-form-item>
              <template #label>
                <span class="bold-label">公告标题:</span>
              </template>
              <span class="form-value">{{ detailData.title || '-' }}</span>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row>
          <el-col :span="24">
            <el-form-item>
              <template #label>
                <span class="bold-label">公告内容:</span>
              </template>
              <span class="form-value">{{ detailData.content || '-' }}</span>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row>
          <el-col :span="12">
            <el-form-item>
              <template #label>
                <span class="bold-label">公告类型:</span>
              </template>
              <span class="form-value">{{ detailData.announcementType === '1' ? '公告' : '通知' }}</span>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item>
              <template #label>
                <span class="bold-label">状态:</span>
              </template>
              <span class="form-value">{{ detailData.announcementStatus === '0' ? '正常' : '关闭' }}</span>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row>
          <el-col :span="12">
            <el-form-item>
              <template #label>
                <span class="bold-label">创建时间:</span>
              </template>
              <span class="form-value">{{ detailData.createTime }}</span>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item>
              <template #label>
                <span class="bold-label">最后修改时间:</span>
              </template>
              <span class="form-value">{{ detailData.updateTime }}</span>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row>
          <el-col :span="12">
            <el-form-item>
              <template #label>
                <span class="bold-label">创建人:</span>
              </template>
              <span class="form-value">{{ detailData.createBy }}</span>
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
import {ref, reactive} from 'vue';
import {ElMessage, ElMessageBox} from 'element-plus';
import {Search, Refresh, Plus, EditPen, Delete} from "@element-plus/icons-vue";
import {
  addNoticeService,
  deleteNoticeService,
  getNoticeByIdService,
  getNoticeListService,
  updateNoticeService
} from "@/api/notice.js";
import {getAllUserService} from "@/api/user.js";

const getTagType = (type) => {
  if (type === '1') return '';
  if (type === '2') return 'warning';
  return ''; // 默认正常样式
};

const getTagText = (type) => {
  if (type === '1') return '公告';
  if (type === '2') return '通知';
  return '未知';
};

const queryParams = reactive({
  title: '',
  createBy: '',
  announcementType: '',
  pageNum: 1,
  pageSize: 10
});

const loading = ref(true);
const tableData = ref([]);
const total = ref(2);
const multipleSelection = ref([]);

const handleQuery = () => {
  queryParams.pageNum = 1; // 重置到第一页
  getList();
};

const resetQuery = () => {
  Object.assign(queryParams, {
    title: '',
    createBy: '',
    announcementType: '',
    pageNum: 1,
    pageSize: 10
  });
  handleQuery();
};

// 刷新数据
const refreshData = () => {
  loading.value = true;
  //增加加载动画的时长,设置延迟
  setTimeout(() => {
    getList();
    loading.value = false;
  }, 1000);
};

const getList = async () => {
  loading.value = true;
  try {
    const res = await getNoticeListService(queryParams);
    tableData.value = res.data.records || [];
    total.value = res.data.total || 0;
  } catch (error) {
    console.error('获取公告列表失败:', error);
    // ElMessage.error('获取公告列表失败');
  } finally {
    loading.value = false;
  }
};

const handleSelectionChange = (selection) => {
  multipleSelection.value = selection;
};
// 弹窗相关数据
const dialogVisible = ref(false); // 是否显示弹出层
const dialogTitle = ref('新增公告'); // 弹窗标题
const dialogType = ref('add'); // 'add' 或 'edit'
const dialogForm = reactive({
  id: '',
  title: '',
  announcementType: '',
  announcementStatus: '0', // 默认状态为正常
  content: ''
});
const rules = reactive({
  title: [
    { required: true, message: '公告标题不能为空', trigger: 'blur' }
  ],
  announcementType: [
    { required: true, message: '请选择公告类型', trigger: 'change' }
  ]
});
// 打开新增弹窗
const handleAdd = () => {
  dialogTitle.value = '新增公告';
  dialogType.value = 'add';
  Object.assign(dialogForm, {
    id: '',
    title: '',
    announcementType: '',
    announcementStatus: '0',
    content: ''
  });
  dialogVisible.value = true;
};

const handleUpdate = async (row) => {
  // 打开修改弹窗
  dialogTitle.value = '修改公告';
  dialogType.value = 'edit';

  // 如果没有传入 row 参数，则使用 multipleSelection 中的第一个元素
  if (!row && multipleSelection.value.length === 0) {
    ElMessage.warning("请至少选择一条数据");
    return;
  }

  const selectedRow = row || multipleSelection.value[0];
  const response = await getNoticeByIdService(selectedRow.id);
  Object.assign(dialogForm, response.data);
  dialogVisible.value = true;
};
// 提交表单
const handleDialogSubmit = async () => {
  try {
    let result;
    if (dialogType.value === 'add') {
      result = await addNoticeService(dialogForm);
      ElMessage.success('新增成功');
    } else if (dialogType.value === 'edit') {
      result = await updateNoticeService(dialogForm);
      ElMessage.success('修改成功');
    }
    await getList();
    dialogVisible.value = false;
  } catch (error) {
    console.error(error);
    // ElMessage.error('操作失败');
  }
};

const handleDelete = (row) => {
  // 删除操作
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
  ElMessageBox.confirm('此操作将永久删除该公告, 是否继续?', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    try {
      await deleteNoticeService(ids);
      ElMessage.success('删除成功');
      await getList(); // 刷新数据
    } catch (error) {
      // ElMessage.error('删除失败');
      console.error('删除公告失败:', error);
    }
  }).catch(() => {
    // 取消操作
    ElMessage.info('已取消删除');
  });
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
    const response = await getNoticeByIdService(row.id);
    detailData.value = response.data;
    detailDialogVisible.value = true;
  } catch (error) {
    // ElMessage.error('获取详情失败');
    console.error(error);
  }
};


const allUser = ref([]);
//获取全部管理员用户
function getInfoAll() {
  getAllUserService().then(res => {
    allUser.value = res.data;
  })
}

//获取全部管理员用户
getInfoAll();
// 初始化加载数据
getList();
</script>

<style lang="scss" scoped>
.announcement {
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
}

.bold-label {
  font-weight: bold;
  //加大字体
  font-size: 16px;
}
</style>

