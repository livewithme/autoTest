<template>
  <el-form :model="formData" label-width="100px">
    <!-- 设备节点表单 -->
    <template v-if="nodeType.type === 'device'">
      <el-form-item label="设备标识" required>
        <el-select
          v-model="formData.DEVICE"
          placeholder="请选择或输入设备标识"
          filterable
          allow-create
          clearable
          style="width: 100%"
          :loading="deviceLoading"
        >
          <el-option
            v-for="item in deviceOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="命令延迟(s)">
        <el-input-number
          v-model="formData.COMMAND_DELAY_SECONDS"
          :min="1"
          :max="60"
        />
      </el-form-item>
      <el-form-item label="执行超时(s)">
        <el-input-number
          v-model="formData.COMMAND_EXECUTE_TIMEOUT"
          :min="30"
          :max="300"
        />
      </el-form-item>
      <el-form-item label="重试次数">
        <el-input-number v-model="formData.REPEAT_TIMES" :min="1" :max="1000" />
      </el-form-item>
      <el-form-item label="QoS等级">
        <el-select v-model="formData.QOS">
          <el-option :value="0" label="0" />
          <el-option :value="1" label="1" />
          <el-option :value="2" label="2" />
        </el-select>
      </el-form-item>
    </template>

    <!-- 动作节点表单 -->
    <template v-else>
      <el-form-item label="MAC地址" required>
        <el-select
          v-model="formData.mac"
          placeholder="如: A1:D3:B1:25:11:D2"
          filterable
          allow-create
          clearable
          style="width: 100%"
          :loading="watchesLoading"
        >
          <el-option
            v-for="item in watchesOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="当前版本" required>
        {{ formData.currentVersion }}
      </el-form-item>
      <template v-if="nodeType.type === 'action-notification'">
        <el-form-item label="通知内容" required>
          <el-input
            v-model="formData.message"
            type="textarea"
            :rows="3"
            placeholder="请输入通知内容"
          />
        </el-form-item>
      </template>

      <template v-if="nodeType.type === 'action-ota'">
        <el-form-item label="目标版本">
          <el-select
            v-model="formData.toVersion"
            placeholder="选择版本"
            filterable
            allow-create
            clearable
            style="width: 100%"
          >
            <el-option
              v-for="item in versionOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="资源列表">
          <!-- 1. 外层 tabs -->
          <el-tabs v-model="activeResTab" type="border-card">
            <!-- 1.1 OTA -->
            <el-tab-pane label="OTA" name="ota">
              <el-table :data="otaList" stripe size="small">
                <el-table-column width="45">
                  <template #default="{ row }">
                    <el-radio
                      :model-value="pickedRes"
                      :label="row.name"
                      @change="pickSingle(row, 'ota')"
                    />
                    <!-- 不要在这里写任何文字或插槽内容 -->
                  </template>
                </el-table-column>
                <el-table-column prop="name" label="版本" />
                <el-table-column
                  prop="des"
                  label="描述"
                  show-overflow-tooltip
                />
              </el-table>
            </el-tab-pane>

            <!-- 1.2 表盘 -->
            <el-tab-pane label="表盘" name="watchface">
              <el-table :data="watchfaceList" stripe size="small">
                <el-table-column width="45">
                  <template #default="{ row }">
                    <el-radio
                      :model-value="pickedRes"
                      :label="row.name"
                      @change="pickSingle(row, 'ota')"
                    />
                  </template>
                </el-table-column>
                <el-table-column prop="name" label="名称" />
                <el-table-column prop="id" label="ID" />
              </el-table>
            </el-tab-pane>

            <!-- 1.3 Apps -->
            <el-tab-pane label="Apps" name="apps">
              <el-table :data="appsList" stripe size="small">
                <el-table-column width="45">
                  <template #default="{ row }">
                    <el-radio
                      :model-value="pickedRes"
                      :label="row.name"
                      @change="pickSingle(row, 'ota')"
                    />
                  </template>
                </el-table-column>
                <el-table-column prop="name" label="应用" />
                <el-table-column prop="pkg" label="包名" />
              </el-table>
            </el-tab-pane>

            <!-- 1.4 AOD -->
            <el-tab-pane label="AOD" name="aod">
              <el-table :data="aodList" stripe size="small">
                <el-table-column width="45">
                  <template #default="{ row }">
                    <el-radio
                      :model-value="pickedRes"
                      :label="row.name"
                      @change="pickSingle(row, 'ota')"
                    />
                  </template>
                </el-table-column>
                <el-table-column prop="name" label="名称" />
                <el-table-column prop="id" label="ID" />
              </el-table>
            </el-tab-pane>

            <!-- 1.5 语言包 -->
            <el-tab-pane label="语言" name="language">
              <el-table :data="langList" stripe size="small">
                <el-table-column width="45">
                  <template #default="{ row }">
                    <el-radio
                      :model-value="pickedRes"
                      :label="row.name"
                      @change="pickSingle(row, 'ota')"
                    />
                  </template>
                </el-table-column>
                <el-table-column prop="lang" label="语言" />
                <el-table-column prop="ver" label="版本" />
              </el-table>
            </el-tab-pane>
          </el-tabs>
        </el-form-item>
        <el-form-item label="等待时间(s)">
          <el-input-number
            v-model="formData.wait_time"
            :min="60"
            :max="7200"
            :step="60"
          />
        </el-form-item>
      </template>

      <el-form-item label="描述">
        <el-input v-model="formData.des" placeholder="节点描述" />
      </el-form-item>
    </template>

    <el-form-item>
      <el-button type="primary" @click="submit">确定</el-button>
      <el-button @click="cancel">取消</el-button>
    </el-form-item>
  </el-form>
</template>

<script setup>
import { ref, onMounted, watch } from "vue";
import {
  getLatestDevices,
  getAllWatches,
  getProductVersions,
  getProductVersionsResource,
  getProductVersionsDiff,
} from "@/api/flow";
import { ElMessage } from "element-plus";

const props = defineProps({
  nodeType: {
    type: Object,
    required: true,
  },
  data: {
    type: Object,
    required: true,
  },
});

const emit = defineEmits(["submit", "cancel"]);
const deviceOptions = ref([]);
const deviceLoading = ref(false);
const watchesOptions = ref([]);
const watches = ref([]);
const watchesLoading = ref(false);
const versions = ref([]);
const formData = ref({ ...props.data });
const resourceInput = ref("");
const versionOptions = ref([]);
const activeResTab = ref("ota"); // 默认页签
const pickedRes = ref("");

// 五个列表
const otaList = ref([]);
const watchfaceList = ref([]);
const appsList = ref([]);
const aodList = ref([]);
const langList = ref([]);
onMounted(() => {
  if (props.nodeType.type === "device") {
    loadDevices();
  } else {
    loadWatches();
  }
});

watch(
  () => formData.value.mac,
  async (newvalue, oldvalue) => {
    if (!newvalue || newvalue === oldvalue) return;
    const targetWatch = watches.value.find((w) => w.mac === newvalue);
    formData.value.currentVersion = targetWatch.version;
    console.log("targetWatch:", targetWatch);
    // 加载 这个board下的所有版本
    const res = await getProductVersions(
      targetWatch.model,
      targetWatch.solution,
    );
    console.log("versions:", res);
    versions.value = res.data;
    versionOptions.value = res.data.map((w) => ({
      value: w.version,
      label: w.version,
    }));
  },
);

watch(
  () => formData.value.toVersion,
  async (newvalue, oldvalue) => {
    if (!newvalue || newvalue === oldvalue) return;
    const targetWatch = watches.value.find((w) => w.mac === formData.value.mac);
    console.log("targetWatch for resources:", targetWatch);
    // 根据 版本 加载资源列表
    const [o, w, a, d, l] = await Promise.all([
      getProductVersionsDiff(
        targetWatch.model,
        targetWatch.solution,
        formData.value.currentVersion,
        formData.value.toVersion,
      ).catch((e) => {
        console.log("no diff:", e);
        return null;
      }),
      getProductVersionsResource(
        targetWatch.model,
        targetWatch.solution,
        formData.value.toVersion,
        "watchface",
      ),
      getProductVersionsResource(
        targetWatch.model,
        targetWatch.solution,
        formData.value.toVersion,
        "apps",
      ),
      getProductVersionsResource(
        targetWatch.model,
        targetWatch.solution,
        formData.value.toVersion,
        "aod",
      ),
      getProductVersionsResource(
        targetWatch.model,
        targetWatch.solution,
        formData.value.toVersion,
        "language",
      ),
    ]);
    const tempVersion = versions.value.filter(
      (ver) => ver.version == formData.value.toVersion,
    );
    console.log("o:", o);
    // 判断当前版本 是否存在 bl_om
    otaList.value = [];
    if (o && o.data) {
      if (o.data.bootloaderOtaManagerZipPath != null) {
        otaList.value.push({
          name: `${formData.value.toVersion}_by_${formData.value.currentVersion}`,
          resources: [o.data.zipPath, o.data.bootloaderZipPath],
          des: "差分升级",
        });
      } else {
        otaList.value.push({
          name: `${formData.value.toVersion}_by_${formData.value.currentVersion}`,
          resources: [o.data.zipPath],
          des: "差分升级",
        });
      }
    }
    if (tempVersion && tempVersion.length > 0) {
      const w = tempVersion[0];
      if (w.bootloaderOtaManagerZipPath) {
        otaList.value.push({
          name: `${formData.value.toVersion}_all`,
          resources: [w.zippath, w.bootloaderOtaManagerZipPath],
          des: "全量升级",
        });
      } else {
        otaList.value.push({
          name: `${formData.value.toVersion}_all`,
          resources: [w.zippath],
          des: "全量升级",
        });
      }
    }
    watchfaceList.value = w.data || [];
    appsList.value = a.data || [];
    aodList.value = d.data || [];
    langList.value = l.data || [];
    console.log("otaList:", otaList.value);
  },
);
const pickSingle = (value, type) => {
  console.log("selected resources:", value, type);
  pickedRes.value = value.name;
  if (value.resources) {
    formData.value.resource = value.resources;
  } else {
    formData.value.resource = [value.zippath];
  }
  formData.value.name = value.name;
};
const loadWatches = async () => {
  watchesLoading.value = true;
  try {
    const res = await getAllWatches();
    console.log(res);
    watches.value = res.data.items;
    // 接口返回的 data 数组
    watchesOptions.value = res.data.items.map((w) => ({
      value: w.mac,
      label: `${w.mac} (${w.model} / ${w.solution})`,
    }));
  } catch (e) {
    console.log(e);
    ElMessage.error("加载手表列表失败");
  } finally {
    watchesLoading.value = false;
  }
};
const loadDevices = async () => {
  deviceLoading.value = true;
  try {
    const res = await getLatestDevices();
    console.log(res);
    // 接口返回的 data 数组
    deviceOptions.value = res.data.map((d) => ({
      value: `${d.model}/${d.solution}/${d.ip}`, // 拼成你想要的形式
      label: `${d.model} / ${d.solution} / ${d.ip}`,
    }));
  } catch (e) {
    console.log(e);
    ElMessage.error("加载设备列表失败");
  } finally {
    deviceLoading.value = false;
  }
};

const loadResource = () => {
  if (
    resourceInput.value &&
    !formData.value.resource.includes(resourceInput.value)
  ) {
    formData.value.resource.push(resourceInput.value);
    resourceInput.value = "";
  }
};

const removeResource = (index) => {
  formData.value.resource.splice(index, 1);
};

const submit = () => {
  emit("submit", formData.value);
};

const cancel = () => {
  emit("cancel");
};
</script>

<style scoped>
.resource-item {
  margin-bottom: 8px;
}

.resource-item .el-tag {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
