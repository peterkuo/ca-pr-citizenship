# ca-pr-citizenship 專案規則

此為獨立的 GitHub Pages Web App。先讀全域指示指定的共用庫，或相鄰的 ../webapp-kit/AGENTS.md 及其共用章節。無法存取時，讀 [完整規則快照](docs/WEBAPP-RULES.md)。本專案的具體例外優先。用繁體中文溝通。

- 每次施工先依共用開工流程檢查規範更新。已登記時從共用庫執行 `node tools/audit.mjs changes ca-pr-citizenship`，核對收件匣和適用範圍。無可靠基準時重讀完整原文。再按固定順序查本專案的 `README.md`、`docs/HANDOFF.md`、`docs/KNOWLEDGE.md`（**必先完整讀完第一層「願景／憲法／真人原話」與第二層「給人看的技術真相」，絕不擅改真人原話與憲法**）、`docs/RIGHTS.md` 和 Git 工作區；預設嚴格隔離不讀其他專案。保留既有修改。討論定案、出現隱性技術取捨、解坑或換題時依共用庫 `docs/KNOWLEDGE.md` 自動記錄重點並定期壓縮；使用者說「`收尾`」時依共用庫標準收尾 SOP 一次完成交接、知識更新、未提交盤點、釋鎖與共通規範建議。新偏好依共用流程維護，不在多個專案重複改寫。

## 本專案分類與專案例外

- **地區類別與代碼**：**(A) 類硬法規地區限定**，ISO 3166-1 alpha-2 地區代碼為 **`CA`**（Canada），公開清單 `webApps` 標記 `data-region="CA"`。
- **介面語系專案例外（Beta 階段授權）**：依產品定位，UI 介面僅提供目標地區官方雙語——加拿大英文（`en`，English (CA)）與加拿大法文（`fr`，Français (CA)），免強制翻譯 18 語 UI；公開清單用的 `tools/directory-names.json` 仍完整填齊 18 語系簡短名稱並註明適用加拿大。
- **法規與免責聲明**：計算邏輯依據加拿大《移民與難民保護法》IRPA s. 28（PR 滾動 5 年 730 天居住義務）與《公民法》Citizenship Act s. 5(1)(c)（入籍 5 年內 1,095 天實體居住，PR 前合規居留以 0.5× 計、上限 365 天，出入境當日皆計入在加天數）。主結果區與「？」說明頁皆明確標示「僅供本機試算參考，非正式法律／移民意見」。
- **零上傳隱私底線**：所有日期與旅行紀錄僅存於瀏覽器本機儲存與匯出檔案，不得將任何個人日期或旅程寫入 URL 參數、分享連結或 GoatCounter 統計。

## 開發與驗收指令

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node --test tools/state-test.mjs
node tools/preview.mjs
```
