# 任務單

狀態：待辦 → 進行中 → 待審查 → 完成
同一時間，**同一個檔案只能有一個 AI 在改**。每個任務都有「負責檔案」。

## 怎麼派任務給 Codex
1. 打開 ChatGPT 桌面 app → Codex，專案資料夾選「桌面 / dance-practice」，模型選 GPT-6.3 Astra
2. 把任務下面「貼給 Codex 的指令」整段複製貼上
3. Codex 做完後，回 Claude 的對話說「TASK-XX 做完了」，Claude 會檢查

---

## 第 1 階段：能用的基本練舞畫面

### TASK-00　建立專案、git　｜　負責：Codex　｜　狀態：完成
負責檔案：無（只做安裝和 git）

已建立 Git 紀錄，新增 package-lock.json 並更新 TASKS.md。建置成功，未修改 App 程式。可在這台 Mac 開啟 http://localhost:5173/ 查看首頁。尚未實測影片播放與鏡頭。

**貼給 Codex 的指令：**
> 請先讀 AGENTS.md 和 TASKS.md，只做 TASK-00。
> 在這個資料夾執行 `git init`、`npm install`，確認 `npm run build` 成功（有錯誤就修正並說明）。
> 然後 `git add -A` 並 commit，訊息：`TASK-00: 初始專案骨架 (by Claude)`。
> 最後執行 `npm run dev`，告訴我要在瀏覽器打開哪個網址，並把 TASKS.md 裡 TASK-00 的狀態改成「完成」、commit。

---

### TASK-01　播放控制列：變速、AB 循環、倒數　｜　負責：Codex　｜　狀態：待辦（TASK-00 完成後）
負責檔案：新增 `src/modules/practice-controls.js`、`src/modules/practice-controls.css`；在 `src/main.js` 加一行啟動。
可以在 `source-player.js` 的 player 介面加方法，但不要改其他部分。

需求：
- 控制列放在 `#source-controls-bar`（原影片視窗底部），半透明、不擋畫面，可收合
- 播放 / 暫停、往前往後 2 秒
- 速度：0.25、0.5、0.75、1、1.25、1.5（上傳檔案保持音調不變）
- AB 循環：按「A」設起點、「B」設終點，循環播放這一段；可清除
- 循環重播前可選倒數 0 / 3 / 5 秒（畫面中央大字倒數）
- 時間軸上標出 A、B 的位置
- 鍵盤快捷鍵：空白鍵播放暫停、← → 前後 2 秒、[ ] 設 A B、- = 調速度
- 上傳檔案和 YouTube 都要能用（YouTube 速度只有固定級距，選不到的就停用）

**貼給 Codex 的指令：**
> 請先讀 AGENTS.md 和 TASKS.md。開始前先處理 Claude 做完的 TASK-02：執行 npm run build，
> 有錯誤就告訴我（簡單的錯誤可以直接修），沒問題就 commit：`TASK-02: 版面完善 (by Claude)`，並把 TASK-02 狀態改成「完成」。
> 接著只做 TASK-01。依照任務裡的需求和負責檔案實作，
> 所有原影片操作都要透過 source-player.js 的 player 介面。
> 做完執行 npm run build 確認沒錯誤，用瀏覽器實際測試，把 TASK-01 狀態改成「待審查」，
> 寫上改了什麼、使用者要怎麼試，然後 commit。

---

### TASK-02　版面完善：全螢幕、iPhone 版面　｜　負責：Claude　｜　狀態：完成
負責檔案：`src/modules/layout.js`、`src/style.css`、`index.html` 的 `<header>` 部分。

需求：
- 每個視窗右上角有「放大」按鈕：只顯示這一個視窗，再按一次回來
- 整頁全螢幕按鈕（Fullscreen API；iPhone 不支援就隱藏）
- 工具列可以收合成一個小按鈕，讓畫面最大
- iPhone 直拿：預設上下排列；橫拿：預設左右排列（使用者手動切過就記住使用者的選擇）
- 觸控也能拖曳分隔線
- 按鈕在手機上要夠大好按

（Claude 做完後，Codex 在下一個任務開始前幫忙 build 測試和 commit。）

**完成紀錄（Claude）**
- 改了：`src/modules/layout.js`、`src/style.css`、`index.html` 工具列多了「全螢幕」「收起 ▲」兩個按鈕
- 每個視窗右上角有「放大／還原」按鈕（由 layout.js 產生，沒有改視窗的 HTML）
- 全螢幕按鈕只在支援的瀏覽器出現（Mac 會有，iPhone 不會）
- 收起工具列後，左上角出現「☰ 工具列」可以叫回來；收起狀態會記住
- 沒手動切過方向時：直式畫面自動上下、橫式自動左右；按過「左右 / 上下」就記住手動選擇
- 手指操作的裝置：按鈕高 44px、分隔線加粗，並有看不見的加大觸控範圍
- 支援 iPhone 瀏海和底部橫條的安全區域
- 使用者怎麼試：拖曳中間分隔線、按「放大」、按「收起 ▲」、按「全螢幕」；把瀏覽器視窗拉成直的看會不會自動變上下

---

### TASK-03　抖音 / TikTok 和其他網址　｜　負責：Codex　｜　狀態：待辦（TASK-01 完成後）
負責檔案：`src/modules/source-player.js`

需求：
- 支援抖音和 TikTok 分享連結（用官方嵌入播放器）
- 支援直接的影片網址（結尾是 .mp4 / .webm / .mov）
- 嵌入播放器不支援的功能（例如變速、跳秒），player 要回報「不支援」，讓控制列把按鈕停用，不要壞掉
- 在介面上提示：要用完整功能（變速、扒舞分析）請下載影片後用「上傳影片」

**貼給 Codex 的指令：**
> 請先讀 AGENTS.md 和 TASKS.md，只做 TASK-03，只改 source-player.js。
> 為 player 介面加一個 `supports(feature)` 方法，讓其他模組知道目前來源支援哪些功能，
> 並讓 practice-controls.js 根據它停用不支援的按鈕（這部分可以改 practice-controls.js）。
> 做完執行 npm run build，把 TASK-03 狀態改成「待審查」並寫上改了什麼、使用者要怎麼試，然後 commit。

---

### TASK-04　上傳到 GitHub，讓 iPhone 也能用　｜　負責：Codex　｜　狀態：完成

新增 `vite.config.js`、`.github/workflows/pages.yml`，更新任務單。推送 main 後會自動部署。已確認 HTTPS 首頁及程式、樣式檔正常。可用 iPhone Safari 開啟 https://angye1010.github.io/dance-practice/ 並允許鏡頭，尚未實機測試。

需求：
- 建立 GitHub repo `dance-practice`，把專案推上去
- 用 GitHub Pages 自動部署（每次推上去就自動更新網站），網址是 https，iPhone 才能開鏡頭
- 注意：免費帳號要用 GitHub Pages，repo 必須是公開的。程式碼裡沒有密碼或個人資料，
  使用者的影片和錄影只存在自己的瀏覽器裡，不會上傳，所以公開沒關係

**貼給 Codex 的指令：**
> 請先讀 AGENTS.md 和 TASKS.md。如果 TASK-02 還沒 commit，先執行 npm run build，沒問題就 commit：`TASK-02: 版面完善 (by Claude)`，並把狀態改成「完成」。
> 接著只做 TASK-04。我的 GitHub 帳號名稱是：angye1010。
> 我看不懂程式，請用最簡單的方式帶我登入：用 GitHub CLI 的 `gh auth login --web`（沒安裝就幫我裝），
> 我只要在瀏覽器輸入驗證碼、按授權就好。登入後把專案推到我的 GitHub 公開 repo `dance-practice`，
> 並設定 GitHub Actions 自動部署到 GitHub Pages（vite.config.js 要設定正確的 base 路徑）。
> 完成後告訴我網站網址，把 TASK-04 狀態改成「完成」並 commit、push。

---

## 第 2 階段（之後再派）
- 錄影＋回放（MediaRecorder，iPhone 用 mp4）
- 對比回放：錄影和原影片同步並排 / 疊影
- 註記＋播放時的透明字幕
- 八拍標記＋BPM

## 第 3、4 階段（之後再派）
疊影模式、延遲鏡子、遠距操作（語音 / 耳機鍵）、骨架比對、自動扒舞、走位
