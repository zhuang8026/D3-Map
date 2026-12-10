# 流量地圖（泰國資料）

以 MapLibre 繪製的攻擊流量地圖，是不需要建置的靜態網頁。內容與 `demo/3d-map-v7-thail-v2/` 相同。

流星代表一筆被 SkyCloud 攔截的攻擊，方向是 `country_code`（攻擊來源國）→ `source_node_country`（攔下攻擊的 SkyCloud 節點）。

主要特性：

- 畫面預設以泰國（曼谷）為中心。
- **設定由資料自動產生**：SkyCloud 節點不寫死，資料中出現的每個 `source_node_country` 都會自動成為節點；來源國座標使用涵蓋全世界的國家座標表。API 出現新國家或新節點時，不需要改程式。
- 經度不再手動 +360，依畫面中心自動換到正確的世界副本。
- 畫面文字全部為英文（節點名稱、底圖地名、播放列）。

未來資料會改由 API 提供，格式與現在的 `data/traffic.json` 相同。

## 執行

需要用 HTTP 伺服器開啟，直接雙擊 `index.html` 會被瀏覽器擋掉 `fetch`。在專案根目錄執行：

```sh
python3 -m http.server 5174
# 開啟 http://localhost:5174/
```

## 結構

```
index.html
css/style.css
js/
  main.js        入口：載入資料、建立流量圖層
  config.js      初始畫面（INITIAL_VIEW）、節點覆寫表（NODE_OVERRIDES）、流星參數（FLOW）、底圖
  countries.js   全世界國家的代表座標、ISO 數字代碼、英文國名（固定參考資料）
  flows.js       流星動畫：產生節點、排程、航線、來源國亮起、光圈
  playback.js    左下角播放控制列（播放 / 暫停、倍速、L7 / L4 勾選）
  geo.js         大圓航線、經度換算（wrapLng）、流星航線（flowPath）、跨 180° 國界修正、折線切段
data/
  traffic.json         攔截紀錄（泰國示意資料，見下方「資料」）
  countries-110m.json  國界 TopoJSON，只用來讓來源國亮起
demo/                  各版本的原型與原始資料，見下方「歷史版本」
```

## 資料

每筆紀錄的欄位：

| 欄位 | 意思 |
|---|---|
| `timestamp` | 攔截時間（台北時間） |
| `remote_addr` | 攻擊者 IP |
| `country_code` | **攻擊來源國**（流星起點）；可能為 `null` |
| `source_node_ip` | SkyCloud 節點 IP；示意資料中部分為 `null` |
| `source_node_country` | **SkyCloud 節點國**（流星終點） |
| `block_layer` | `L7`（應用層）或 `L4`（網路層） |
| `block_type`、`block_cause`、`log_file` | 阻擋代碼與來源資料表，畫面未使用 |

目前的 `traffic.json` 是**示意資料**，取自 `demo/mock-data/thailand_site_20261209.xlsx` 的「示意資料」工作表：

- 內容是一個泰國電商網站在 2026-12-07 一整天的阻擋事件，共 39,428 筆（L7 39,417、L4 11）。
- `country_code` 來自真實日誌；`source_node_country` 是依目標比例人工分配的（TH 50%、TW 15%、JP / US / SG 各 10%、GB / FR / NL / CA 合計 5%），不代表真實的節點分布。
- 因為這樣的分配方式，約 78% 的 L7 是同國事件（例如泰國 → 泰國 17,743 筆），只會顯示光圈、不畫流星。
- 資料中沒有 HK 節點：`country_code: "HK"` 是「攻擊來自香港」，不是 SkyCloud 香港節點。

同一個 Excel 的「blocked 原始資料」工作表是真實資料，節點只有日本、台灣，以及待確認的 `38.54.118.116`（IP 對照表查不到，示意資料將它當成泰國）。

## 流星動畫的規則

- 依 `timestamp` 先後出發；播放倍速預設是 600×，可在控制列切換。一輪播完，等 `FLOW.loopGap` 後重播。
- 飛行時間依航線長度換算（`FLOW.speedKmPerSec`），並限制在 `minDuration` 到 `maxDuration` 之間。
- 尾巴是固定比例（`FLOW.tail`）；抵達後尾巴收回並淡出。
- L7 是青色，L4 是橘色。控制列的 L7 / L4 勾選框可個別隱藏；取消勾選時畫面上該層級的流星與光圈立即消失，之後的事件仍計入「Blocked」，但不畫。
- 同一條航線的流星還在前半段飛行時，新事件只累加次數，不會重複畫。流星寬度固定為 1.2px（`flows.js` 的 `meteorFeature` 保留了依次數加粗的寫法，已註解）。
- 光圈顏色：

  | 顏色 | 設定 | 出現時機 |
  |---|---|---|
  | 青綠 `#1998a8` | `FLOW.srcCountryColor` | 流星出發時，在起點；來源國同時亮起 |
  | 紫色 `#817ed4` | `FLOW.dstPulseColor` | 流星抵達時，在 SkyCloud 節點 |
  | 青色 / 橘色 | `FLOW.color.L7` / `L4` | 同國事件，在節點顯示較大的光圈 |

- 同國事件（來源國 = 節點國，L7 與 L4 都有）不畫流星，改在節點顯示較大的光圈，來源國同樣亮起。
- 哪個節點閃哪種顏色完全由資料決定。以目前的示意資料為例，洛杉磯、英國節點只有同國流量打進來，所以只閃青綠（出發）；曼谷、台北、新加坡等只有別國打進來，所以只閃紫色（抵達）。
- 來源國亮起是用 ISO 數字代碼對應國界。SG、HK、MO、SC 等在 110m 國界中沒有自己的多邊形，只顯示光圈、不亮國家。
- 俄羅斯、斐濟的國界跨越 180° 經線，載入時會先修正（`geo.js` 的 `fixAntimeridian`），否則亮起時會出現橫越地圖的色帶。
- `country_code` 為空的紀錄會被略過，console 會提示筆數；代碼不在 `countries.js` 裡的紀錄也會被略過並列出代碼。

## 節點與座標的規則

- **節點**：資料中出現的每個 `source_node_country`。`config.js` 的 `NODE_OVERRIDES` 有寫的，用它的城市名稱與座標（例如 TH → SkyCloud Bangkok）；沒寫的用國家座標，名稱為「SkyCloud + 英文國名」（例如 FR → SkyCloud France）。國名來自瀏覽器內建的 `Intl.DisplayNames`。
- **覆寫表只改名稱與座標，不會新增節點**：例如 `NODE_OVERRIDES` 有 HK，但資料中沒有 HK 節點，所以不會顯示。
- **新增節點**：不需要改程式；想顯示城市名稱與精確位置時，在 `NODE_OVERRIDES` 加一行即可。
- **來源國起點**：攻擊來源只精確到國家。來源國本身有 SkyCloud 節點時，起點放在節點城市（例如美國 → Los Angeles、泰國 → Bangkok），同一國只會出現一個點；沒有節點的國家用 `countries.js` 的國家座標。
- **經度**：一律寫原始值（-180 ~ 180）。接縫經線 = 畫面中心經度 − 180，所有點都換算到畫面中心左右各 180° 內（例如洛杉磯 -118.24 → 241.76）。
- **航線**：大圓航線若會跨過接縫（例如歐洲 → 美西走北大西洋），改走畫面內的另一側，以向北拱起的弧線連接。

## 已知問題

- 初始範圍 `INITIAL_VIEW.bounds` 仍是寫死的（東界 245°，到洛杉磯）。自動產生的 SkyCloud Canada 節點在 253.7°，可能落在畫面右緣外。
- 示意資料的同國事件佔大多數，畫面上的流星比資料量少很多。
- 換成 API 前需要和後端確認：節點 IP → 國家的對照表是否完整，以及 `38.54.118.116` 是哪一國的節點。

## 歷史版本（`demo/`）

| 資料夾 | 內容 |
|---|---|
| `3d-map-v1/` | D3 流量流星動畫原型；`testing-files/` 是 D3 / Three.js 的早期試作 |
| `3d-map-v4/` | 首次合併海纜狀態與流量流星的靜態版 |
| `3d-map-v5/` | v4 加上同國 L4 光圈、L7 / L4 勾選框 |
| `3d-map-v6/` | 移除海纜圖層，只保留流量流星 |
| `3d-map-v6-taiwan/` | 海纜與流量地圖（台灣資料），原本根目錄的版本 |
| `3d-map-v7-thail-v1/` | v6 換成泰國資料，畫面以泰國為中心，加入 TH 節點 |
| `3d-map-v7-thail-v2/` | v7-v1 改成設定由資料自動產生、畫面英文化；與根目錄內容相同 |
| `mock-data/` | 示意資料與原始攔截紀錄（`mock-data-taiwan.json`、`mock-data-thail.json`、xlsx） |
