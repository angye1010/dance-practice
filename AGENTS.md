# 練舞 App — 給所有 AI 的共用規則

這個專案由兩個 AI 一起開發：
- **Claude**：統籌、寫規格和任務單、做中小型功能、審查所有程式碼
- **Codex（GPT-6.3 Astra）**：執行指令（npm、git、測試、部署）、做大型功能

使用者不看程式碼，只負責轉貼指令和實際試用。回報時請用一般人看得懂的話，說明「現在可以做什麼、要怎麼試」。
開工前請先讀完這份檔案和 `TASKS.md`。只做 `TASKS.md` 裡指派給你的那一個任務。

## 專案目標
一個練舞用的網頁：一邊播放原舞影片，一邊顯示自己的鏡頭，可以對照、錄影、回放、扒舞、排走位。
主要使用裝置：Mac（Chrome / Safari）和 iPhone（Safari）。介面語言：繁體中文（台灣用語）。

## 技術選擇（不要自行更換）
- Vite + 原生 JavaScript（ES modules），**不用 React / Vue / TypeScript**
- 不加任何 UI 框架或 CSS 框架
- 之後的骨架偵測用 MediaPipe（Pose Landmarker），到時候任務會寫明
- 資料存在瀏覽器：設定用 `localStorage`，影片和大檔案用 IndexedDB
- 不做後端、不上傳使用者的影片到任何伺服器

## 檔案結構
```
index.html               版面骨架。只能在標記「掛載點」的地方加東西
src/main.js              啟動各模組
src/style.css            全域樣式（版面、按鈕）
src/modules/
  source-player.js       原影片（上傳檔案 / YouTube），提供 player 介面
  camera.js              鏡頭（選裝置、鏡像）
  layout.js              兩個視窗的大小、方向、交換
  <新功能>.js            每個新功能一個檔案
  <新功能>.css           新功能自己的樣式，在 JS 裡 import
```

## 寫程式的規則
1. **一個功能一個模組**，匯出 `initXxx()`，在 `src/main.js` 呼叫。
2. 操作原影片**一律透過 `source-player.js` 的 player 介面**（play / pause / seek / getTime / setRate / on…），
   不要直接抓 `<video>` 或 YouTube API。介面不夠用時，在 player 加方法，並在檔案開頭的註解寫上。
3. 新功能的樣式放自己的 `.css`，不要改別人的樣式。
4. 不要動不屬於你任務的檔案。真的必須改時，改動越小越好，並在回報裡說明。
5. 註解和介面文字用繁體中文；變數和函式名稱用英文。
6. 畫質：不要壓縮或轉檔原影片；鏡頭要求最高解析度。
7. 必須在 iPhone Safari 能用（記得 `playsinline`、使用者手勢才能播放、MediaRecorder 用 mp4）。
8. 不要新增 npm 套件，除非任務有寫。

## 做完任務時
1. 執行 `npm run build`，確定沒有錯誤。
2. 在 `TASKS.md` 把你的任務狀態改成「待審查」，在下面寫：改了哪些檔案、怎麼測試、有什麼還沒做好。
3. git commit，訊息格式：`TASK-編號: 簡短說明 (by Codex / Claude)`。
   Claude 無法執行 git，Claude 做完的任務由 Codex 在下一個任務開始前幫忙 commit。
4. 不要接著做下一個任務，等 Claude 審查。
