/**
 * 色（[赤, 緑, 青] の配列。それぞれ0〜255）
 * @typedef {number[]} Rgb
 */

/**
 * 模様の設定
 * @typedef {Object} Pattern
 * @property {number} rows 段の数
 * @property {number} cols 1周あたりのタイルの数
 * @property {number} shift 奇数段のずらし量（タイル1枚分を1とする）
 * @property {number} mortar 目地の太さ（1段の高さを1とする）
 */

/**
 * 球の向き
 * @typedef {Object} View
 * @property {number} spin 横方向の回転（ラジアン）
 * @property {number} tilt 上下方向の傾き（ラジアン）
 */

/** タイル1の番号 */
const TILE1 = 0;
/** タイル2の番号 */
const TILE2 = 1;
/** 目地の番号 */
const MORTAR = 2;

/**
 * "#rrggbb" の形の色を [赤, 緑, 青] に変換する
 * @param {string} hex "#rrggbb" の形の色
 * @returns {Rgb} 色
 */
function hexToRgb(hex) {
  return [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ];
}

/**
 * 緯度と経度から、その場所がタイル1・タイル2・目地のどれかを返す
 * @param {number} lat 緯度（ラジアン。-π/2〜π/2）
 * @param {number} lon 経度（ラジアン）
 * @param {Pattern} pattern 模様の設定
 * @returns {number} TILE1・TILE2・MORTAR のどれか
 */
function getPart(lat, lon, pattern) {
  // 南極から数えて何段目か
  const band = ((lat + Math.PI / 2) / Math.PI) * pattern.rows;
  const row = Math.floor(band);
  const inRow = band - row;

  // 段の境目の近くは目地にする
  if (inRow < pattern.mortar / 2 || inRow > 1 - pattern.mortar / 2) {
    return MORTAR;
  }

  // 奇数段だけずらして、タイルの番号を求める
  const offset = row % 2 === 1 ? pattern.shift : 0;
  const tile = Math.floor((lon / (2 * Math.PI)) * pattern.cols + offset);

  // タイルの番号が偶数ならタイル1、奇数ならタイル2
  return ((tile % 2) + 2) % 2 === 0 ? TILE1 : TILE2;
}

/**
 * 球を描いた画像を作る
 * @param {ImageData} image 描き込む画像（正方形）
 * @param {View} view 球の向き
 * @param {Pattern} pattern 模様の設定
 * @param {Rgb[]} colors タイル1・タイル2・目地の色
 */
function renderSphere(image, view, pattern, colors) {
  const size = image.width;
  const radius = size / 2 - 2;
  const data = image.data;
  const cosT = Math.cos(view.tilt);
  const sinT = Math.sin(view.tilt);

  for (let py = 0; py < size; py++) {
    // 画面の座標を、球の中心を0、半径を1とした座標に直す
    const y = (size / 2 - py) / radius;

    for (let px = 0; px < size; px++) {
      const x = (px - size / 2) / radius;
      const i = (py * size + px) * 4;
      const r2 = x * x + y * y;

      // 球の外側は透明にする
      if (r2 > 1) {
        data[i + 3] = 0;
        continue;
      }

      // 手前に見えている球の表面の、奥行き方向の座標
      const z = Math.sqrt(1 - r2);

      // 上下の傾きを戻してから、緯度と経度を求める
      const y2 = y * cosT - z * sinT;
      const z2 = y * sinT + z * cosT;
      const lat = Math.asin(Math.max(-1, Math.min(1, y2)));
      const lon = Math.atan2(x, z2) + view.spin;

      const color = colors[getPart(lat, lon, pattern)];
      data[i] = color[0];
      data[i + 1] = color[1];
      data[i + 2] = color[2];
      data[i + 3] = 255;
    }
  }
}

/**
 * 平面のカフェウォール模様を描いた画像を作る
 * 球と同じ getPart を使い、下の段から順に並べる
 * @param {ImageData} image 描き込む画像
 * @param {number} tilesAcross 横に並べるタイルの数
 * @param {Pattern} pattern 模様の設定
 * @param {Rgb[]} colors タイル1・タイル2・目地の色
 */
function renderFlat(image, tilesAcross, pattern, colors) {
  const { width, height, data } = image;
  // タイルが正方形になるように、1段の高さをタイルの幅にそろえる
  const tileSize = width / tilesAcross;

  for (let py = 0; py < height; py++) {
    // 下から数えて何段目か（段の数より先は、また0段目から繰り返す）
    const band = ((height - 1 - py) / tileSize) % pattern.rows;
    // 段の位置を、球と同じ緯度に直す
    const lat = (band / pattern.rows) * Math.PI - Math.PI / 2;

    for (let px = 0; px < width; px++) {
      // タイルの位置を、球と同じ経度に直す
      const lon = ((px / tileSize) / pattern.cols) * 2 * Math.PI;
      const color = colors[getPart(lat, lon, pattern)];
      const i = (py * width + px) * 4;
      data[i] = color[0];
      data[i + 1] = color[1];
      data[i + 2] = color[2];
      data[i + 3] = 255;
    }
  }
}

// Node.jsからも読み込めるようにする
if (typeof module !== 'undefined') {
  module.exports = { TILE1, TILE2, MORTAR, hexToRgb, getPart, renderSphere, renderFlat };
}
