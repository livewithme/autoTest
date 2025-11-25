import request from "@/utils/request";
const base = "api";
// 获取流程列表
export const getFlowList = (params) => {
  return request({
    url: "${base}/flow/definitions",
    method: "get",
    params,
  });
};

// 获取流程详情
export const getFlowDefinition = (id) => {
  return request({
    url: `${base}/workflows/${id}`,
    method: "get",
  });
};

// 创建流程
export const createFlowDefinition = (data) => {
  return request({
    url: "${base}/flow/definitions",
    method: "post",
    data,
  });
};

// 更新流程
export const updateFlowDefinition = (id, data) => {
  return request({
    url: `${base}/flow/definitions/${id}`,
    method: "put",
    data,
  });
};

// 删除流程
export const deleteFlowDefinition = (id) => {
  return request({
    url: `${base}/workflows/${id}`,
    method: "delete",
  });
};

export const getLatestDevices = () => {
  return request({
    url: `${base}/mqtt/latest`,
    method: "get",
  });
};

export const getAllWatches = () => {
  return request({
    url: `${base}/devices`,
    method: "get",
  });
};

export const getProductVersions = (model, solution) => {
  return request({
    url: `${base}/ota_version/${model}/${solution}`,
    method: "get",
  });
};

export const getProductVersionsResource = (model, solution, version, type) => {
  return request({
    url: `${base}/v2/${model}/${solution}/${version}/${type}`,
    method: "get",
  });
};

export const getProductVersionsDiff = (model, solution, cVersion, nVersion) => {
  return request({
    url: `${base}/ota_version/diff_v2/${model}/${solution}?from_version=${cVersion}&to_version=${nVersion}`,
    method: "get",
  });
};

export const getFlows = () => {
  return request({
    url: `${base}/workflows/`,
    method: "get",
  });
};

export const createFlow = (data) => {
  return request({
    url: `${base}/workflows/`,
    method: "post",
    data,
  });
};
