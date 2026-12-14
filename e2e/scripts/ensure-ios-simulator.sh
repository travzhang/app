#!/usr/bin/env bash
# 确保有一台 iOS 模拟器在线（CI 里可预先 export SIM_UDID）
set -euo pipefail

pick_simulator() {
  python3 - <<'PY'
import json, subprocess, sys

data = json.loads(
    subprocess.check_output(["xcrun", "simctl", "list", "devices", "available", "-j"], text=True)
)

preferred = ("iPhone 16", "iPhone 15", "iPhone 14", "iPhone")
selected = None

for runtime in sorted(data.get("devices", {}), reverse=True):
    if "iOS" not in runtime and "iphonesos" not in runtime.lower():
        continue
    devices = [
        d for d in data["devices"][runtime]
        if d.get("isAvailable") and "iPhone" in d.get("name", "")
    ]
    if not devices:
        continue
    for name in preferred:
        match = next((d for d in devices if d["name"].startswith(name)), None)
        if match:
            selected = match
            break
    if selected is None:
        selected = devices[0]
    if selected:
        print(selected["udid"])
        print(selected["name"], file=sys.stderr)
        print(runtime, file=sys.stderr)
        sys.exit(0)

sys.stderr.write("未找到可用的 iPhone 模拟器\n")
sys.exit(1)
PY
}

is_booted() {
  local udid="$1"
  xcrun simctl list devices | grep "$udid" | grep -q "(Booted)"
}

if [[ -n "${SIM_UDID:-}" ]]; then
  UDID="$SIM_UDID"
else
  UDID="$(pick_simulator)"
fi

export SIM_UDID="$UDID"

if is_booted "$UDID"; then
  echo "已有 iOS 模拟器在线: $UDID"
  xcrun simctl list devices | grep "$UDID" || true
  # 供后续步骤 / GITHUB_ENV 使用
  if [[ -n "${GITHUB_ENV:-}" ]]; then
    echo "SIM_UDID=$UDID" >> "$GITHUB_ENV"
  fi
  exit 0
fi

if [[ "${CI:-}" == "true" || "${SKIP_EMULATOR_START:-}" == "1" ]]; then
  if [[ "${SKIP_EMULATOR_START:-}" == "1" ]]; then
    echo "SKIP_EMULATOR_START=1 但模拟器未 Boot，尝试 boot: $UDID"
  fi
fi

echo "启动 iOS 模拟器: $UDID"
xcrun simctl boot "$UDID" 2>/dev/null || true
xcrun simctl bootstatus "$UDID" -b

if [[ -n "${GITHUB_ENV:-}" ]]; then
  echo "SIM_UDID=$UDID" >> "$GITHUB_ENV"
fi

echo "iOS 模拟器已开机: $UDID"
