# ca-pr-citizenship 接手紀錄

## 目標與分類

- **地區代碼（ISO 3166-1 alpha-2）**：`CA`（Canada），屬 **(A) 類硬法規地區限定**，公開清單 `webApps` 標記 `data-region="CA"`。
- **核心價值**：100% 本機離線計算加拿大楓葉卡（PR）5 年內 730 天居住義務與入籍 5 年內 1,095 天實體居住（含 PR 前合規居留 0.5× 折抵、上限 365 天），旅行紀錄永不離開裝置。
- **發行狀態**：`v001 · Beta`。

## 專案例外與設計決策

- **介面語系（Beta 授權例外）**：介面僅提供加拿大官方雙語 `en`（English (CA)）與 `fr`（Français (CA)），免硬翻 18 語 UI；公開清單 `tools/directory-names.json` 已填齊 18 語系簡短名稱並標註加拿大。
- **分享歸類（R053）**：屬個人隱私試算工具，旅行日期具高度個資敏感性；「Share this tool」按鈕設於「？」說明頁頂端，僅分享工具網址，絕不將任何日期或旅程放入網址參數。
- **離線與歷史相容性**：計算引擎抽離至純函式模組 `calc.js`（瀏覽器載入 `CaCalc`、Node 測試直接匯入），`app.js` 僅使用 `localStorage.getItem`/`setItem`/`removeItem` 搭配 `try/catch` 與 `schemaVersion: 1`，確保 `tools/history.mjs` 封存隔離檢測通過。

## 本機預覽、測試與建置指令

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node --test tools/state-test.mjs
node ../webapp-kit/tools/stability-lint.mjs ca-pr-citizenship --strict
node ../webapp-kit/tools/stability-smoke.mjs ca-pr-citizenship
node tools/preview.mjs
```

## GitHub 儲存庫、Pages 與公開清單狀態

- **儲存庫**：`https://github.com/peterkuo/ca-pr-citizenship`（public，分支 `main`）
- **GitHub Pages**：已啟用 `main` 根目錄，正式網址 `https://peterkuo.github.io/ca-pr-citizenship/`（Pages 建置狀態 `built` / `pages build and deployment` 成功）
- **公開清單投遞**：已透過 `publish-app.mjs ca-pr-citizenship --publish --queue` 排入 `webApps` 公關佇列（請公關批次消化時標註 `data-region="CA"`）。
- **共用測試清單**：已透過 `catalog.mjs --add ca-pr-citizenship "Canada PR & Citizenship Days"` 登記於 `catalog.local`；本機未常駐啟動 4417 服務，欲檢視 `webApps.html` 時執行 `node C:\projects\webApp\webapp-kit\tools\catalog.mjs`。

## 已測項目與待實機項目

- **自動化檢查（全部 PASS）**：
  - `node --test tools/verify.mjs tools/state-test.mjs`：28/28 PASS（含 IRCC 出入境當日計在加、重疊合併、0.5× 上限 365、未滿 5 年 PR 軌跡、閏年、離線隔離、`en`/`fr` 語系）。
  - `node ../webapp-kit/tools/stability-lint.mjs ca-pr-citizenship --strict`：PASS（0 error, 0 warn）。
  - `node ../webapp-kit/tools/stability-smoke.mjs ca-pr-citizenship`：PASS（5/5 gates）。
  - CDP 實機視窗互動檢查（`390×844` 與 `1280×800`、`file://offline.html`）：0 console/page errors、0 水平溢位、Add/Remove/Undo/語系切換正常。
  - `node ../webapp-kit/tools/knowledge-check.mjs ca-pr-citizenship`：PASS（含 1 筆 `[promote:global]` 建議：`template/tools/smoke.mjs` 第 273 行 `offlinePath.href`）。
- **本機環境限制**：此執行環境對 `peterkuo.github.io:443` 連線逾時，改以 `gh api` 確認 GitHub Pages 建置成功；待實際網路環境開啟正式網址或由 GitHub Actions `Verify Web App` 驗證。
- **實機待測**：iPhone Safari 加入主畫面、Android Chrome 安裝與離線重開（Beta 期標註待實機驗收）。

- 2026-12-27 (v002): 依 R105/R154 補齊 `[hidden] { display: none !important; }` / `#toast:not(:popover-open):not(.show)` 防護，`stability-lint` 0 錯誤與 `stability-smoke` 8/8 通過。
