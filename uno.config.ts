// uno.config.ts
import { defineConfig } from "unocss";
import { presetIcons } from "unocss";

export default defineConfig({
  presets: [
    presetIcons({
      collections: {
        heroicons: () =>
          import("@iconify-json/heroicons/icons.json").then((i) => i.default),
      },
    }),
  ],
});
