// 地圖與視覺相關常數

export const INITIAL_VIEW = {
// 初始畫面以泰國（曼谷 100.5°E, 13.76°N）為中心，依視窗大小自動縮放。
// 範圍以曼谷為中點左右、上下對稱（fitBounds 會讓範圍中點落在畫面正中央），
// 並涵蓋歐洲（攻擊來源）到美西（SkyCloud 洛杉磯 245°）：
  // 經度：245 − 100.5 = 144.5 → 西界 100.5 − 144.5 = −44
  // 緯度：以麥卡托 y 對稱，北界 62° ↔ 南界約 −46°
// 舊設定（中心約在 116.5°E, 32°N）：bounds: [[-12, -12], [245, 62]]
  bounds: [[-44, -46], [245, 62]],
  fitBoundsOptions: { padding: 24 },
  minZoom: 1,
  maxZoom: 12,
};

// ---------- 流量流星動畫 ----------

// SkyCloud 節點（流量的目的地）由資料自動產生：traffic.json 中出現的每個 source_node_country 都是一個節點。
//   - 預設：座標用 countries.js 的國家座標，名稱為「SkyCloud + 英文國名」（例如 SkyCloud France）
//   - 下表有寫的節點優先使用下表的城市名稱與座標；沒出現在資料中的節點不會顯示
// 經度一律寫原始值（-180 ~ 180），不需要手動 +360，flows.js 會依畫面中心自動換到正確的世界副本。
// 來源國座標見 countries.js（全世界國家），API 出現新國家或新節點都不需要改程式。
export const NODE_OVERRIDES = {
  TW: { name: 'SkyCloud Taipei', coordinates: [121.5654, 25.033] },
  HK: { name: 'SkyCloud Hong Kong', coordinates: [114.1694, 22.3193] },
  JP: { name: 'SkyCloud Tokyo', coordinates: [139.6917, 35.6895] },
  SG: { name: 'SkyCloud Singapore', coordinates: [103.8198, 1.3521] },
  TH: { name: 'SkyCloud Bangkok', coordinates: [100.5018, 13.7563] },
  US: { name: 'SkyCloud Los Angeles', coordinates: [-118.2437, 34.0522] },
};

/** 畫面中心經度（INITIAL_VIEW.bounds 的經度中點），用來決定接縫經線 = 中心 − 180 */
export const VIEW_CENTER_LNG = (INITIAL_VIEW.bounds[0][0] + INITIAL_VIEW.bounds[1][0]) / 2;

export const FLOW = {
  playbackRate: 60, // 播放倍速：1 秒 = 資料中的 10 分鐘
  rates: [60, 600, 3600],
  loopGap: 2000, // 播完一輪後等多久重播（ms）
  speedKmPerSec: 6000, // 流星飛行速度，不受距離長短影響
  minDuration: 700, // 再短的距離也至少飛這麼久（ms），否則看不見
  maxDuration: 3000,
  tail: 0.35, // 尾巴長度（占整條航線的比例）
  fadeDuration: 500, // 抵達後尾巴收回並淡出（ms）
  maxActive: 200, // 同時在飛的流星上限，超過的事件只計數不畫
  color: {
    L7: '#7df9ff',
    L4: '#ffb347',
  },
  srcCountryColor: '#1998a8', // 來源國亮起
  dstPulseColor: '#817ed4', // 抵達節點的光圈
};

// 深色底圖：OpenFreeMap（OpenMapTiles schema）
export const BASE_STYLE = {
  version: 8,
  glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  sources: {
    omt: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' },
  },
  layers: [
    { id: 'land', type: 'background', paint: { 'background-color': '#34363c' } },
    {
      id: 'water',
      type: 'fill',
      source: 'omt',
      'source-layer': 'water',
      paint: { 'fill-color': '#16171b' },
    },
    {
      id: 'admin-county',
      type: 'line',
      source: 'omt',
      'source-layer': 'boundary',
      minzoom: 5,
      filter: ['all', ['==', ['get', 'admin_level'], 4], ['!=', ['get', 'maritime'], 1]],
      paint: { 'line-color': '#5a5d66', 'line-width': 0.6 },
    },
    {
      id: 'admin-country',
      type: 'line',
      source: 'omt',
      'source-layer': 'boundary',
      filter: ['all', ['==', ['get', 'admin_level'], 2], ['!=', ['get', 'maritime'], 1]],
      paint: { 'line-color': '#8b8f99', 'line-width': 0.8 },
    },
    {
      id: 'country-label',
      type: 'symbol',
      source: 'omt',
      'source-layer': 'place',
      filter: ['==', ['get', 'class'], 'country'],
      layout: {
        'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name_en'], ['get', 'name']],
        'text-font': ['Noto Sans Regular'],
        'text-size': 12,
      },
      paint: {
        'text-color': '#8b8f99',
        'text-halo-color': '#16171b',
        'text-halo-width': 1,
      },
    },
    // 香港、澳門在 OpenMapTiles 中屬於 city，不在 country 分類內
    {
      id: 'city-label-major',
      type: 'symbol',
      source: 'omt',
      'source-layer': 'place',
      filter: ['all', ['==', ['get', 'class'], 'city'], ['<=', ['get', 'rank'], 2]],
      layout: {
        'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name_en'], ['get', 'name']],
        'text-font': ['Noto Sans Regular'],
        'text-size': 11,
      },
      paint: {
        'text-color': '#6f727b',
        'text-halo-color': '#16171b',
        'text-halo-width': 1,
      },
    },
    {
      id: 'city-label-minor',
      type: 'symbol',
      source: 'omt',
      'source-layer': 'place',
      minzoom: 6,
      filter: ['all', ['==', ['get', 'class'], 'city'], ['>', ['get', 'rank'], 2], ['<=', ['get', 'rank'], 8]],
      layout: {
        'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name_en'], ['get', 'name']],
        'text-font': ['Noto Sans Regular'],
        'text-size': 10,
      },
      paint: {
        'text-color': '#6f727b',
        'text-halo-color': '#16171b',
        'text-halo-width': 1,
      },
    },
  ],
};
