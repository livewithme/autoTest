import { createApp, reactive, readonly } from "vue";
import "./style.css";
import "virtual:uno.css";
import App from "./App.vue";
import { store, key } from "./store/index";

const app = createApp(App);
const eventBus = readonly(reactive({}));
app.provide("eventBus", eventBus);
app.use(store, key);

app
  .mount("#app")
  .$nextTick(() => postMessage({ payload: "removeLoading" }, "*"));
