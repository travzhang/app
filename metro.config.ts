import path from "node:path";
import { fileURLToPath } from "node:url";
import { getDefaultConfig, mergeConfig } from "@react-native/metro-config";
import type { MetroConfig } from "@react-native/metro-config";
import {createHarmonyMetroConfig} from "@react-native-oh/react-native-harmony/metro.config.js";

const projectRoot = path.dirname(fileURLToPath(import.meta.url));

console.log(projectRoot, "ppp");

const config: MetroConfig = {
    transformer: {
        getTransformOptions: async () => ({
            transform: {
                experimentalImportSupport: false,
                inlineRequires: true,
            },
        }),
    },
};

export default mergeConfig(getDefaultConfig(projectRoot),createHarmonyMetroConfig({
    reactNativeHarmonyPackageName: '@react-native-oh/react-native-harmony',
}), config);
