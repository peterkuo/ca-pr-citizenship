# ca-pr-citizenship 專案知識庫

> 最後壓縮日期：2026-12-26
> 本檔為 `ca-pr-citizenship` 專案專屬知識（純標準 Markdown、隨專案 Git 保存；壓縮後維持 ≤ 150 行）。完整規則見 `../webapp-kit/docs/KNOWLEDGE.md`。

## ⚠️ 待裁決衝突／待確認是否過時

（目前無）

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

### 專案願景與「為什麼要做」
- 讓加拿大永久居民與準公民能在 100% 離線、零上傳的環境下，隨時核對 730 天楓葉卡續卡義務與 1,095 天入籍實體居住進度，保護高敏感出入境隱私。

### 🏛️ 不可動憲法原則
- **(A) 類硬地區限定（`CA`）**：嚴格依據加拿大 IRCC 法規（IRPA s. 28 與 Citizenship Act s. 5(1)(c)），結果區與「？」必備非法律意見免責聲明。
- **零上傳隱私底線**：任何出入境日期與備註只留本機瀏覽器與使用者自選匯出檔，絕不寫入網址參數、分享連結或統計請求。
- **無印良品式極簡質感**：遵守 `TASTE.md`，等寬數字防抖動、零廉價 emoji 按鈕、單一主按鈕焦點、刪除與清空提供 Top-Layer Undo。

### 🗣️ 真人關鍵原話摘錄
- `2026-12-26`：「Tracks rolling 5-year PR residency obligation (730 days) and citizenship physical presence (1,095 days with 0.5x pre-PR credit up to 365 days) completely offline so travel history never leaves device.」
- `2026-12-26`：「介面語系：僅提供目標地區英文（en，符合 CA 當地拼字與術語，例如 en-CA 加拿大英文，可選附法文 fr），免硬翻 18 語 UI。」

## 💡 第二層：給人看的技術真相與決策依據

- `2026-12-26`｜**為何離境日與返加日都計為「在加天數」**：依 IRCC 規則，一天內只要有任何時間身處加拿大即計為在加 1 天，故當天來回或只過 1 夜皆為 `0` 天缺席；僅完全待在境外的整日才扣除。重疊旅程會自動聯集合併，避免重複扣天數。
- `2026-12-26`｜**為何 PR 未滿 5 年時不直接判不合格**：依 IRPA s. 28(2)(b)(i)，成為 PR 未滿 5 年者只要在滿 5 年前「仍來得及湊滿 730 天」即屬合規，因此介面同時顯示「目前已累積天數」與「5 年期滿前最多可達天數／剩餘缺席額度」。
- `2026-12-26`｜**為何最早入籍日期採逐日模擬而非單純相減**：時間推進時，5 年視窗尾端的早期 PR 前折抵（0.5×）或舊旅程缺席會同步滾出視窗；本機逐日向前模擬最多 6 年僅約 0.5ms，能給出精確的「繼續留加最早可申請日」。

## ⭐ 第三層：核心決策與踩坑解法

### 關鍵決策
- `2026-12-26`｜**純日期整數運算（`calc.js`）**：所有日期轉為 UTC 整數日號計算，避開北美夏令時間（DST）造成 23 小時日差導致少算 1 天。
- `2026-12-26`｜**加拿大雙語 UI（`en` / `fr`）與 18 語公開名稱分離**：UI 與 `verify.mjs` 鎖定 `en`/`fr` 加拿大官方雙語，同時 `tools/directory-names.json` 填齊 18 語名稱供 `webApps` 批次收錄。

### 踩坑與解法（防重踩）
- `2026-12-26`｜`tools/smoke.mjs` 在 GitHub Actions（Playwright）執行 `file://offline.html` 時報 `ERR_INVALID_ARG_TYPE: The "path" argument must be of type string. Received an instance of URL`｜`offlinePath` 已是 `new URL('../offline.html', import.meta.url)`，第 273 行應直接用 `offlinePath.href` 而非 `pathToFileURL(offlinePath).href` `[promote:global]`

### 🚫 故意不做／已否決方案（Anti-Patterns）
- `2026-12-26`｜**不在主畫面放「帶參數分享」**：避免無意間將敏感出入境紀錄編入 URL 歷史或剪貼簿，只於「？」頂端分享工具純網址。

## 📥 第四層：近期討論收件區（待壓縮）

- `2027-01-01`｜**A 軌 `calculator-kit` 混合架構換代（`v003`）**：核心法定門檻（PR 730 天、PR 前 0.5× 上限 365 天、入籍 1,095 天）接線 `calc-kit.js` + `calc-descriptor.js` BigInt tenths DAG；`calc.js` 保留日期區間聯集合併、閏年夾縮與逐日模擬（高速掃描後經 `engine.evaluate` 權威確認）。
- `2027-01-01`｜**雙閏年 5 年視窗上限為 `1,827` 日**：如 `2020-01-01`–`2024-12-31` 同時含 2020 與 2024 兩個閏日（`366+365+365+365+366 = 1,827`），`descriptor.json` 採 `max: 1827` 避免誤擋合法連續居住紀錄。
- `2027-01-01`｜**`Bill C-6` 規則起始邊界（`2017-10-11`）**：`ruleSets` 自 `2017-10-11` 起生效（開放延續至覆核日以後並搭配 `reviewDue: 2027-01-15` 低調黃條），早於該日明確顯示 `before-rule-window`，不再誤套 1,095 天規則。
- `2027-01-01`｜**手機頂列與 Toast 踩坑**：`.topbar` 若保留 `flex-wrap: wrap` 會在 `390px` 把 `?` 擠至第二行（`106px`）；改 `flex-wrap: nowrap`＋標題省略壓回 `44px`。`#toast` 在 `left: 50%` 無 `width: max-content` 時會被壓縮成巨型多行橢圓球。
- `2027-01-01`｜**`stability-lint` 跨檔展開限制**：`const LAW_META = CaCalc.LAW_META` 無法被靜態 Regex 辨識 6 欄位；需在 `app.js` 顯式列舉 `Object.freeze({ region: CaCalc.LAW_META.region, ... })` 維持零重複來源且達成 0 error / 0 warn。
