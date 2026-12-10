# 3d-map-v7-thail：流量地圖（泰國資料）

由 `3d-map-v6` 複製而來，改用泰國的流量資料，並改成**設定由資料自動產生**：

- 畫面預設以泰國（曼谷）為中心。
- SkyCloud 節點不再寫死，`traffic.json` 中出現的每個 `source_node_country` 都會自動成為節點。
- 來源國座標改用涵蓋全世界的國家座標表（`js/countries.js`），API 出現新國家不需要改程式。
- 經度不再手動 +360，依畫面中心自動換到正確的世界副本。

未來資料會改由 API 提供，格式與現在的 `traffic.json` 相同。

流星的資料來自 `data/traffic.json`（攔截紀錄），方向是 `country_code`（攻擊來源國）→ `source_node_country`（SkyCloud 節點）。

## 執行

需要用 HTTP 伺服器開啟，直接雙擊 `index.html` 會被瀏覽器擋掉 `fetch`：

```sh
cd demo/3d-map-v7-thail
python3 -m http.server 5174
# 開啟 http://localhost:5174/
```

## 結構

```
index.html
css/style.css
js/
  main.js        入口：載入資料、建立流量圖層
  config.js      初始畫面、節點覆寫表（NODE_OVERRIDES）、流星參數（FLOW）、底圖
  countries.js   全世界國家的代表座標與 ISO 數字代碼、英文國名（固定參考資料）
  flows.js       流星動畫：排程、航線、來源國亮起、節點光圈
  playback.js    左下角播放控制列（播放 / 暫停、倍速、L7 / L4 勾選）
  geo.js         大圓航線、經度換算（wrapLng）、流星航線（flowPath）、折線切段
data/
  traffic.json         攔截紀錄
  countries-110m.json  國界 TopoJSON，只用來讓來源國亮起
```

## 流星動畫的規則

- 依 `timestamp` 先後出發；播放倍速預設是 600×，可在控制列切換。一輪播完，等 `FLOW.loopGap` 後重播。
- 航線是大圓航線。飛行時間依距離換算（`FLOW.speedKmPerSec`），並限制在 `minDuration` 到 `maxDuration` 之間。
- 尾巴是固定比例（`FLOW.tail`）；抵達後尾巴收回並淡出。
- L7 是青色，L4 是橘色。控制列的 L7 / L4 勾選框可個別隱藏；取消勾選時畫面上該層級的流星與光圈立即消失，之後的事件仍計入「已攔截」，但不畫。
- 同一條航線的流星還在前半段飛行時，新事件只累加次數，不會重複畫。流星寬度固定為 1.2px（`flows.js` 的 `meteorFeature` 保留了依次數加粗的寫法，已註解）。
- 出發時來源國亮起、起點出現光圈；抵達時 SkyCloud 節點出現光圈。
- 來源國與目的地相同的事件（目前只有 L4，例如 CA → CA、US → US）不畫流星，改在目的地顯示較大的橘色光圈，來源國同樣亮起。
- 來源國亮起是用 ISO 數字代碼對應國界。SG、HK、MO、SC 等在 110m 國界中沒有自己的多邊形，只顯示光圈、不亮國家。
- `country_code` 為空的紀錄會被略過，console 會提示筆數；代碼不在 `countries.js` 裡的紀錄也會被略過並列出代碼。

## 節點與座標的規則

- 節點：資料中出現的每個 `source_node_country`。`config.js` 的 `NODE_OVERRIDES` 有寫的，用它的城市名稱與座標（例如 TH → SkyCloud Bangkok）；沒寫的用國家座標，名稱為「SkyCloud + 英文國名」（例如 FR → SkyCloud France）。國名來自瀏覽器內建的 `Intl.DisplayNames`（英文）。
- 來源國起點：攻擊來源只精確到國家。來源國本身有 SkyCloud 節點時，起點放在節點城市（例如美國 → 洛杉磯、泰國 → 曼谷），同一國只會出現一個點；沒有節點的國家用 `countries.js` 的國家座標。
- 新增節點：不需要改程式；想顯示城市名稱與精確位置時，在 `NODE_OVERRIDES` 加一行即可。
- 經度：一律寫原始值（-180 ~ 180）。接縫經線 = 畫面中心經度 − 180，所有點都換算到畫面中心左右各 180° 內（例如洛杉磯 -118.24 → 241.76）。
- 航線：大圓航線若會跨過接縫（例如歐洲 → 美西走北大西洋），改走畫面內的另一側，以向北拱起的弧線連接。

## 已知問題

- 初始範圍 `INITIAL_VIEW.bounds` 仍是寫死的（東界 245°，到洛杉磯）。自動產生的 SkyCloud 加拿大節點在 253.7°，可能落在畫面右緣外。
- 泰國 → 泰國的紀錄將近一半，依同國規則只在曼谷顯示光圈、不畫流星。
