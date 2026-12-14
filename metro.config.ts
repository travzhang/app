import path from "node:path";
import { fileURLToPath } from "node:url";
import { getDefaultConfig, mergeConfig } from "@react-native/metro-config";
import type { MetroConfig } from "@react-native/metro-config";

const projectRoot = path.dirname(fileURLToPath(import.meta.url));

console.log(projectRoot, "ppp");

const config: MetroConfig = {};

export default mergeConfig(getDefaultConfig(projectRoot), config);
