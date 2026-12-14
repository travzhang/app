/**
 * iOS 冒烟：启动 App → 必须看到 Welcome to React Native（WDA /source 验文案）。
 */
import { execFileSync } from "node:child_process";

import { IOSDevice } from "@midscene/ios";
import { afterEach, beforeEach, expect, test } from "vitest";

import { APP_ID } from "./constants";
import {
  textFromAccessibilityXml,
  waitForWelcomeScreen,
  WELCOME_TEXT,
} from "./welcome-screen";

process.env.NO_PROXY = [process.env.NO_PROXY, "127.0.0.1", "localhost", "::1"]
  .filter(Boolean)
  .join(",");
for (const key of [
  "ALL_PROXY",
  "HTTP_PROXY",
  "HTTPS_PROXY",
  "all_proxy",
  "http_proxy",
  "https_proxy",
]) {
  delete process.env[key];
}

let device: IOSDevice | undefined;

const wdaHost = process.env.MIDSCENE_WDA_HOST ?? "127.0.0.1";
const wdaPort = Number(process.env.MIDSCENE_WDA_PORT ?? "8100");

beforeEach(async () => {
  device = new IOSDevice({
    wdaHost,
    wdaPort,
  });
  await device.connect();
});

afterEach(async () => {
  const current = device;
  device = undefined;
  if (!current) return;
  try {
    await current.terminate(APP_ID);
  } catch {
    // ignore
  }
  await current.destroy();
});

async function fetchWdaSource(): Promise<string> {
  const res = await fetch(`http://${wdaHost}:${wdaPort}/source`);
  if (!res.ok) {
    throw new Error(`WDA /source HTTP ${res.status}`);
  }
  const body = (await res.json()) as { value?: string };
  return typeof body.value === "string" ? body.value : JSON.stringify(body);
}

test("iOS 打开后进入 Welcome 首屏", async () => {
  if (!device) throw new Error("Device 未初始化");

  await device.launch(APP_ID);

  const blob = await waitForWelcomeScreen(async () =>
    textFromAccessibilityXml(await fetchWdaSource()),
  );

  expect(blob).toContain(WELCOME_TEXT);

  const apps = execFileSync("xcrun", ["simctl", "listapps", "booted"], {
    encoding: "utf8",
  });
  expect(apps).toContain(APP_ID);
});
