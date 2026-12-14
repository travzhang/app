/**
 * react-native-web 0.22 去掉了 dist/cjs，也不再导出这两个函数。
 * Reanimated 的 Web 样式更新仍会读它们，这里补上。
 */
export {
  PROPERTIES_STANDARD,
  createBoxShadowValue,
  preprocess,
  preprocess as default,
} from "../../node_modules/react-native-web/dist/exports/StyleSheet/preprocess.js";

const TRANSLATE_PX = new Set(["translateX", "translateY", "perspective"]);
const ANGLE = new Set(["rotate", "rotateX", "rotateY", "rotateZ", "skewX", "skewY"]);

function withUnit(key, value) {
  if (typeof value !== "number") return String(value);
  if (TRANSLATE_PX.has(key)) return `${value}px`;
  if (ANGLE.has(key)) return `${value}deg`;
  return String(value);
}

export function createTransformValue(transform) {
  if (typeof transform === "string") return transform;
  if (!Array.isArray(transform)) return "";
  return transform
    .map((item) => {
      const key = Object.keys(item)[0];
      const value = item[key];
      if (key === "matrix" || key === "matrix3d") {
        const list = Array.isArray(value) ? value.join(",") : value;
        return `${key}(${list})`;
      }
      if (key === "translate") {
        const pair = Array.isArray(value) ? value : [value, 0];
        return `translate(${withUnit("translateX", pair[0])}, ${withUnit("translateY", pair[1])})`;
      }
      return `${key}(${withUnit(key, value)})`;
    })
    .join(" ");
}

export function createTextShadowValue(style) {
  const offset = style.textShadowOffset ?? { width: 0, height: 0 };
  const radius = style.textShadowRadius ?? 0;
  const color = style.textShadowColor ?? "black";
  return `${offset.width ?? 0}px ${offset.height ?? 0}px ${radius}px ${color}`;
}
