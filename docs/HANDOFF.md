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

- 2026-12-29 v003 本機候選修正 CA-PR-CITIZENSHIP-P2-001 新增重複旅程未標明本次多扣零日 / CA-PR-CITIZENSHIP-P3-001 說明缺少作品目錄入口。原例、恢復、離線與工具檢查見 T3 wave3 回條。未提交、未發布，待獨立複驗。

- T3 phase9 v003，本機靜態修正 css-grid-unbounded-single-col、css-top-gap-double-safe-area、header-language-select、clipboard-missing-execcommand。網頁與離線測試見 phase9/T3/ca-pr-citizenship.json。LAW_META 與複核提示待查證，未找到原有 reviewDue，未推定日期或更動公式。未提交或發布，待獨立複驗。

## 2027-01-01｜A 軌 `calculator-kit` 同位取代完成（`v003`）

### 三方基準與 R0 驗證
- **線上正式版 (`origin/main`)**：`458b64e` (`v002`)
- **本機前次 HEAD**：`ee22382` (`docs: backfill 2026 LAW-SPEC.md and audit against runtime`)
- **保留之未提交修繕**：T3 wave3（重複旅程提示、R110 `#moreApps`）與 phase9（R100 `#language` 入「？」、`minmax(0,1fr)`、`copyTextWithFallback`、手機 `--top-gap: 12px`）。
- **R0 雙核**：`node tools/check-law-spec.mjs ca-pr-citizenship --require-r0-verified` → PASS（`R0-VERIFIED`，2 來源、5 獨立手算、2 log rows）。

### Parity Matrix（零功能閹割）
| 既有功能／賣點 | 狀態 | 說明 |
| --- | --- | --- |
| PR 730 天滾動／未滿 5 年居住義務（IRPA s. 28） | `improved` | 核心門檻與緩衝/缺口改由 `calculator-kit` BigInt DAG 權威計算 |
| 入籍 1,095 天＋PR 前 0.5× 折抵上限 365 天 | `improved` | 以 tenths 精確整數運算（零浮點），保留 0.5 天精度 |
| 雙閏年 5 年視窗（1,827 天，如 2020-01-01–2024-12-31） | `improved` | 描述檔上限設 `1827`（拒絕 `1828`），承接 `CODEX-REVIEW.md` 實測案例 |
| Bill C-6 生效日邊界（`2017-10-11`） | `corrected` | 2017-10-10 以前明確標示 `before-rule-window`，不再誤套 1,095 天規則 |
| 多筆出入境紀錄、當日來回 0 天、重疊自動聯集合併 | `preserved` | 完整保留於 `calc.js` 轉接層 |
| 新增重複與部分重疊旅程增量提示（`CA-PR-CITIZENSHIP-P2-001`） | `improved` | 新增 `tripOverlapReport()` 精確顯示重疊合併天數與實際新增缺席天數 |
| 進行中旅程、閏年 2/29 夾縮、逐日模擬最早入籍日 | `preserved` | 高速掃描候選日後經 `engine.evaluate` 權威確認（實測約 1.74ms） |
| `Load example`、單筆刪除/清空 Top-Layer Undo、JSON 備份還原 | `preserved` | 保留原儲存鍵 `ca-pr-citizenship.data` 並新增未來 `schemaVersion` 唯讀防護 |
| CSV 匯出 | `improved` | 改用 `CalculatorKit.serializeCsvWithBom`（UTF-8 BOM＋公式注入防護，R190） |
| `en`/`fr` 加拿大雙語、R100 語言收「？」、R110 `#moreApps`、R053 純網址分享 | `preserved` | 嚴守零上傳隱私憲法 |
| `LAW_META` 與 `reviewDue`（`2027-01-15`）低調黃條（R130/R196） | `improved` | 過期自動顯示黃條且維持開放試算；未順延覆核日 |
| 手機頂列單行化與 Toast 排版修正 | `improved` | 手機 `<header>` 由 106px 降至 44px；Toast 不再擠成橢圓球且開「？」時自動隱藏 |
| `offline.html`、`sw.js` 預快取、`manifest.webmanifest` | `preserved` | 已加入 `calc-kit.js`/`calc-descriptor.js`，未變更 `scope`/`start_url`/無新增 `id` |

### 驗收與品質證據
- **單庫編譯與法規驗證**：`node tools/verify-calc-app.mjs ca-pr-citizenship --require-law-spec --smoke` → **OK**（7 Oracles、7 R230 probes、`stability-lint` **0 error / 0 warn**、`stability-smoke` **8/8 gates**）。
- **單元與狀態測試**：`node --test tools/verify.mjs tools/state-test.mjs` → **31/31 PASS**（含 `LAW_META` 同步、CSV BOM/公式注入、`tripOverlapReport`）。
- **三方對拍／變形／故意破壞／遷移與回退**：
  - 三方對拍（舊引擎 × 新引擎 × 獨立 Oracle）：**1,607 組全過**（`regressions=0, unresolved=0, bothWrong=0, invariantFailures=0`，8,035 次性質斷言）。
  - 日期級雙引擎對拍：**400 組全過**（`2017-10-11` 邊界修正已驗證、雙閏年 `1,827 → 1,824` 回歸已驗證）。
  - 變形測試：3/3 PASS；故意破壞測試（Mutation）：10/10 精確攔截。
  - 狀態遷移與雙向回退演練：PASS（`v1` → 升級新增/修改 → 回退新增 → 再升級 4 筆零遺失，且未來 `schemaVersion: 99` 唯讀不覆寫）。
- **雙端截圖實檢（評審團 2.1 自評：94 / 100，0 P0 / 0 P1）**：
  - 桌機 `1280×800`：`header=44px`、`shRatio=1.04`、零溢位、零小鈕、EN/FR 皆無溢位。
  - 手機 `390×844`：`header=44px`（修正前 106px）、`shRatio=1.83`、零溢位、零小鈕、重複與部分重疊 Toast 皆清晰不重疊、`#help` 彈窗開合正常。
- **待回報母版／法規書建議（`ca-pr-citizenship` 尚未 enroll `audit.mjs`，留待主控統一登錄）**：
  1. `calculator-kit` 缺乏原生「日期區間聯集合併（interval union）＋滾動 5 年視窗逐日模擬」原語，建議新增供居住／簽證天數類 App 共用。
  2. `docs/LAW-SPEC.md` 欄位範圍 `0..1826` 建議修正為 `0..1827` 以涵蓋雙閏年 5 年視窗（如 `2020-01-01`–`2024-12-31`）。
  3. 永久條文類（非年度稅表）之 `ruleSets` 建議在文件明訂「不鎖死 `toExclusive`、保留 `LAW_META.effectiveTo` 與 `reviewDue`」，避免系統日期進入隔年後鎖死使用者。
