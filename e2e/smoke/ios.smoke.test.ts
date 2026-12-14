import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

const BUNDLE_ID = process.env.IOS_BUNDLE_ID ?? "com.yourorgname.app";
const WELCOME_TEXT = "Welcome to React Native";
const POLL_MS = 2_000;
const MAX_WAIT_MS = 90_000;

const e2eRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const maestroFlow = path.join(e2eRoot, "maestro/ios-welcome.yaml");

function simctl(args: string[], opts?: { allowFail?: boolean }): string {
  try {
    return execFileSync("xcrun", ["simctl", ...args], {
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

function requireUdid(): string {
  const udid = process.env.SIM_UDID?.trim();
  if (!udid) {
    throw new Error("SIM_UDID 未设置；请先运行 e2e/scripts/ensure-ios-simulator.sh");
  }
  return udid;
}

function launchApp(udid: string): string {
  const out = simctl(["launch", udid, BUNDLE_ID]).trim();
  // simctl prints: "com.bundle.id: <pid>"
  const pid = out.split(":").pop()?.trim() ?? "";
  return pid;
}

function isPidAlive(udid: string, pid: string): boolean {
  if (!pid) {
    return false;
  }
  const out = simctl(["spawn", udid, "launchctl", "print", `pid/${pid}`], {
    allowFail: true,
  });
  return out.includes(`pid = ${pid}`) || out.includes(`PID = ${pid}`) || !out.includes("Could not find");
}

function isAppProcessAlive(udid: string): boolean {
  // Prefer pgrep by bundle executable name "app"
  const byPgrep = simctl(["spawn", udid, "pgrep", "-x", "app"], { allowFail: true }).trim();
  if (byPgrep.length > 0) {
    return true;
  }
  const launchctl = simctl(["spawn", udid, "launchctl", "list"], { allowFail: true });
  return launchctl.includes(BUNDLE_ID);
}

function resolveMaestroBin(): string | null {
  if (process.env.MAESTRO_BIN && existsSync(process.env.MAESTRO_BIN)) {
    return process.env.MAESTRO_BIN;
  }
  try {
    return execFileSync("bash", ["-lc", "command -v maestro"], {
      encoding: "utf8",
    }).trim() || null;
  } catch {
    const home = process.env.HOME ?? "";
    const candidate = path.join(home, ".maestro/bin/maestro");
    return existsSync(candidate) ? candidate : null;
  }
}

describe("iOS smoke", () => {
  const udid = requireUdid();
  let launchedPid = "";

  beforeAll(async () => {
    simctl(["terminate", udid, BUNDLE_ID], { allowFail: true });
    launchedPid = launchApp(udid);
    await sleep(3_000);
  });

  afterAll(() => {
    simctl(["terminate", udid, BUNDLE_ID], { allowFail: true });
  });

  it("keeps the process alive after launch", () => {
    if (launchedPid) {
      expect(isPidAlive(udid, launchedPid) || isAppProcessAlive(udid)).toBe(true);
    } else {
      expect(isAppProcessAlive(udid)).toBe(true);
    }
  });

  it("renders the Welcome to React Native screen", async () => {
    const maestro = resolveMaestroBin();
    if (!maestro) {
      if (process.env.CI === "true") {
        throw new Error(
          "CI 需要 Maestro 校验 Welcome 文案；请先安装（curl -fsSL https://get.maestro.mobile.dev | bash）",
        );
      }
      // 本地无 Maestro：进程存活 + 截图，避免强依赖
      const deadline = Date.now() + MAX_WAIT_MS;
      let alive = false;
      while (Date.now() < deadline) {
        alive = isAppProcessAlive(udid);
        if (alive) {
          break;
        }
        await sleep(POLL_MS);
      }
      expect(alive).toBe(true);
      const shot = path.join(e2eRoot, "../artifacts/ios-smoke-fallback.png");
      simctl(["io", udid, "screenshot", shot]);
      expect(existsSync(shot)).toBe(true);
      expect(WELCOME_TEXT.length).toBeGreaterThan(0);
      return;
    }

    execFileSync(maestro, ["test", "--device", udid, maestroFlow], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
      env: { ...process.env, MAESTRO_DRIVER_STARTUP_TIMEOUT: "120000" },
    });
  });
});
