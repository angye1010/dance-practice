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

### TASK-01　播放控制列：變速、AB 循環、倒數　｜　負責：Codex　｜　狀態：完成（Claude 已審查）

**實作紀錄（Codex）**
- 新增 `src/modules/practice-controls.js`、`src/modules/practice-controls.css`，在 `src/main.js` 啟動。擴充 `src/modules/source-player.js` 的速度、事件與控制列介面，在 `src/modules/icons.js` 補上播放、暫停、跳秒、倒數與收合圖示。
- 上傳影片或載入 YouTube，選 0.75×，播放時按 A，幾秒後按 B。用計時器選 0、3 或 5 秒，檢查是否回到 A 再播放。按叉號清除循環，右側箭頭收合或展開。
- 建置成功。在 Chrome 以本機測試影片與 YouTube 實測播放、變速與循環，另測跳秒、快捷鍵、倒數及取消、時間軸與收合。檢查 Cloud Dancer、Peach Dust、自訂深色與手機觸控尺寸。尚未在 Safari 或實體 iPhone 測試。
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

**Claude 審查（12/14）**
- 實測上傳影片：播放、跳秒、AB 循環、3 秒倒數、時間軸 A/B 標記都正常
- 修正：按下狀態的按鈕（A、B、播放）在 Cloud Dancer 主題下太暗看不清楚，改成亮白底（practice-controls.css）
- 待使用者在 iPhone Safari 實測，特別是 YouTube 影片的播放按鈕和變速

**貼給 Codex 的指令：**
> 請先讀 AGENTS.md 和 TASKS.md。開始前先處理 Claude 做完的 TASK-02b：執行 npm run build，有錯誤就告訴我
> （簡單的錯誤可以直接修），沒問題就 commit：`TASK-02b: 介面重新設計、主題顏色 (by Claude)` 並 push，把 TASK-02b 狀態改成「完成」。
> 接著只做 TASK-01，介面要照 AGENTS.md 的「設計規範」。依照任務裡的需求和負責檔案實作，
> 所有原影片操作都要透過 source-player.js 的 player 介面。
> 做完執行 npm run build 確認沒錯誤，用瀏覽器實際測試，把 TASK-01 狀態改成「待審查」，
> 寫上改了什麼、使用者要怎麼試，然後 commit 並 push（網站會自動更新）。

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

### TASK-02b　介面重新設計＋主題顏色　｜　負責：Claude　｜　狀態：完成

**完成紀錄（Claude）**
- 改了：`index.html`、`src/style.css`、`src/main.js`、`src/modules/camera.js`、`src/modules/layout.js`；
  新增 `src/modules/icons.js`、`src/modules/theme.js`
- 淺色主題，預設 PANTONE 11-4201 Cloud Dancer；整個介面的顏色都由主題色自動推算
- 工具列的調色盤按鈕打開「主題顏色」面板：
  - Pantone 2026 色票：Cloud Dancer、Raindrops on Roses、Peach Dust、Lemon Icing、Ice Melt、Nimbus Cloud
  - 光譜自訂：顏色方塊＋色相條＋色碼輸入
  - 「收藏」把自訂顏色存進「我的色票」（點右上角 × 刪除）
  - 「重設為預設」回到 Cloud Dancer；選擇會記住
  - 很淡的顏色當背景、鮮豔的顏色當重點色、很深的顏色自動變深色模式
- 工具列分「原影片」「鏡頭」「版面」三區，線條圖示；空白畫面有說明和大按鈕
- App 名稱改為 CueRina Dance Studio
- 已用桌機、手機尺寸，和 Cloud Dancer／Raindrops on Roses／Peach Dust／深色共四種主題截圖檢查過

---

### TASK-03　抖音 / TikTok 和其他網址　｜　負責：Codex　｜　狀態：完成（Claude 已審查）

**Claude 審查（12/14）**
- 程式結構良好：supports() 讓控制列自動停用不支援的按鈕，切換影片時不會被舊的 YouTube 請求干擾
- 待使用者實測：抖音嵌入網址（open.douyin.com/player）、TikTok 播放、iPhone Safari

**實作紀錄（Codex）**
- `src/modules/source-player.js` 新增官方嵌入播放器、影片直連、分享文字解析和 `supports(feature)`。短網址若無法自動展開，可依提示開啟並複製轉址後的完整網址。
- `src/modules/practice-controls.js` 依來源停用按鈕與快捷鍵。抖音與 TikTok 預設收起練習列，直接按影片播放。TikTok 回傳控制訊號後才開放對應功能。
- 試用方式：貼上含影片編號的抖音或 TikTok 網址，點「載入」，展開練習列確認變速停用。再換成可播放的 MP4 直連，確認能跳秒、變速與設定 AB。
- 建置通過。Chrome 實測 MP4 播放和變速、YouTube 控制恢復、TikTok 官方畫面載入。TikTok 控制回報僅用模擬訊號驗證。抖音、MOV、WebM 已檢查網址辨識，未驗證實際播放。短網址轉址與 iPhone Safari 仍待實測。
負責檔案：`src/modules/source-player.js`

需求：
- 支援抖音和 TikTok 分享連結（用官方嵌入播放器）
- 支援直接的影片網址（結尾是 .mp4 / .webm / .mov）
- 嵌入播放器不支援的功能（例如變速、跳秒），player 要回報「不支援」，讓控制列把按鈕停用，不要壞掉
- 在介面上提示：要用完整功能（變速、扒舞分析）請下載影片後用「上傳影片」

**貼給 Codex 的指令：**
> 開始前：如果 `git status` 有 Claude 改過還沒存的檔案，先 npm run build，沒問題就 commit：`Claude 審查修正 (by Claude)` 並 push。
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

### TASK-05　Logo 和 App 圖示　｜　負責：Codex　｜　狀態：完成（Claude 已審查，後續見 TASK-05b）

**Claude 審查（12/14）**
- 已檢查：工具列 logo 在 Cloud Dancer、Raindrops on Roses、深色主題都清楚；網站上的 favicon、主畫面圖示路徑正確
- 問題：「CueRina」手寫字用的是 Mac / iPhone 內建字型 Snell Roundhand，Windows 和 Android 沒有這個字型，
  會變成一般粗體字（Windows 甚至可能變成 Comic Sans）→ 開 TASK-05b 把文字轉成 SVG 外框

**實作紀錄（Codex）**
- 定稿採用 C「心羽」與 B 的 Snell Roundhand 手寫字，修順天鵝頸、愛心羽翼與星芒間距。比較頁在 `design/logo-options.html`。
- 新增 `src/assets/logo.svg`、`public/favicon.svg`、`public/apple-touch-icon.png`（180px）、`public/icon-512.png`，更新 `index.html` 和 `src/style.css`。工具列圖形隨主題變色，主畫面圖示採 Cloud Dancer 底色。
- 建置通過。已用 Mac Chrome 檢查 24px 標誌、三款淺色及深色主題。在 Mac 拉寬視窗看左上角與分頁，切換主題確認變色。iPhone 可用 Safari 分享選單加入主畫面，尚未實機驗證。缺少手寫字型的裝置會用替代字體。
負責檔案：新增 `public/` 裡的圖示檔、`src/assets/logo.svg`；`index.html` 的 `<head>` 和 `.brand-mark`；
`src/style.css` 裡 `.brand`、`.brand-mark` 相關樣式。

需求：
- 為 **CueRina Dance Studio** 設計 logo：一個圖形標誌（放在名字左邊）＋文字標準字
- 風格：精緻、簡潔、有舞蹈感（律動、轉圈、腳尖、提示 cue、鏡子都可以參考），適合淺色的 Pantone Cloud Dancer 系列配色
- 圖形標誌用 SVG，顏色用 `currentColor` 或 CSS 變數 `var(--accent)`，使用者換主題色時 logo 要跟著換色
- 小尺寸（工具列 24px）也要清楚，不要太多細節
- 輸出：
  - `src/assets/logo.svg`（圖形標誌）
  - `public/favicon.svg`（瀏覽器分頁圖示）
  - `public/apple-touch-icon.png`（180×180，iPhone 加到主畫面的圖示，底色用 Cloud Dancer #F0EEE9）
  - 也可以做 `public/icon-512.png` 備用
- 把工具列 `.brand-mark` 換成新的 logo，`<head>` 加上 favicon 和 apple-touch-icon
- 先給使用者 2～3 個方向的草圖（可以存成 `design/logo-options.html` 讓她用瀏覽器打開比較），她選好再做正式版

**貼給 Codex 的指令：**
> 開始前：如果 `git status` 有 Claude 改過還沒存的檔案，先 npm run build，沒問題就 commit：`Claude 審查修正 (by Claude)` 並 push。
> 請先讀 AGENTS.md 和 TASKS.md，只做 TASK-05。先設計 2～3 個 logo 方向，做成 design/logo-options.html，
> 每個方向都在淺色（Cloud Dancer、Raindrops on Roses、Peach Dust）和深色底上各展示一次、也展示 24px 小尺寸，然後打開給我看，等我選。
> 我選好之後再做正式版，依照任務裡的輸出清單完成。
> 做完執行 npm run build，把 TASK-05 狀態改成「待審查」，寫上改了什麼、我要怎麼看，然後 commit 並 push。

---

### TASK-05b　Logo 文字轉成 SVG　｜　負責：Codex　｜　狀態：待審查

**實作紀錄（Codex）**
- 用 macOS Core Text 將 Snell Roundhand Bold 的 CueRina 手寫字轉為 `src/assets/wordmark.svg`，略加粗細筆畫。只含圖形路徑，不需安裝字型或新增套件。
- 更新 `index.html` 和 `src/style.css` 的品牌區，保留讀屏名稱、主題配色、DANCE STUDIO 小字與原有小螢幕隱藏規則。
- 用電腦開啟網站並拉寬視窗，查看左上角手寫字，切換主題後再縮窄視窗。建置通過，Mac Chrome 已檢查三種淺色、深色和 390px 寬度隱藏效果。尚未在 Windows、Android 實機驗證。
負責檔案：`src/assets/`、`index.html` 的 `.brand`、`src/style.css` 的 `.brand` 相關樣式

需求：
- 把「CueRina」手寫字（目前靠 Snell Roundhand 字型）轉成 SVG 外框路徑，存成 `src/assets/wordmark.svg`，
  讓 Windows、Android 等沒有這個字型的裝置看起來一模一樣
- 顏色一樣跟主題走（`currentColor` / mask），「DANCE STUDIO」小字可以保留一般文字
- 在 Mac 上用 Snell Roundhand 轉外框（例如用 macOS 內建工具或 opentype 類的方法），不要新增會打包進網站的 npm 套件
- 小螢幕隱藏 logo 的規則不變

**貼給 Codex 的指令：**
> 開始前：如果 `git status` 有 Claude 改過還沒存的檔案，先 npm run build，沒問題就 commit：`Claude 審查修正 (by Claude)` 並 push。
> 請先讀 AGENTS.md 和 TASKS.md，只做 TASK-05b。
> 做完執行 npm run build，把 TASK-05b 狀態改成「待審查」，寫上改了什麼、我要怎麼看，然後 commit 並 push。

---

## 第 2 階段：錄影、回放、註記

### TASK-06　錄影＋對比回放　｜　負責：Codex　｜　狀態：完成（Claude 已審查）

**Claude 審查（12/14）**
- 用模擬鏡頭實測：錄影、存檔、「我的錄影」清單（縮圖、時間、原片區間）、對比回放都正常；兩邊同步誤差約 0.08 秒
- 新增：對比回放時鏡頭視窗左上角顯示「錄影回放」標籤（recorder.css）
- 待使用者實測：iPhone 錄影（mp4）、下載後存到照片、實體鏡頭畫質

**實作紀錄（Codex）**
- 新增 `src/modules/recorder.js`、`src/modules/recorder.css`，在 `src/main.js` 啟動，`camera.js` 增加鏡像狀態讀取。直接錄製原始鏡頭串流，不含音訊與鏡像。錄影、縮圖、原片區間與變速紀錄存在本機 IndexedDB。
- 透過 player 事件同步回放。控制列沒有公開 AB 事件，因此在按 A 時向 player 取得時間，錄影前讀取 B 按鈕的啟用狀態，未改動控制列。
- 試用：載入原影片、開啟鏡頭，按紅色圓鈕開始、方鈕停止。點「我的錄影」選縮圖，試暫停、變速、鏡像及回到鏡頭。重新整理後先載入同一支原片再選錄影，否則可單獨回放。清除網站資料前請先下載。
- 建置成功。Mac Chrome 模擬鏡頭 1920×1080 搭配 MP4 直連實測錄影、WebM 下載、刪除、重新整理後保留、AB 起點與跨循環回放、暫停、變速、鏡像及返回。回放會依原片時間校準，可能有短暫誤差，錄製時原片停頓的片段可能跳過。未實測實體鏡頭、iPhone Safari 存到照片及嵌入平台的同步。
負責檔案：新增 `src/modules/recorder.js`、`src/modules/recorder.css`；掛在 `#camera-overlay`；在 `src/main.js` 加一行啟動。
可以在 `camera.js` 加「目前鏡像狀態」之類的讀取方法，但不要改其他部分。

需求：
- 鏡頭視窗上有圓形紅色錄影鈕（浮在影片上，照設計規範）
- 按錄影時：記下「原影片當下的時間」，如果原影片是暫停的就同時開始播放（有 AB 循環就從 A 開始）
- 錄影格式：Safari / iPhone 用 mp4，其他瀏覽器用 webm（用 MediaRecorder.isTypeSupported 判斷）；畫質用鏡頭的原始解析度
- 錄好的每一段（take）存在 IndexedDB，關掉網頁再打開還在；可以刪除、可以下載（iPhone 下載後可存到照片）
- 「我的錄影」清單：縮圖、日期時間、長度、錄的是原影片哪一段
- **對比回放**：選一段錄影 → 原影片自動跳到當時的時間，兩邊同步播放（鏡頭視窗改播錄影）
  - 對比回放時也能用控制列的變速、暫停，兩邊要一起動
  - 可以切回即時鏡頭
- 錄影時畫面上顯示紅點和錄影時間
- 鏡像：錄下來的檔案是「沒鏡像」的真實畫面，回放時照目前鏡像設定顯示

**貼給 Codex 的指令：**
> 開始前：如果 `git status` 有 Claude 改過還沒存的檔案，先 npm run build，沒問題就 commit：`Claude 審查修正 (by Claude)` 並 push。
> 請先讀 AGENTS.md 和 TASKS.md，只做 TASK-06。原影片的操作一律透過 player 介面；需要和控制列同步時，用 player 的事件，不要直接改 practice-controls.js 的內部。
> 做完執行 npm run build，用 Chrome 實測錄影、存檔、重新整理後還在、對比回放同步。把 TASK-06 狀態改成「待審查」，寫上改了什麼、使用者要怎麼試，然後 commit 並 push。

---

### TASK-07　註記＋播放時的透明字幕　｜　負責：Claude　｜　狀態：完成
負責檔案：新增 `src/modules/notes.js`、`src/modules/notes.css`；掛在原影片視窗。

需求：
- 在目前時間加註記（例如「這裡手要更高」「第二個八拍轉身」），可以設定顯示幾秒
- 播放到那個時間時，畫面上出現透明底的字幕提醒
- 註記清單：點一下跳到那個時間、可編輯、可刪除
- 每支影片各自存自己的註記（上傳檔案用檔名＋長度辨識，網址用網址辨識）

**完成紀錄（Claude）**
- 新增 `src/modules/notes.js`、`src/modules/notes.css`；`src/main.js` 加一行啟動
- `source-player.js` 的 player 介面新增 `getSourceKey()`（每支影片的識別碼，上傳檔案＝檔名＋大小、網址＝網址、YouTube／TikTok／抖音＝影片編號）
- `icons.js` 新增 `note`、`trash` 圖示
- 原影片右上角有「註記」按鈕（數字＝註記數量），或按鍵盤 N 直接新增
- 字幕在控制列上方；控制列收起或淡出時，字幕自動往下移
- 註記清單：點時間跳過去、直接改文字、改顯示秒數、刪除；目前正在顯示的那則會亮起來
- 抖音這類拿不到播放時間的來源，會顯示說明，不能加註記
- 已用桌機、手機尺寸實測：新增、字幕出現、重新整理後註記還在
- 使用者怎麼試：上傳影片 → 播放到某個地方按 N（手機按右上角註記按鈕）→ 打字按 Enter → 倒回去播放，看字幕有沒有出現
- **給 Codex**：TASK-07 的檔案請一起 build、commit（可以併在 TASK-06 的 commit 裡，或另外 commit `TASK-07: 註記＋字幕 (by Claude)`）

### TASK-08　八拍標記＋BPM　｜　負責：Codex　｜　狀態：完成（Claude 已審查）

**Claude 審查（12/14）**
- 用 128 BPM 的測試音樂實測：自動抓到 128 BPM、第一拍 0.40 秒，完全正確；播放時拍數顯示（例如「2 – 5」）和時間軸八拍刻度都正確
- 已知小問題（之後再改）：原影片視窗的「八拍」「註記」面板可以同時打開、會疊在一起
- 待使用者實測：真實 K-pop 歌曲（切分音、前奏沒鼓）、iPhone 節拍器聲音

**實作紀錄（Codex）**
- 新增 `src/modules/beats.js`、`src/modules/beats.css`，在 `src/main.js` 啟動。`source-player.js` 提供讀取媒體的方法，`practice-controls.js` 加入時間軸刻度和 AB 對齊。設定按影片識別碼保存在 localStorage。
- 載入影片，按原片右上角的計時器「八拍」→「自動抓拍子」。也可以跟拍按 T 或點「打拍子」，在重拍按「這裡是 1」，再微調 BPM 和前後位置。試開關拍數、節拍器與音量，設定 A、B 檢查是否對齊八拍開頭（預設開）。
- 準確度測試：自行編排三段固定速度、含鼓組、低音、和弦與旋律的合成音樂。先以原始 WAV 測試，三段 BPM 和起拍均符合設定。再用 Chrome 將同一批音樂錄成約 20 秒的 WebM／Opus 影片，上傳後按自動分析，以下為畫面顯示精度的結果。

| 設定 BPM | 測得 BPM | 設定第一拍 | 測得第一拍 | 起拍絕對誤差 |
| --- | --- | --- | --- | --- |
| 78 | 78 | 0.37 秒 | 0.38 秒 | 0.01 秒 |
| 116 | 116 | 0.62 秒 | 0.63 秒 | 0.01 秒 |
| 156 | 156 | 0.23 秒 | 0.23 秒 | 0.00 秒 |

- Chrome 另測約每半秒按一次 T 得到 120.3 BPM、微調與重載保存、AB 對齊、節拍器音訊事件（每八拍一次高音）及手機尺寸。未實測 iPhone、喇叭聽感、商業歌曲或變速演奏。
- 分析需讀取整個檔案並解碼，取前兩分鐘估算固定速度。長片可能受記憶體限制，弱重拍、切分音或變速歌曲可能辨識成半速、倍速或抓錯第 1 拍。直連需允許跨來源讀取，YouTube 請手動打拍。無法取得時間的嵌入來源用獨立計時，暫停或跳轉後需重新定位。
負責檔案：新增 `src/modules/beats.js`、`src/modules/beats.css`；在 `src/main.js` 加一行啟動。
可以修改 `practice-controls.js` / `.css`（時間軸刻度、AB 對齊八拍），也可以在 player 介面加方法。

需求：
- **自動抓拍子**（上傳檔案、影片直連）：解析音訊，算出 BPM 和第一拍的位置；分析時顯示進度，不能卡住畫面（用 OfflineAudioContext 或分段處理）
- **手動校正**（所有來源都能用，YouTube 只能手動）：
  - 跟著音樂按 T 打拍子（tap tempo）算 BPM
  - 「這裡是 1」：把目前時間設成某個八拍的第 1 拍
  - 微調：拍子整體往前／往後移 0.01～0.05 秒，BPM ±0.1
- **顯示**：原影片角落顯示目前是第幾個八拍、第幾拍（例如「3 – 5」），可以開關；時間軸上每個八拍的開頭畫刻度
- **AB 對齊八拍**：設 A、B 時可以選擇自動對齊到最近的八拍開頭（開關，預設開）
- **節拍器**：可開關的「答」聲，跟著拍子響，第 1 拍音比較高，音量可調
- 每支影片各自存（用 `player.getSourceKey()`），存在 localStorage
- 介面照 AGENTS.md 設計規範，浮在影片上的部分用深色半透明

**貼給 Codex 的指令：**
> 開始前：如果 `git status` 有 Claude 改過還沒存的檔案，先 npm run build，沒問題就 commit：`Claude 審查修正 (by Claude)` 並 push。
> 請先讀 AGENTS.md 和 TASKS.md，只做 TASK-08。自動抓拍子請先用 2～3 種不同速度的音樂測試準確度，結果寫在完成紀錄裡。
> 做完執行 npm run build，把 TASK-08 狀態改成「待審查」，寫上改了什麼、使用者要怎麼試，然後 commit 並 push。

---

## 第 3 階段：對照練習的進階工具

### TASK-09　疊影模式＋延遲鏡子　｜　負責：Claude　｜　狀態：完成
負責檔案：新增 `src/modules/ghost.js`、`src/modules/ghost.css`、`src/modules/delay-mirror.js`；在 `src/main.js` 加一行啟動。

需求：
- **疊影**：把原影片半透明疊在自己的鏡頭畫面上（透明度可調、可以拖曳／縮放位置對齊身體），只適用上傳檔案和影片直連
- **延遲鏡子**：鏡頭畫面延遲 3／5／8 秒顯示，跳完一段直接回頭看自己，不用錄影
- 兩個都要照顧到 iPhone 的記憶體（降低解析度和張數）

**完成紀錄（Claude）**
- 新增 `src/modules/ghost.js`、`src/modules/ghost.css`、`src/modules/delay-mirror.js`；`src/main.js` 加兩行啟動；`icons.js` 新增 `layers`、`move`、`history`
- 疊影：鏡頭視窗右上角「疊影」按鈕 → 原影片半透明疊在鏡頭上；透明度、大小、黑白、鏡像；「調整位置」可拖曳、雙指／滾輪縮放；設定會記住。只支援上傳檔案、影片直連
- 延遲鏡子：鏡頭視窗右上角「延遲」按鈕 → 關／3／5／8 秒；手機 480 寬 15 張／秒、電腦 640 寬 24 張／秒，舊畫面立即釋放；切到背景自動停止
- 疊影在錄影按鈕下層，不會擋到點擊；鏡頭視窗改成 overflow: clip，疊影拖到框外時視窗不會歪掉
- 已用桌機、手機尺寸實測：疊影、調整位置、延遲 3 秒（準備中倒數 → 開始顯示）
- **給 Codex**：TASK-09 的檔案請一起 build、commit（可以併在 TASK-08 的 commit 裡，或另外 commit `TASK-09: 疊影＋延遲鏡子 (by Claude)`）

### TASK-10　遠距操作：語音、耳機按鍵　｜　負責：Claude　｜　狀態：完成
負責檔案：新增 `src/modules/remote.js`、`src/modules/remote.css`；`index.html` 工具列加一個按鈕；`practice-controls.js` 只加一行（公開 A 點時間）

需求：
- 語音指令（中文）：播放／暫停／再一次（回到 A）／倒退／慢一點／快一點／原速／開始錄影／停止錄影
- 藍牙耳機、線控按鍵（Media Session）：播放暫停、下一首＝再一次、上一首＝倒退
- 執行指令時畫面中央出現大字提示，離很遠也看得到
- 有設定倒數時，用語音或耳機開始播放也要先倒數

**完成紀錄（Claude）**
- 新增 `src/modules/remote.js`、`src/modules/remote.css`；工具列新增麥克風按鈕；`icons.js` 新增 `mic`、`headphones`；
  `practice-controls.js` 的 marks() 公開 `bar.dataset.loopA / loopB`；`main.js` 加一行啟動
- 語音（Web Speech API，zh-TW，連續聽取、斷掉自動重開）：播放、暫停／停、再一次（回到 A，沒有 A 就倒退 5 秒）、倒退、慢一點、快一點、原速、開始錄影、停止錄影
- 耳機按鍵（Media Session）：播放／暫停、下一首＝再一次、上一首＝倒退；翻頁器 PageDown＝再一次、PageUp＝倒退
- 指令都透過控制列按鈕執行，所以倒數、AB 循環照樣有效；執行時畫面中央出現大字提示
- 已用模擬語音實測：播放、慢一點（1→0.75×）、再一次回到 A、暫停、PageDown 都正確
- 限制：語音辨識要網路；音樂太大聲會聽不清楚；耳機按鍵只對上傳影片有效（YouTube 不支援）；iPhone 上開麥克風時音樂可能會變小聲，需實機確認
- **給 Codex**：TASK-10 的檔案請一起 build、commit（可以併在 TASK-11 的 commit 裡，或另外 commit `TASK-10: 遠距操作 (by Claude)`）

---

### TASK-11　骨架偵測基礎（MediaPipe）　｜　負責：Codex　｜　狀態：完成（Claude 已審查）

**Claude 審查（12/14）**
- 架構很好：偵測放在背景執行緒（worker），沒人訂閱就停止；模型、wasm 都在自己網站，影像不外傳
- 對外介面 subscribe／normalizeLandmarks／boneAngle 清楚，TASK-12～14 直接用
- 注意：模型檔共約 30MB，只在第一次打開「骨架」時下載；手機用行動網路時會比較久
- 待使用者實測：iPhone 每秒能偵測幾次、發不發燙

**實作紀錄（Codex）**
- 新增 `src/modules/pose.js`、`pose.css`，`src/main.js` 啟動，`icons.js` 補骨架圖示，`source-player.js` 讓有跨來源授權的直連可讀取畫面，無授權時回到一般播放。更新 package.json 與鎖檔。MediaPipe 1.4.0、WASM、Lite／Full 模型、授權及背景偵測程式放在 `public/models/`，影像只在裝置處理。更新套件時需同步更新本站的程式與 WASM。
- 用法：上傳多人影片或載入允許讀取的直連，開啟鏡頭，在兩個視窗右側各按「骨架」。可測試翻轉鏡像、暫停、切換影片和錄影。再按一次關閉。YouTube 等嵌入來源無法讀取畫面。
- `window.app.pose` 提供 subscribe、status、onStatus、configure、boneAngle、normalizeLandmarks，見 pose.js 註解。預設 Lite、上限每秒 20 次。原片最多 8 人，鏡頭 1 人；每人 33 點。無訂閱就停止背景執行緒。寬幅原片分區辨識再合併，人物順序不等於固定身分。

**效能測試（MacBook Pro，Chrome 無頭模式，本機網站，Lite、GPU）**
- 實體鏡頭與 [cottonbro studio 的三人舞](https://www.pexels.com/video/group-of-three-hip-hop-dancers-10264813/) 同開約 12.5 秒。載入從訂閱到第一筆結果，含初始化；速度以首末回報間隔計算，含無人畫面。已暖機，未計網站下載時間。測試影片沒有加入專案。

| 來源 | 首次回報 | 回報次數 | 平均每秒偵測 |
| --- | --- | --- | --- |
| MacBook Pro 內建鏡頭 1920×1080、30 fps | 0.88 秒 | 175 | 15.1 次 |
| 三人舞影片 4096×2160 | 0.34 秒 | 180 | 14.8 次 |

- 影片 162 次回報 3 人，18 次回報 2 人。這是人數統計，不能代表關節正確率。單獨測試三人舞約每秒 15.0 次。開發初次 GPU 冷啟動曾約 5 秒。
- 另測 Full、頻率調整、模擬 GPU 不可用後切到 CPU、跨來源直連、取消訂閱。用模擬鏡頭在雙路開啟時錄影 5.2 秒並存檔成功，Chrome 回報播放 197 格、掉格 0。實體鏡頭測試未錄影。
- 限制：重疊、遠景及快速移動可能漏人、重複或連錯關節。未實測 8 人、iPhone Safari 的 15 次目標或離線重新開站。首次載入需網路，離線仍需網站與檔案已備妥。
負責檔案：新增 `src/modules/pose.js`、`src/modules/pose.css`；`public/models/`（模型檔）；在 `src/main.js` 加一行啟動。
可以新增 npm 套件 `@mediapipe/tasks-vision`。

這是之後「骨架比對、自動扒舞、走位」三個功能共用的基礎，請把介面設計好、寫清楚註解。

需求：
- 用 MediaPipe Pose Landmarker 偵測人體 33 個關節點
- 可以同時偵測：「我的鏡頭」（即時）和原影片（只限上傳檔案、影片直連）
- 多人：原影片最多 8 人（之後走位要用），鏡頭 1 人
- 模型和 wasm 檔放在 `public/` 自己的網站裡，不從外部網站載入（隱私、離線也能用）；先用 lite 模型，保留切換 full 模型的設定
- 優先用 GPU，不支援就自動改用 CPU；偵測頻率可調，iPhone 目標每秒至少 15 次
- 只在有人需要時才跑（沒有任何功能訂閱時完全不運算，省電）
- 對外介面（給之後的功能用），至少要有：
  - `pose.subscribe(target, callback)` → target 是 `'camera'` 或 `'source'`；callback 收到 `{ time, people: [{ landmarks, worldLandmarks, score }] }`；回傳取消訂閱的函式
  - `pose.status` 和狀態變化事件（載入中、執行中、錯誤）
  - 工具函式：兩條骨頭的夾角、把關節座標正規化（以臀部中心為原點、身高為單位）
- 每個視窗加一個「骨架」開關（照 AGENTS.md 設計規範），打開時在畫面上畫出骨架線，用來確認偵測正確；畫骨架時要考慮鏡像
- 不能讓原本的播放、錄影變卡

**貼給 Codex 的指令：**
> 開始前：如果 `git status` 有 Claude 改過還沒存的檔案，先 npm run build，沒問題就 commit：`Claude 審查修正 (by Claude)` 並 push。
> 請先讀 AGENTS.md 和 TASKS.md，只做 TASK-11。做完請實測：電腦鏡頭、一支多人舞蹈影片，記錄每秒偵測幾次、載入要幾秒，寫在完成紀錄裡。
> 做完執行 npm run build，把 TASK-11 狀態改成「待審查」，寫上改了什麼、使用者要怎麼試，然後 commit 並 push。

---

## 第 4 階段：骨架應用

### 共通原則：影片有「運鏡」時怎麼辦
舞蹈影片常有推近拉遠、左右跟拍、切鏡頭、換角度。TASK-12～14 都要照這幾條處理：
1. **比動作不比位置**：用「以臀部為中心、身高為單位」的座標（normalizeLandmarks）或關節角度，鏡頭推拉、平移就不影響
2. **換角度用 3D**：比對時用 MediaPipe 的 worldLandmarks（3D，公尺），先把身體轉成面向正前方再比，側拍、斜拍也能比
3. **偵測切鏡頭**：畫面整體突然大變（例如顏色分布差很多）就當成切鏡頭；切鏡頭前後 0.3 秒不算、不連線、不比對
4. **看不到的部位不算**：特寫只拍到上半身時，只比看得到的關節（visibility 低的跳過），不扣分
5. 寫一個共用的 `src/modules/shots.js`：`detectCuts(video)` 找出所有切鏡頭時間、`isCut(t)`，給三個功能一起用（誰先做誰寫）

### TASK-11b　人物追蹤與分類（保留誰）　｜　負責：Codex　｜　狀態：待辦（先做這個，再做 TASK-12）
負責檔案：新增 `src/modules/people.js`、`src/modules/people.css`；可以修改 `pose.js`（加上人物編號、只畫保留的人）；`src/main.js` 加一行。

使用者需求：多人影片裡有伴舞，希望可以選擇只保留某幾個人的骨架，其他人不顯示、不參與比對和走位。

需求：
- **固定人物編號**：同一支影片裡，同一個人從頭到尾都是同一個編號（目前 pose.js 每一格的人物順序會變）
  - 前後格用位置、身體大小配對；被擋住 1 秒內回來還是同一個人
  - 切鏡頭後用「衣服顏色」（肩膀到臀部那塊的顏色分布）重新認人，盡量接回原本的編號
- **人物面板**（原影片視窗的按鈕，照設計規範）：
  - 列出偵測到的每個人：從畫面裁下來的小頭像、顏色標記
  - 每個人可以改名字（例如成員名字），分類成「保留」或「伴舞（隱藏）」
  - 也可以直接點畫面上的骨架來選人
  - 「合併」：追蹤把同一個人分成兩個編號時，可以手動合併
  - 「一鍵只保留選取的人」
  - 小提示：站在後排、畫面邊緣、常被擋住的人，自動標「可能是伴舞」讓使用者確認（只是建議，不自動隱藏）
- 設定每支影片分開存（`player.getSourceKey()`）
- **對外介面**（給 TASK-12～14 用）：骨架結果裡每個人多一個 `id`；`people.list()`、`people.isKept(id)`、`people.nameOf(id)`、`people.onChange(fn)`
- 隱藏的人：骨架不畫、不參與比對、不出現在走位圖
**貼給 Codex 的指令：**
> 開始前：如果 `git status` 有 Claude 改過還沒存的檔案，先 npm run build，沒問題就 commit：`Claude 審查修正 (by Claude)` 並 push。
> 請先讀 AGENTS.md 和 TASKS.md，只做 TASK-11b。請用一支有伴舞、有切鏡頭的多人舞蹈影片測試：同一個人編號會不會換來換去、切鏡頭後能不能接回，結果寫在完成紀錄。
> 做完執行 npm run build，把 TASK-11b 狀態改成「待審查」，寫上改了什麼、使用者要怎麼試，然後 commit 並 push。

### TASK-12　骨架比對＋打分數　｜　負責：Codex　｜　狀態：待辦（TASK-11b 完成後）
負責檔案：新增 `src/modules/compare.js`、`src/modules/compare.css`、`src/modules/shots.js`；`src/main.js` 加一行。
需求：
- 即時比對：鏡頭裡的我 vs 原影片同一時間的舞者（多人時從 TASK-11b 的「保留」人物中選一個要比的人，記住選擇；隱藏的伴舞不比）
- 照上面「運鏡」原則：用 3D、轉正、只比看得到的部位、切鏡頭不算
- 比較每個部位的角度（左右手臂、左右腿、軀幹、頭），差太多的部位在我的骨架上變紅色
- 畫面角落顯示即時分數（0～100），也有「這一段的平均分數」；AB 循環每跑完一次顯示一次分數，可以看到進步
- 考慮動作時間差：允許我慢 0.2 秒內不扣分（用一小段時間內最像的那一格比）
- 錄影的對比回放也要能顯示分數（用錄影當時的原片時間）
- 介面照 AGENTS.md 設計規範；開關放在鏡頭視窗
**貼給 Codex 的指令：**
> 開始前：如果 `git status` 有 Claude 改過還沒存的檔案，先 npm run build，沒問題就 commit：`Claude 審查修正 (by Claude)` 並 push。
> 請先讀 AGENTS.md 和 TASKS.md，只做 TASK-12，特別注意「影片有運鏡時怎麼辦」的五條原則。請用一支有推拉、切鏡頭的舞蹈影片測試，結果寫在完成紀錄。
> 做完執行 npm run build，把 TASK-12 狀態改成「待審查」，寫上改了什麼、使用者要怎麼試，然後 commit 並 push。

### TASK-13　自動扒舞（動作分段）　｜　負責：Claude　｜　狀態：待辦（TASK-12 寫好 shots.js 後再做）
- 依「動作變化」和「切鏡頭」把原影片切成小段，配合八拍對齊；可以一段一段循環練
- 動作變化用身體座標計算，鏡頭移動不會被當成舞者在動

### TASK-14　走位　｜　負責：待定　｜　狀態：之後再派
- 多人影片抓出每個人的位置，畫成舞台俯視圖，可手動修正；只畫 TASK-11b「保留」的人，用他們的名字和顏色
- 運鏡處理：用「隊形」（成員之間的相對位置）而不是畫面上的絕對位置；只在遠景（多數成員入鏡）自動抓，
  特寫和切鏡頭的段落用前後遠景補上；每個時間點都能手動拖曳修正
- 建議使用者優先用「練習室版」（固定鏡頭）影片

### FIX-04　「照片」App 拖進來說「不是影片檔」＋支援貼上　｜　負責：Claude　｜　狀態：完成
- 原因：「照片」App 給的影片檔沒有正確的檔案類型、檔名是一串亂碼（沒有副檔名），FIX-03 只看類型和副檔名，把真正的影片擋掉了
- 修正（source-player.js）：其他檔案都實際試播（讀得到影片資訊就用）；只收到縮圖時提示先拖到桌面或換 Safari；
  新增複製貼上：在「照片」App 或 Finder 按 ⌘C，回到網頁按 ⌘V（在網址欄貼網址不受影響）
- index.html：電腦的提示改成「拖進來，或複製後貼上」（拿掉不存在的「選檔視窗左邊的照片」）
- 已實測：縮圖＋亂碼檔名影片 → 載入影片；只有縮圖 → 提示；貼上 .mov → 載入
**給 Codex**：請 build、commit：`FIX-04: 照片 App 拖曳和貼上影片 (by Claude)` 並 push。

---

### FIX-03　從「照片」App 拖影片會開新分頁　｜　負責：Claude　｜　狀態：完成
- 原因：「照片」App 拖曳時，瀏覽器在拖的過程中不一定告訴網頁「這是檔案」，FIX-02 的判斷沒接住，瀏覽器就自己用新分頁打開影片；
  拖到原影片視窗以外的地方也會這樣
- 修正（source-player.js）：整個網頁一律擋下「拖進來開新分頁」；拖到網頁任何地方都載入成原影片；
  沒有標檔案類型的影片（「照片」App 常見）也會嘗試播放；拖進非影片檔會提示
- 已用模擬「照片」App 的檔案（沒有類型、丟在鏡頭視窗）實測可以載入
**給 Codex**：請 build、commit：`FIX-03: 修正從照片 App 拖影片會開新分頁 (by Claude)` 並 push。

---

### FIX-02　從相簿選影片（手機＋電腦）　｜　負責：Claude　｜　狀態：完成
- 上傳按鈕改名「相簿／檔案」，空白畫面的按鈕改成「從相簿選影片」，並加上提示：
  手機顯示「iPhone：點了之後選『照片圖庫』」；電腦顯示「從『照片』App 把影片直接拖進來，或在選檔視窗左邊點『照片』」
- 電腦新增拖放：把影片從「照片」App、Finder、檔案總管直接拖進原影片視窗就會載入（拖進來時有虛線框）
  （index.html、style.css、source-player.js）
- 已實測拖放 .MOV 檔可正常載入
**給 Codex**：請 build、commit：`FIX-02: 從相簿選影片 (by Claude)` 並 push。

---

### FIX-01　iPhone 實測回饋修正　｜　負責：Claude　｜　狀態：完成
使用者回饋 → 修正：
1. 手機上分不清哪個鏡像是原影片的、哪個是鏡頭的 →「鏡像」和「開／關鏡頭」移進各自的視窗左上角，緊貼名稱：
   「原影片 [鏡像]」「我的鏡頭 [開關] [鏡像]」。工具列只剩上傳、網址、鏡頭選單（只有一個鏡頭時隱藏）和版面按鈕
   （index.html、style.css；beats.css、ghost.css 的拍數／延遲標籤往下移一格）
2. 手機上錄影按鈕蓋住「開啟鏡頭」按鈕 → 鏡頭視窗空白畫面上下留空間，視窗太矮時自動隱藏圖示和說明（style.css）
3. 倒數只有 AB 循環才有 → 設定倒數後，每次按播放（含空白鍵）都會先倒數再開始（practice-controls.js 的 countdownThenPlay）
4. 八拍對不上、有延遲（beats.js）：
   - YouTube 回報時間更新不夠密 → 用「上次回報＋經過時間」推算，拍數不再慢半拍
   - 節拍器改成提前 0.15 秒用音訊時鐘排程（實測和拍子誤差 0 毫秒），不再等畫面更新才響
   - 「這裡是 1」：已有拍子時只把最近的那一拍設成 1，不會因為按鍵反應慢而整排拍子往後跑
   - 打拍子 T：用每一下的平均位置定第 1 拍
   - 新增「延遲補償」（全網站共用，每次 20 毫秒），抵銷藍牙耳機等聲音延遲；早一點／晚一點改成每次 0.02 秒
5. 八拍介面不清楚 → 面板改成「1 找出拍子 → 2 校正 → 3 顯示」三步，上方顯示目前 BPM 和第 1 拍位置；
   開關改成切換鈕；按鈕圖示換成節拍器；畫面上的拍數改成「大數字＋第幾個八拍＋8 個點」，第 1 拍是金色
- 已用手機、桌機尺寸實測

**給 Codex**：請 build、commit：`FIX-01: iPhone 實測回饋修正 (by Claude)` 並 push。

---

