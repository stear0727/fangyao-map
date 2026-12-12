// 跨平台的靜態輸出建置：設定 STATIC_EXPORT=1 再執行 next build，結果在 out/
import { spawnSync } from "node:child_process";

const r = spawnSync("npx", ["next", "build"], {
  stdio: "inherit",
  shell: true,
  env: { ...process.env, STATIC_EXPORT: "1" },
});
process.exit(r.status ?? 1);
