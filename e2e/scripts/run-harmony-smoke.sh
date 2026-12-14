#!/usr/bin/env bash
# 鸿蒙冒烟：起模拟器 → 装 release HAP（内嵌 bundle）→ Midscene vitest
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"

export TMPDIR="${TMPDIR:-/Volumes/Kingston-1TB/tmp}"
export HDC_SERVER_PORT="${HDC_SERVER_PORT:-7035}"
export HARMONY_HOME="${HARMONY_HOME:-/Volumes/Kingston-1TB/HarmonyOS}"
export DEVECO_HOME="${DEVECO_HOME:-${HARMONY_HOME}/DevEco-Studio.app}"
export COMMAND_LINE_TOOLS="${COMMAND_LINE_TOOLS:-${HARMONY_HOME}/command-line-tools}"
export BUILD_MODE="${BUILD_MODE:-release}"
export APP_ID="${APP_ID:-com.yourorgname.app}"

if [[ ! -d "${ROOT}/harmony" ]]; then
  echo "尚未接入 harmony 工程（缺少 ${ROOT}/harmony）" >&2
  exit 1
fi

bash "${ROOT}/e2e/scripts/ensure-harmony-emulator.sh"

HDC="${HDC:-${COMMAND_LINE_TOOLS}/sdk/default/openharmony/toolchains/hdc}"
[[ -x "${HDC}" ]] || HDC="$(command -v hdc)"
export PATH="$(dirname "${HDC}"):${PATH}"
export HDC

HAP="$(find "${ROOT}/harmony/entry/build" -name '*.hap' 2>/dev/null | head -n1 || true)"
if [[ -z "${HAP}" || ! -f "${HAP}" ]]; then
  if [[ "${SKIP_BUILD:-}" == "1" ]]; then
    echo "缺少 HAP" >&2
    exit 1
  fi
  echo "缺少 HAP，先执行 BUILD_MODE=${BUILD_MODE} build:harmony..."
  if ! (cd "${ROOT}" && BUILD_MODE="${BUILD_MODE}" pnpm build:harmony); then
    echo "build:harmony 失败或未配置；请先接入鸿蒙工程" >&2
    exit 1
  fi
  HAP="$(find "${ROOT}/harmony/entry/build" -name '*.hap' | head -n1)"
fi
[[ -n "${HAP}" && -f "${HAP}" ]] || { echo "找不到 HAP" >&2; exit 1; }

echo "安装 ${HAP} (BUILD_MODE=${BUILD_MODE})"
"${HDC}" install -r "${HAP}"

cd "${ROOT}"
pnpm exec vitest run --config e2e/vitest.config.ts smoke/harmony.smoke.test.ts
