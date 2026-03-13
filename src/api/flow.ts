const base = import.meta.env.VITE_API_BASE;

// 获取流程详情
export const getFlowDefinition = (id: string) => {
  return window.electronAPI.fetch(`${base}/workflows/${id}`, {
    method: "GET",
  });
};

// 创建流程
export const createFlowDefinition = (data: {}) => {
  return window.electronAPI.fetch(`${base}/flow/definitions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });
};

// 更新流程
export const updateFlowDefinition = (id: string, data: {}) => {
  return window.electronAPI.fetch(`${base}/flow/definitions/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });
};

// 删除流程
export const deleteFlowDefinition = (id: string) => {
  return window.electronAPI.fetch(`${base}/workflows/${id}`, {
    method: "DELETE",
  });
};

export const getLatestDevices = () => {
  return window.electronAPI.fetch(`${base}/mqtt/latest`, { method: "GET" });
};

export const getAllWatches = () => {
  return window.electronAPI.fetch(`${base}/devices?skip=0&limit=1000`, {
    method: "GET",
  });
};

export const getProductVersions = (model: string, solution: string) => {
  return window.electronAPI.fetch(`${base}/ota_version/${model}/${solution}`, {
    method: "GET",
  });
};

export const getProductVersionsResource = (
  model: string,
  solution: string,
  version: string,
  type: string,
) => {
  return window.electronAPI.fetch(
    `${base}/v2/${model}/${solution}/${version}/${type}`,
    {
      method: "GET",
    },
  );
};

export const getProductVersionsDiff = (
  model: string,
  solution: string,
  cVersion: string,
  nVersion: string,
) => {
  const params = new URLSearchParams({
    from_version: cVersion,
    to_version: nVersion,
  });

  return window.electronAPI.fetch(
    `${base}/ota_version/diff_v2/${model}/${solution}?${params.toString()}`,
    { method: "GET" },
  );
};

export const getFlows = () => {
  return window.electronAPI.fetch(`${base}/workflows/`, {
    method: "GET",
  });
};

export const createFlow = (data: {}) => {
  return window.electronAPI.fetch(`${base}/workflows/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });
};
