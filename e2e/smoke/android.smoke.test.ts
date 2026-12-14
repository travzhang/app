import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

const PACKAGE_ID = process.env.ANDROID_APP_ID ?? "com.yourorgname.app";
const MAIN_ACTIVITY = `${PACKAGE_ID}/${PACKAGE_ID}.MainActivity`;
const WELCOME_TEXT = "Welcome to React Native";
const POLL_MS = 2_000;
const MAX_WAIT_MS = 90_000;

function adb(args: string[], opts?: { allowFail?: boolean }): string {
  try {
    return execFileSync("adb", args, {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch (error) {
    if (opts?.allowFail) {
      return "";
    }
    throw error;
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function dumpUiXml(): string {
  const dir = mkdtempSync(path.join(tmpdir(), "rn-smoke-"));
  const remote = "/sdcard/window_dump.xml";
  const local = path.join(dir, "window_dump.xml");
  try {
    adb(["shell", "uiautomator", "dump", remote], { allowFail: true });
    adb(["pull", remote, local], { allowFail: true });
    return readFileSync(local, "utf8");
  } catch {
    return "";
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function isAppProcessAlive(): boolean {
  const out = adb(["shell", "pidof", PACKAGE_ID], { allowFail: true }).trim();
  return out.length > 0;
}

describe("Android smoke", () => {
  beforeAll(async () => {
    adb(["shell", "am", "force-stop", PACKAGE_ID], { allowFail: true });
    adb(["shell", "am", "start", "-W", "-n", MAIN_ACTIVITY]);
    // Give RN a moment to mount the first screen.
    await sleep(3_000);
  });

  afterAll(() => {
    adb(["shell", "am", "force-stop", PACKAGE_ID], { allowFail: true });
  });

  it("keeps the process alive after launch", () => {
    expect(isAppProcessAlive()).toBe(true);
  });

  it("renders the Welcome to React Native screen", async () => {
    const deadline = Date.now() + MAX_WAIT_MS;
    let xml = "";

    while (Date.now() < deadline) {
      expect(isAppProcessAlive()).toBe(true);
      xml = dumpUiXml();
      if (xml.includes(WELCOME_TEXT)) {
        break;
      }
      await sleep(POLL_MS);
    }

    expect(xml).toContain(WELCOME_TEXT);
  });
});
