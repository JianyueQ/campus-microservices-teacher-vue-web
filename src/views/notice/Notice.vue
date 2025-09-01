<template>
  <div class="notice">
    <!-- 表单筛选区域 -->
    <el-form :inline="true" label-width="80px" v-show="showSearch">
      <el-form-item label="公告标题">
        <el-input v-model="queryParams.title" clearable placeholder="请输入公告标题" @keyup.enter="handleQuery"/>
      </el-form-item>
      <el-form-item label="公告类型">
        <el-select v-model="queryParams.announcementType" placeholder="请选择公告类型" clearable style="width: 200px;">
          <el-option label="系统公告" :value="1"></el-option>
          <el-option label="课程公告" :value="2"></el-option>
          <el-option label="学校通知" :value="3"></el-option>
        </el-select>
      </el-form-item>
      <el-form-item label="状态">
        <el-select v-model="queryParams.status" placeholder="请选择状态" clearable style="width: 200px;">
          <el-option label="草稿" :value="0"></el-option>
          <el-option label="已发布" :value="1"></el-option>
          <el-option label="已撤回" :value="2"></el-option>
        </el-select>
      </el-form-item>
      <el-form-item label="发布人">
        <el-input v-model="queryParams.publisherName" clearable placeholder="请输入发布人" @keyup.enter="handleQuery"/>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="handleQuery" :icon="Search">搜索</el-button>
        <el-button @click="resetQuery" :icon="Refresh">重置</el-button>
      </el-form-item>
    </el-form>

    <!-- 操作按钮区域 -->
    <el-row :gutter="10" class="mb8">
      <el-col :span="1.5" :offset="22">
        <el-tooltip :content="showSearch ? '隐藏搜索' : '显示搜索'" placement="top">
          <el-button plain :icon="Search" @click="toggleSearch" circle></el-button>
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
      <el-table-column label="公告标题" align="center" prop="title" width="200px"/>
      <el-table-column label="公告类型" align="center" prop="announcementType" width="120px">
        <template #default="scope">
          <el-tag :type="getAnnouncementTypeTag(scope.row.announcementType)">
            {{ getAnnouncementTypeName(scope.row.announcementType) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="优先级" align="center" prop="priority" width="100px">
        <template #default="scope">
          <el-tag :type="getPriorityType(scope.row.priority)">
            {{ getPriorityName(scope.row.priority) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="状态" align="center" prop="status" width="100px">
        <template #default="scope">
          <el-tag :type="getStatusType(scope.row.status)">
            {{ getStatusName(scope.row.status) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="发布人" align="center" prop="publisherName" width="120px"/>
      <el-table-column label="发布时间" align="center" prop="publishTime" width="180px">
        <template #default="scope">
          {{ formatDateTime(scope.row.publishTime) }}
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" class-name="small-padding fixed-width">
        <template #default="scope">
          <el-button link type="primary" :icon="View" @click="handleView(scope.row)">查看</el-button>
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

    <!-- 查看详情弹窗 -->
    <el-dialog :title="detailDialogTitle" v-model="detailDialogVisible" width="60%">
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
          <el-col :span="12">
            <el-form-item>
              <template #label>
                <span class="bold-label">公告类型:</span>
              </template>
              <span class="form-value">{{ getAnnouncementTypeName(detailData.announcementType) }}</span>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item>
              <template #label>
                <span class="bold-label">优先级:</span>
              </template>
              <span class="form-value">{{ getPriorityName(detailData.priority) }}</span>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row>
          <el-col :span="12">
            <el-form-item>
              <template #label>
                <span class="bold-label">状态:</span>
              </template>
              <span class="form-value">{{ getStatusName(detailData.status) }}</span>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item>
              <template #label>
                <span class="bold-label">发布人:</span>
              </template>
              <span class="form-value">{{ detailData.publisherName || '-' }}</span>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row>
          <el-col :span="12">
            <el-form-item>
              <template #label>
                <span class="bold-label">发布时间:</span>
              </template>
              <span class="form-value">{{ detailData.publishTime || '-' }}</span>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item>
              <template #label>
                <span class="bold-label">阅读次数:</span>
              </template>
              <span class="form-value">{{ readCount || 0 }}</span>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row>
          <el-col :span="12">
            <el-form-item>
              <template #label>
                <span class="bold-label">生效开始时间:</span>
              </template>
              <span class="form-value">{{ detailData.startTime || '-' }}</span>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item>
              <template #label>
                <span class="bold-label">生效结束时间:</span>
              </template>
              <span class="form-value">{{ detailData.endTime || '-' }}</span>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row>
          <el-col :span="12">
            <el-form-item>
              <template #label>
                <span class="bold-label">最后修改人:</span>
              </template>
              <div class="form-value ">{{ detailData.updateUserName || '-' }}</div>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row>
          <el-col :span="24">
            <el-form-item>
              <template #label>
                <span class="bold-label">公告内容:</span>
              </template>
              <div class="form-value content-box">{{ detailData.content || '-' }}</div>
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
import {reactive, ref} from 'vue';
import {ElMessage} from 'element-plus';
import {Refresh, Search, View} from "@element-plus/icons-vue";
import {
  getAnnouncementByIdService,
  getAnnouncementListService,
  getAnnouncementViewCountService,
} from "@/api/notice.js";

const queryParams = reactive({
  title: '',
  announcementType: '',
  status: '',
  publisherName: '',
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

// 获取公告类型名称
const getAnnouncementTypeName = (type) => {
  switch (type) {
    case 1:
      return '系统公告';
    case 2:
      return '课程公告';
    case 3:
      return '学校通知';
    default:
      return '未知';
  }
};

// 获取公告类型标签类型
const getAnnouncementTypeTag = (type) => {
  switch (type) {
    case 1:
      return 'primary'; // 系统公告用蓝色
    case 2:
      return 'success'; // 课程公告用绿色
    case 3:
      return 'warning'; // 学校通知用橙色
    default:
      return '';
  }
};

// 获取优先级名称
const getPriorityName = (priority) => {
  switch (priority) {
    case 1:
      return '一般';
    case 2:
      return '重要';
    case 3:
      return '紧急';
    default:
      return '未知';
  }
};

// 获取优先级标签类型
const getPriorityType = (priority) => {
  switch (priority) {
    case 1:
      return ''; // 一般用默认颜色
    case 2:
      return 'warning'; // 重要用橙色
    case 3:
      return 'danger'; // 紧急用红色
    default:
      return '';
  }
};

// 获取状态名称
const getStatusName = (status) => {
  switch (status) {
    case 0:
      return '草稿';
    case 1:
      return '已发布';
    case 2:
      return '已撤回';
    default:
      return '未知';
  }
};

// 获取状态标签类型
const getStatusType = (status) => {
  switch (status) {
    case 0:
      return 'info'; // 草稿用灰色
    case 1:
      return 'success'; // 已发布用绿色
    case 2:
      return 'danger'; // 已撤回用红色
    default:
      return '';
  }
};

const handleQuery = () => {
  queryParams.pageNum = 1;
  getList();
};

const resetQuery = () => {
  Object.assign(queryParams, {
    title: '',
    announcementType: '',
    status: '',
    publisherName: '',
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

const getList = async () => {
  loading.value = true;
  try {
    const res = await getAnnouncementListService(queryParams);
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
//浏览次数
const readCount = ref(0)

// 查看详情
const handleView = async (row) => {
  try {
    const response = await getAnnouncementByIdService(row.id);
    const response2 = await getAnnouncementViewCountService(row.id);
    detailData.value = response.data;
    readCount.value = response2.data
    detailDialogVisible.value = true;
  } catch (error) {
    ElMessage.error('获取详情失败');
    console.error(error);
  }
};

// 格式化日期时间
const formatDateTime = (dateTimeStr) => {
  if (!dateTimeStr) return '-';
  // 将 ISO 格式的时间字符串转换为 YYYY-MM-DD HH:mm:ss 格式
  return dateTimeStr.replace('T', ' ');
};

// 初始化加载数据
getList();
</script>

<style lang="scss" scoped>
.notice {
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

  .content-box {
    white-space: pre-wrap;
    line-height: 1.5;
    padding: 10px;
    background-color: #f5f7fa;
    border-radius: 4px;
    min-height: 100px;
  }
}
</style>
