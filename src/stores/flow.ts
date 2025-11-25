import { defineStore } from "pinia";
import { ref } from "vue";

export const useFlowStore = defineStore("flow", () => {
  const currentFlow = ref(null);
  const nodeTypes = ref([
    {
      type: "device",
      name: "设备节点",
      icon: "Monitor",
      defaultData: {
        DEVICE: "",
        COMMAND_DELAY_SECONDS: 5,
        COMMAND_EXECUTE_TIMEOUT: 60,
        REPEAT_TIMES: 100,
        QOS: 2,
        MSG_COMMANDS: [],
      },
    },
    {
      type: "action-disconnect",
      name: "断开连接",
      icon: "SwitchButton",
      defaultData: {
        event_code: "disconnect",
        mac: "",
        des: "断开连接",
      },
    },
    {
      type: "action-connect",
      name: "开始连接",
      icon: "Link",
      defaultData: {
        event_code: "connect",
        mac: "",
        des: "开始连接",
      },
    },
    {
      type: "action-notification",
      name: "发送通知",
      icon: "Message",
      defaultData: {
        event_code: "msg_notification",
        mac: "",
        message: "",
        des: "送通知",
      },
    },
    {
      type: "action-ota",
      name: "OTA升级",
      icon: "Upload",
      defaultData: {
        event_code: "ota",
        mac: "",
        resource: [],
        des: "资源推送",
        wait_time: 3600,
      },
    },
    {
      type: "action-find-phone-start",
      name: "开始查找手机",
      icon: "Phone",
      defaultData: {
        event_code: "msg_find_phone_start",
        mac: "",
        des: "开始查找手机",
      },
    },
    {
      type: "action-find-phone-stop",
      name: "停止查找手机",
      icon: "Phone",
      defaultData: {
        event_code: "msg_find_phone_stop",
        mac: "",
        des: "关闭查找手机",
      },
    },
  ]);

  const setCurrentFlow = (flow: any) => {
    currentFlow.value = flow;
  };

  return {
    currentFlow,
    nodeTypes,
    setCurrentFlow,
  };
});
