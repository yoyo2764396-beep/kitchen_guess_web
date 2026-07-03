# Kitchen Guess! Full Online

多人連線派對猜題遊戲。玩家不用下載，部署後打開網址、輸入暱稱、建立或加入房間就能玩。

## 本版完成內容

- 建立房間 / 加入房間
- 無預設玩家，玩家自行輸入暱稱
- 房主開始遊戲
- 輪流主廚
- 只有主廚看得到題目與 4 個食材
- 主廚拖曳、縮放、旋轉食材，所有玩家即時同步觀看
- 非主廚玩家可在製作途中即時猜題
- 猜中即時計分，不公布答案給其他人
- 回合結算、主廚分數、最終排行榜
- 60 個料理題目、60 個食材
- 食材 SVG 圖示素材
- Steam-demo 風格 UI / 料理台視覺
- Render 部署設定

## 本機執行

```bash
npm install
npm start
```

打開：

```text
http://localhost:3000
```

## 同 Wi-Fi 連線

開服者查自己的區域網路 IP，例如 `192.168.1.23`。

朋友在同 Wi-Fi 打開：

```text
http://192.168.1.23:3000
```

## Render 部署

1. 建立 GitHub repository
2. 上傳整個專案
3. 到 Render 建立 New Web Service
4. 連接 GitHub repo
5. Build Command：`npm install`
6. Start Command：`npm start`
7. 部署後取得網址，玩家直接打開網址即可連線

## 注意

免費 Render 方案閒置後會休眠，第一次打開可能需要等待伺服器醒來。正式營運建議改用付費主機或 VPS。
