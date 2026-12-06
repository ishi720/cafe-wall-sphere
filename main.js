{
  const $ = (id) => document.getElementById(id);

  /** 1周あたりのタイルの数 */
  const COLS = 24;
  /** 上下に傾けられる角度の上限（ラジアン） */
  const TILT_LIMIT = (80 * Math.PI) / 180;
  /** 自動で回るときの速さ（ラジアン/秒） */
  const SPIN_SPEED = 0.4;
  /** 色の初期値 */
  const DEFAULT_COLORS = { color1: '#141414', color2: '#f0f0f0', color3: '#808080' };

  /** 平面で横に並べるタイルの数 */
  const FLAT_TILES = 12;

  const canvas = $('sphere');
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(canvas.width, canvas.height);

  const flatCanvas = $('flat');
  const flatCtx = flatCanvas.getContext('2d');
  const flatImage = flatCtx.createImageData(flatCanvas.width, flatCanvas.height);

  // 球の向き
  const view = { spin: 0, tilt: (20 * Math.PI) / 180 };

  let spinning = false;
  let drag = null;
  let lastTime = performance.now();

  /**
   * 画面の入力から、模様の設定と色を読み取る
   * @returns {{pattern: Pattern, colors: Rgb[]}}
   */
  function readSettings() {
    const pattern = {
      rows: Number($('rows').value),
      cols: COLS,
      shift: Number($('shift').value),
      mortar: Number($('mortar').value),
    };
    const colors = [$('color1').value, $('color2').value, $('color3').value].map(hexToRgb);
    return { pattern, colors };
  }

  /**
   * 今の設定で球を描く
   */
  function draw() {
    const { pattern, colors } = readSettings();
    renderSphere(image, view, pattern, colors);
    ctx.putImageData(image, 0, 0);
  }

  /**
   * 今の設定で、球と平面の両方を描く
   */
  function drawAll() {
    draw();
    const { pattern, colors } = readSettings();
    renderFlat(flatImage, FLAT_TILES, pattern, colors);
    flatCtx.putImageData(flatImage, 0, 0);
  }

  /**
   * 自動で回すときに、毎フレーム呼ばれる
   * @param {number} now 今の時刻（ミリ秒）
   */
  function loop(now) {
    if (!spinning) return;

    // ドラッグしている間は、自動では回さない
    if (!drag) {
      view.spin += ((now - lastTime) / 1000) * SPIN_SPEED;
      draw();
    }
    lastTime = now;
    requestAnimationFrame(loop);
  }

  /**
   * 自動で回すのを開始・停止する
   */
  function toggleSpin() {
    spinning = !spinning;
    $('spin').textContent = spinning ? '回転を止める' : '回転させる';
    if (spinning) {
      lastTime = performance.now();
      requestAnimationFrame(loop);
    }
  }

  /**
   * ドラッグを始める
   * @param {PointerEvent} e
   */
  function startDrag(e) {
    drag = { x: e.clientX, y: e.clientY, spin: view.spin, tilt: view.tilt };
    canvas.setPointerCapture(e.pointerId);
    canvas.classList.add('dragging');
  }

  /**
   * ドラッグした量に合わせて球を回す
   * 左右のドラッグで横に回し、上下のドラッグで傾ける
   * @param {PointerEvent} e
   */
  function moveDrag(e) {
    if (!drag) return;

    // 球の幅だけドラッグすると、半周回る
    const scale = Math.PI / canvas.clientWidth;
    view.spin = drag.spin - (e.clientX - drag.x) * scale;
    view.tilt = Math.max(-TILT_LIMIT, Math.min(TILT_LIMIT, drag.tilt - (e.clientY - drag.y) * scale));
    draw();
  }

  /**
   * ドラッグを終える
   */
  function endDrag() {
    drag = null;
    canvas.classList.remove('dragging');
  }

  /**
   * 色を初期値に戻す
   */
  function resetColors() {
    for (const [id, value] of Object.entries(DEFAULT_COLORS)) {
      $(id).value = value;
    }
    drawAll();
  }

  // スライダーを動かしたら、数値の表示を更新して描き直す
  const sliders = [
    ['shift', (v) => Number(v).toFixed(2)],
    ['mortar', (v) => Number(v).toFixed(2)],
    ['rows', (v) => v],
  ];
  for (const [id, format] of sliders) {
    $(id).addEventListener('input', (e) => {
      $(`${id}Out`).textContent = format(e.target.value);
      drawAll();
    });
  }

  for (const id of Object.keys(DEFAULT_COLORS)) {
    $(id).addEventListener('input', drawAll);
  }

  canvas.addEventListener('pointerdown', startDrag);
  canvas.addEventListener('pointermove', moveDrag);
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  $('spin').addEventListener('click', toggleSpin);
  $('resetColor').addEventListener('click', resetColors);

  drawAll();
}
