<template>
  <div class="flow-list h-full flex flex-col">
    <div
      class="list-header flex justify-between items-center p-5 bg-white border-b border-gray-300"
    >
      <div class="flex items-center space-x-3">
        <el-button type="text" :icon="ArrowLeft" @click="goBack" />
        <h2 class="m-0 text-xl">流程列表</h2>
      </div>
      <el-button type="primary" @click="createFlow" :icon="Plus">
        新建流程
      </el-button>
    </div>

    <div class="list-content flex-1 p-5 bg-white">
      <el-table :data="flowList" style="width: 100%" v-loading="loading">
        <el-table-column prop="name" label="流程名称" min-width="150" />
        <el-table-column prop="created_at" label="创建时间" width="160">
          <template #default="{ row }">
            {{ formatDate(row.created_at) }}
          </template>
        </el-table-column>
        <el-table-column prop="updated_at" label="更新时间" width="160">
          <template #default="{ row }">
            {{ formatDate(row.updated_at) }}
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="70">
          <template #default="{ row }">
            <el-tag :type="row.state === 1 ? 'success' : 'info'">
              {{ row.state === 1 ? "启用" : "禁用" }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="140" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link @click="editFlow(row)">
              详情
            </el-button>
            <el-button type="danger" link @click="deleteFlow(row)">
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination mt-5 flex justify-end">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :total="total"
          :page-sizes="[10, 20, 50, 100]"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from "vue";
import { useRouter } from "vue-router";
import { ElMessage, ElMessageBox } from "element-plus";
import { Plus, ArrowLeft } from "@element-plus/icons-vue";
import { getFlows, deleteFlowDefinition } from "@/api/flow";

const router = useRouter();

const loading = ref(false);
const flowList = ref([]);
const currentPage = ref(1);
const pageSize = ref(10);
const total = ref(0);

const fetchFlowList = async () => {
  loading.value = true;
  try {
    const response = await getFlows({
      page: currentPage.value,
      pageSize: pageSize.value,
    });
    flowList.value = response.data;
    total.value = response.data.length;
  } catch (error) {
    console.log(error);
    ElMessage.error("获取流程列表失败");
  } finally {
    loading.value = false;
  }
};

const goBack = () => {
  router.push("/");
};

const createFlow = () => {
  router.push("/editor");
};

const editFlow = (row) => {
  console.log(row);
  router.push(`/editor/${row.id}`);
};

const deleteFlow = async (row) => {
  try {
    await ElMessageBox.confirm("确定要删除该流程吗？", "提示", {
      confirmButtonText: "确定",
      cancelButtonText: "取消",
      type: "warning",
    });

    await deleteFlowDefinition(row.id);
    ElMessage.success("删除成功");
    fetchFlowList();
  } catch (error) {
    if (error !== "cancel") {
      ElMessage.error("删除失败");
    }
  }
};
const handleSizeChange = (val) => {
  pageSize.value = val;
  fetchFlowList();
};

const handleCurrentChange = (val) => {
  currentPage.value = val;
  fetchFlowList();
};

const formatDate = (dateString) => {
  return new Date(dateString).toLocaleString("zh-CN");
};

onMounted(() => {
  fetchFlowList();
});
</script>
