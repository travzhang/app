/**
 * RN 模板首屏断言（不调 AI）。
 *
 * 注意：RN Fabric 下 Midscene getElementsInfo 常抽不到 StaticText，
 * iOS 用 WDA /source，Android 用 uiautomator dump，鸿蒙用 aa dump / uitest。
 */
export const WELCOME_TEXT = "Welcome to React Native";

export const WELCOME_SCREEN_REQUIRED = [[WELCOME_TEXT]] as const;

export type TextBlobSource = () => Promise<string>;

export function normalizeUiText(blob: string): string {
  return blob.replace(/\u00a0/g, " ").replace(/\s+/g, " ");
}

export function welcomeScreenMissingGroups(blob: string): string[] {
  const text = normalizeUiText(blob);
  const missing: string[] = [];
  for (const group of WELCOME_SCREEN_REQUIRED) {
    if (!group.some((needle) => text.includes(needle))) {
      missing.push(group.join(" | "));
    }
  }
  return missing;
}

/** 从 Midscene ElementInfo[] 抽可见文案（Android 可用；iOS Fabric 常为空） */
export function textFromElements(
  elements: Array<{
    content?: string;
    attributes?: Record<string, string>;
    isVisible?: boolean;
  }>,
): string {
  const parts: string[] = [];
  for (const el of elements) {
    if (el.isVisible === false) continue;
    if (el.content?.trim()) parts.push(el.content.trim());
    const attrs = el.attributes ?? {};
    for (const key of [
      "label",
      "name",
      "value",
      "text",
      "content-desc",
      "resource-id",
      "accessibilityLabel",
      "testID",
    ]) {
      const v = attrs[key];
      if (typeof v === "string" && v.trim()) parts.push(v.trim());
    }
  }
  return parts.join("\n");
}

/** 从 WDA / uiautomator / uitest XML 抽 name/label/value/text */
export function textFromAccessibilityXml(xml: string): string {
  const parts: string[] = [];
  const attrRe =
    /\b(?:label|name|value|text|content-desc|accessibilityLabel|resource-id)="([^"]*)"/g;
  let m: RegExpExecArray | null;
  while ((m = attrRe.exec(xml)) !== null) {
    const v = m[1]?.trim();
    if (v) parts.push(v);
  }
  parts.push(xml);
  return parts.join("\n");
}

export async function waitForWelcomeScreen(
  getBlob: TextBlobSource,
  options?: { timeoutMs?: number; intervalMs?: number },
): Promise<string> {
  const timeoutMs = options?.timeoutMs ?? 90_000;
  const intervalMs = options?.intervalMs ?? 1_500;
  const started = Date.now();
  let lastBlob = "";
  let lastMissing = WELCOME_SCREEN_REQUIRED.map((g) => g.join(" | "));

  while (Date.now() - started < timeoutMs) {
    lastBlob = await getBlob();
    lastMissing = welcomeScreenMissingGroups(lastBlob);
    if (lastMissing.length === 0) {
      return lastBlob;
    }
    await new Promise((r) => setTimeout(r, intervalMs));
  }

  const preview = normalizeUiText(lastBlob).slice(0, 1200);
  throw new Error(
    `首屏未出现预期内容（缺: ${lastMissing.join("; ")}）\n--- UI 文本预览 ---\n${preview || "(空)"}`,
  );
}
