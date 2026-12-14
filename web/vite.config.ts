import path from "node:path";
import { fileURLToPath } from "node:url";

import { defineConfig } from "vite";
import { rnw } from "vite-plugin-rnw";

const webDir = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(webDir, "..");

export default defineConfig(({ mode }) => {
  return {
    root: webDir,
    define: {
      "process.env.NODE_ENV": JSON.stringify(mode === "production" ? "production" : "development"),
      global: "globalThis",
    },
    resolve: {
      alias: [
        {
          find: "@",
          replacement: path.resolve(rootDir, "src"),
        },
        {
          find: "react-native-web/dist/cjs/exports/StyleSheet/compiler/createReactDOMStyle.js",
          replacement: path.resolve(
            rootDir,
            "node_modules/react-native-web/dist/exports/StyleSheet/compiler/createReactDOMStyle.js",
          ),
        },
        {
          find: "react-native-web/dist/cjs/exports/StyleSheet/preprocess.js",
          replacement: path.resolve(webDir, "shims/rnwPreprocess.js"),
        },
      ],
      dedupe: ["react", "react-dom", "react-native-web"],
    },
    optimizeDeps: {
      include: ["react-native-web"],
    },
    server: {
      port: 5173,
      fs: {
        allow: [rootDir],
      },
    },
    plugins: [
      rnw({
        // 底部弹层在 @gorhom 里，默认不会被 worklet 插件处理
        exclude: /\/node_modules\/(?!react-native|@react-native|expo|@expo|@gorhom)/,
        babel: {
          plugins: ["react-native-worklets/plugin"],
        },
      }),
    ],
    build: {
      outDir: "dist",
      emptyOutDir: true,
    },
  };
});
