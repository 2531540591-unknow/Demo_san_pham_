// ===== 1. CẤU HÌNH CƠ BẢN =====
// [SỬA] Đổi const -> let để có thể cập nhật kích thước lưới động
let ROWS = 12;
let COLS = 16;

let startPos = { r: 2, c: 2 };
let goalPos = { r: 9, c: 13 };
let walls = createEmptyMatrix();

let isRunning = false;
let shouldStop = false; // [MỚI] Cờ dừng hoạt ảnh khi nhấn nút Dừng chạy
let resumeResolver = null; // [MỚI] Hàm giữ Promise để tiếp tục chạy khi nhấn nút Tiếp tục
let isPointerDown = false;
let dragMode = null; // 'start' | 'goal' | 'wall-add' | 'wall-remove'

// Lấy các phần tử HTML
const grid1El = document.getElementById("grid1");
const grid2El = document.getElementById("grid2");
const cardBoard2 = document.getElementById("cardBoard2");
const titleBoard1 = document.getElementById("titleBoard1");
const boardsWrapper = document.getElementById("boardsWrapper");

const chkShowCosts = document.getElementById("chkShowCosts");
const speedRange = document.getElementById("speedRange");
const speedValue = document.getElementById("speedValue");
const btnStop = document.getElementById("btnStop"); // [MỚI] Nút Dừng chạy
const btnResume = document.getElementById("btnResume"); // [MỚI] Nút Tiếp tục

// [MỚI] Lấy phần tử nhập kích thước lưới và thông báo lỗi
const inputRows = document.getElementById("inputRows");
const inputCols = document.getElementById("inputCols");
const btnResizeGrid = document.getElementById("btnResizeGrid");
const gridError = document.getElementById("gridError");
const gridSizeText = document.getElementById("gridSizeText");
const winBanner = document.getElementById("winBanner"); // [MỚI] Dòng thông báo chúc mừng khi chuột thoát khỏi mê cung
const inputTimeLimit = document.getElementById("inputTimeLimit"); // [MỚI] Ô cài đặt giới hạn thời gian (giây)
const chkHoldToRun = document.getElementById("chkHoldToRun"); // [MỚI] Chế độ nhấn giữ chuột để chạy, thả ra sẽ dừng
const selectDifficulty = document.getElementById("selectDifficulty"); // [MỚI] Chọn mức độ khó cho mê cung ngẫu nhiên

// ===== 2. KHỞI TẠO MA TRẬN & BẢN ĐỒ MẪU =====
function createEmptyMatrix() {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(0));
}

// [MỚI] Hàm đóng kín 4 cạnh viền của mê cung, chỉ chừa duy nhất 1 cửa Lối thoát (goalPos)
function applyOuterBorderWalls() {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const isBorder = r === 0 || r === ROWS - 1 || c === 0 || c === COLS - 1;
      if (isBorder) {
        walls[r][c] = (r === goalPos.r && c === goalPos.c) ? 0 : 1;
      }
    }
  }
}

// [MỚI] Hàm đặt ngẫu nhiên vị trí Con chuột (bên trong mê cung) và 1 Lối thoát duy nhất (trên tường biên, trừ 4 góc)
function randomizeStartAndGoal() {
  // Chọn ngẫu nhiên 1 trong 4 cạnh biên để mở duy nhất 1 cửa Lối thoát
  const borderCandidates = [];
  for (let c = 1; c < COLS - 1; c++) {
    borderCandidates.push({ r: 0, c });           // Viền trên
    borderCandidates.push({ r: ROWS - 1, c });    // Viền dưới
  }
  for (let r = 1; r < ROWS - 1; r++) {
    borderCandidates.push({ r, c: 0 });           // Viền trái
    borderCandidates.push({ r, c: COLS - 1 });    // Viền phải
  }
  goalPos = borderCandidates[Math.floor(Math.random() * borderCandidates.length)];

  // Chọn ngẫu nhiên vị trí Con chuột bên trong mê cung (tránh quá sát cửa thoát để đường đi phức tạp hơn)
  let r, c;
  let tries = 0;
  const minDist = Math.max(2, Math.floor((ROWS + COLS) / 4));
  do {
    r = 1 + Math.floor(Math.random() * (ROWS - 2));
    c = 1 + Math.floor(Math.random() * (COLS - 2));
    tries++;
  } while (Math.abs(r - goalPos.r) + Math.abs(c - goalPos.c) < minDist && tries < 50);

  startPos = { r, c };
}

function loadSampleMaze() {
  // [MỚI] Đảm bảo quay về kích thước mẫu 12x16 khi bấm Bản đồ mẫu
  ROWS = 12;
  COLS = 16;
  inputRows.value = ROWS;
  inputCols.value = COLS;
  updateGridLayoutStyle();

  walls = createEmptyMatrix();
  startPos = { r: 2, c: 2 };
  // [SỬA] Đặt Lối thoát duy nhất nằm trên tường biên phải của mê cung đóng kín
  goalPos = { r: 9, c: COLS - 1 };

  const sampleWalls = [
    [1, 5], [2, 5], [3, 5], [4, 5], [5, 5], [6, 5],
    [6, 4], [6, 3], [6, 2],
    [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 6], [8, 7],
    [3, 8], [4, 8], [5, 8], [6, 8], [7, 8], [8, 8],
    [1, 10], [2, 10], [3, 10], [4, 10], [5, 10],
    [5, 11], [5, 12], [5, 13], [5, 14],
    [8, 11], [9, 11], [10, 11]
  ];

  sampleWalls.forEach(([r, c]) => {
    walls[r][c] = 1;
  });

  // [MỚI] Đóng kín 4 viền mê cung, chỉ mở duy nhất 1 lối thoát tại goalPos
  applyOuterBorderWalls();

  buildGrid(grid1El, true);
  buildGrid(grid2El, false);
}

// [SỬA] Cập nhật CSS grid-template-columns / rows theo ROWS và COLS hiện tại (tự động co kích thước ô khi lưới lớn như 21×41)
function updateGridLayoutStyle() {
  const isCompare = boardsWrapper.classList.contains("compare-mode");
  let cellSize = isCompare ? 32 : 36;
  if (COLS > 24 || ROWS > 18) {
    cellSize = isCompare ? 14 : 22;
  } else if (COLS > 18 || ROWS > 14) {
    cellSize = isCompare ? 22 : 28;
  }
  [grid1El, grid2El].forEach((grid) => {
    grid.style.gridTemplateColumns = `repeat(${COLS}, ${cellSize}px)`;
    grid.style.gridTemplateRows = `repeat(${ROWS}, ${cellSize}px)`;
  });
  gridSizeText.textContent = `${ROWS}×${COLS}`;
  if (!isCompare) {
    titleBoard1.textContent = `Bản đồ mê cung (${ROWS}×${COLS})`;
  }
}

// [SỬA] Hàm tạo mê cung khó dạng hành lang ngoằn ngoèo liên thông giống ảnh mẫu (Recursive Backtracking / DFS)
// + giữ đóng kín 4 viền chỉ có duy nhất 1 lối thoát tại goalPos, Con chuột và lối thoát đặt ngẫu nhiên
function generateRandomMaze() {
  // Khởi tạo toàn bộ là tường
  walls = Array.from({ length: ROWS }, () => Array(COLS).fill(1));

  // Đào hành lang theo lưới ô lẻ (r, c lẻ) để tạo tường 1 ô dày, đường 1 ô rộng giống mê cung chuẩn trong ảnh
  const inBounds = (r, c) => r > 0 && r < ROWS - 1 && c > 0 && c < COLS - 1;
  const startR = 1;
  const startC = 1;
  walls[startR][startC] = 0;

  const stack = [[startR, startC]];
  const dirs = [
    [-2, 0], [2, 0], [0, -2], [0, 2]
  ];

  while (stack.length > 0) {
    const [cr, cc] = stack[stack.length - 1];
    // Xáo trộn 4 hướng đi
    const shuffled = [...dirs].sort(() => Math.random() - 0.5);
    let moved = false;

    for (const [dr, dc] of shuffled) {
      const nr = cr + dr;
      const nc = cc + dc;
      if (inBounds(nr, nc) && walls[nr][nc] === 1) {
        walls[cr + dr / 2][cc + dc / 2] = 0; // Đục tường giữa
        walls[nr][nc] = 0;                   // Mở ô đích
        stack.push([nr, nc]);
        moved = true;
        break;
      }
    }
    if (!moved) {
      stack.pop();
    }
  }

  // [MỚI] Áp dụng mức độ khó mê cung (Dễ -> Siêu khó)
  const difficulty = selectDifficulty ? selectDifficulty.value : "medium";
  const openWallChanceMap = {
    easy: 0.35,    // Dễ: mở nhiều tường tạo nhiều đường thoáng
    medium: 0.10,  // Trung bình: giữ nguyên như mặc định ban đầu (~10%)
    hard: 0.03,    // Khó: rất ít đường tắt, nhiều ngõ cụt
    extreme: 0.0   // Siêu khó: mê cung hoàn hảo không mở tường tắt (chỉ 1 đường duy nhất)
  };
  const openWallChance = openWallChanceMap[difficulty] ?? 0.10;

  // [SỬA] Mở tường ngăn bên trong theo tỉ lệ độ khó đã chọn
  for (let r = 2; r < ROWS - 2; r++) {
    for (let c = 2; c < COLS - 2; c++) {
      if (walls[r][c] === 1 && Math.random() < openWallChance) {
        const horizOpen = walls[r][c - 1] === 0 && walls[r][c + 1] === 0;
        const vertOpen = walls[r - 1][c] === 0 && walls[r + 1][c] === 0;
        if (horizOpen || vertOpen) {
          walls[r][c] = 0;
        }
      }
    }
  }

  // [MỚI] Chọn ngẫu nhiên vị trí Con chuột (trên ô hành lang trống bên trong)
  // và 1 Lối thoát duy nhất trên tường biên (có ô kế cận bên trong đã mở)
  const openCells = [];
  for (let r = 1; r < ROWS - 1; r++) {
    for (let c = 1; c < COLS - 1; c++) {
      if (walls[r][c] === 0) openCells.push({ r, c });
    }
  }
  const exitCandidates = [];
  for (let c = 1; c < COLS - 1; c++) {
    if (walls[1][c] === 0) exitCandidates.push({ r: 0, c });
    if (walls[ROWS - 2][c] === 0) exitCandidates.push({ r: ROWS - 1, c });
  }
  for (let r = 1; r < ROWS - 1; r++) {
    if (walls[r][1] === 0) exitCandidates.push({ r, c: 0 });
    if (walls[r][COLS - 2] === 0) exitCandidates.push({ r, c: COLS - 1 });
  }

  goalPos = exitCandidates[Math.floor(Math.random() * exitCandidates.length)];

  // [SỬA] Chọn khoảng cách đặt Con chuột so với Lối thoát theo mức độ khó
  const minDistFactorMap = {
    easy: 0.18,
    medium: 0.33,
    hard: 0.50,
    extreme: 0.65
  };
  const minDist = Math.max(2, Math.floor((ROWS + COLS) * (minDistFactorMap[difficulty] ?? 0.33)));
  let chosen = openCells[Math.floor(Math.random() * openCells.length)];
  if (difficulty === "extreme") {
    // Mức Siêu khó: ưu tiên chọn ô xa Lối thoát nhất
    let maxDist = -1;
    for (const cand of openCells) {
      const d = Math.abs(cand.r - goalPos.r) + Math.abs(cand.c - goalPos.c);
      if (d > maxDist) {
        maxDist = d;
        chosen = cand;
      }
    }
  } else {
    for (let i = 0; i < 60; i++) {
      const cand = openCells[Math.floor(Math.random() * openCells.length)];
      if (Math.abs(cand.r - goalPos.r) + Math.abs(cand.c - goalPos.c) >= minDist) {
        chosen = cand;
        break;
      }
    }
  }
  startPos = chosen;

  // [SỬA] Khắc phục lỗi 4 cạnh tường biên dày không đều khi ROWS hoặc COLS là số chẵn (ví dụ 20×23)
  // Khi ROWS chẵn, hàng r = ROWS - 2 sẽ bị đặc tường (dày 2 ô); khi COLS chẵn, cột c = COLS - 2 sẽ bị đặc tường (dày 2 ô).
  // Mở thông các ô ở hàng/cột sát biên này để cả 4 cạnh tường bao ngoài đều dày đúng 1 ô giống nhau.
  if (ROWS % 2 === 0 && ROWS >= 4) {
    const rInner = ROWS - 2;
    for (let c = 1; c < COLS - 1; c++) {
      if (walls[rInner - 1][c] === 0 && (c % 2 === 1 || Math.random() < 0.35)) {
        walls[rInner][c] = 0;
      }
    }
  }
  if (COLS % 2 === 0 && COLS >= 4) {
    const cInner = COLS - 2;
    for (let r = 1; r < ROWS - 1; r++) {
      if (walls[r][cInner - 1] === 0 && (r % 2 === 1 || Math.random() < 0.35)) {
        walls[r][cInner] = 0;
      }
    }
  }

  // Đóng kín lại 4 viền, chỉ mở duy nhất 1 cửa Lối thoát tại goalPos
  applyOuterBorderWalls();
}

// [MỚI] Hàm kiểm tra và áp dụng kích thước ô lưới do người dùng nhập
function applyCustomGridSize() {
  const newRows = Number(inputRows.value);
  const newCols = Number(inputCols.value);

  // Kiểm tra số âm, số 0, số thập phân hoặc rỗng
  if (!Number.isInteger(newRows) || !Number.isInteger(newCols) || newRows <= 0 || newCols <= 0) {
    gridError.textContent = "Lỗi: Số hàng và số cột phải là số nguyên dương (không được nhập số âm hoặc số 0)!";
    gridError.classList.remove("hidden");
    return;
  }

  // [SỬA] Giới hạn tối thiểu 4×4 để tạo được tường bao đóng kín bên ngoài và có chỗ bên trong cho Con chuột
  if (newRows < 4 || newCols < 4) {
    gridError.textContent = "Lỗi: Kích thước tối thiểu phải là 4×4 để tạo mê cung đóng kín chứa đủ 🐭 và 1 lối thoát 🚪!";
    gridError.classList.remove("hidden");
    return;
  }

  gridError.classList.add("hidden");
  ROWS = newRows;
  COLS = newCols;

  // [SỬA] Đặt ngẫu nhiên Con chuột bên trong mê cung và 1 lối thoát duy nhất trên viền tường bao
  randomizeStartAndGoal();
  walls = createEmptyMatrix();
  applyOuterBorderWalls();

  updateGridLayoutStyle();
  buildGrid(grid1El, true);
  buildGrid(grid2El, false);
  resetStats();
}

// ===== 3. VẼ LƯỚI & XỬ LÝ KÉO THẢ CHUỘT / CẢM ỨNG =====
function buildGrid(container, interactive = true) {
  container.innerHTML = "";
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const cell = document.createElement("div");
      cell.className = "cell";
      cell.dataset.r = r;
      cell.dataset.c = c;

      if (interactive) {
        cell.addEventListener("pointerdown", (e) => onPointerDown(e, r, c));
        cell.addEventListener("pointerenter", () => onPointerEnter(r, c));
      }

      container.appendChild(cell);
    }
  }
  syncGridState(container);
}

function getCell(container, r, c) {
  return container.querySelector(`.cell[data-r="${r}"][data-c="${c}"]`);
}

function syncGridState(container) {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const cell = getCell(container, r, c);
      cell.className = "cell";
      cell.innerHTML = "";

      if (r === startPos.r && c === startPos.c) {
        cell.classList.add("start");
        cell.textContent = "🐭"; // [SỬA] Thay điểm S bằng icon Con chuột
      } else if (r === goalPos.r && c === goalPos.c) {
        cell.classList.add("goal");
        cell.textContent = "🚪"; // [SỬA] Thay icon Phô mai bằng icon Lối thoát mê cung
      } else if (walls[r][c] === 1) {
        cell.classList.add("wall");
        // [MỚI] Kiểm tra 4 ô kề để nối liền trực quan các bức tường mê cung lại với nhau
        if (r > 0 && walls[r - 1][c] === 1) cell.classList.add("wall-top");
        if (r < ROWS - 1 && walls[r + 1][c] === 1) cell.classList.add("wall-bottom");
        if (c > 0 && walls[r][c - 1] === 1) cell.classList.add("wall-left");
        if (c < COLS - 1 && walls[r][c + 1] === 1) cell.classList.add("wall-right");
      }
    }
  }
}

function onPointerDown(e, r, c) {
  if (isRunning) return;
  e.preventDefault();
  isPointerDown = true;

  if (r === startPos.r && c === startPos.c) {
    dragMode = "start";
  } else if (r === goalPos.r && c === goalPos.c) {
    dragMode = "goal";
  } else {
    clearPathsOnly();
    if (walls[r][c] === 1) {
      dragMode = "wall-remove";
      walls[r][c] = 0;
    } else {
      dragMode = "wall-add";
      walls[r][c] = 1;
    }
    syncGridState(grid1El);
    syncGridState(grid2El);
  }
}

function onPointerEnter(r, c) {
  if (!isPointerDown || isRunning) return;

  if (dragMode === "start") {
    if (walls[r][c] === 0 && !(r === goalPos.r && c === goalPos.c)) {
      startPos = { r, c };
      clearPathsOnly();
    }
  } else if (dragMode === "goal") {
    if (walls[r][c] === 0 && !(r === startPos.r && c === startPos.c)) {
      goalPos = { r, c };
      clearPathsOnly();
    }
  } else if (dragMode === "wall-add") {
    if (!(r === startPos.r && c === startPos.c) && !(r === goalPos.r && c === goalPos.c)) {
      walls[r][c] = 1;
      syncGridState(grid1El);
      syncGridState(grid2El);
    }
  } else if (dragMode === "wall-remove") {
    walls[r][c] = 0;
    syncGridState(grid1El);
    syncGridState(grid2El);
  }
}

// [MỚI] Xử lý chế độ "Nhấn giữ chuột để chạy, thả ra sẽ dừng" khi đang ở trong lượt chạy thuật toán
window.addEventListener("pointerdown", (e) => {
  if (!isRunning || !chkHoldToRun || !chkHoldToRun.checked) return;
  if (e.target.closest("button, input, label")) return; // Không can thiệp khi bấm nút điều khiển hoặc checkbox
  if (shouldStop) {
    shouldStop = false;
    btnResume.disabled = true;
    btnStop.disabled = false;
    if (resumeResolver) {
      const fn = resumeResolver;
      resumeResolver = null;
      fn();
    }
  }
});

window.addEventListener("pointerup", () => {
  isPointerDown = false;
  dragMode = null;
  if (isRunning && chkHoldToRun && chkHoldToRun.checked && !shouldStop) {
    shouldStop = true;
    btnStop.disabled = true;
    btnResume.disabled = false;
  }
});

// ===== 4. THUẬT TOÁN DIJKSTRA & A* (MANHATTAN HEURISTIC) =====
function manhattan(r, c) {
  return Math.abs(r - goalPos.r) + Math.abs(c - goalPos.c);
}

function runPathfinding(algorithm) {
  const key = (r, c) => `${r},${c}`;
  const dirs = [
    [-1, 0], [1, 0], [0, -1], [0, 1] // Lên, Xuống, Trái, Phải
  ];

  const startKey = key(startPos.r, startPos.c);
  const goalKey = key(goalPos.r, goalPos.c);

  const gScore = { [startKey]: 0 };
  const parent = {};
  const openList = [{
    r: startPos.r,
    c: startPos.c,
    g: 0,
    h: algorithm === "astar" ? manhattan(startPos.r, startPos.c) : 0,
    f: algorithm === "astar" ? manhattan(startPos.r, startPos.c) : 0
  }];

  const closedSet = new Set();
  const visitedSteps = [];
  let found = false;

  while (openList.length > 0) {
    // Lấy ô có f nhỏ nhất (với Dijkstra thì h = 0 nên f = g)
    openList.sort((a, b) => a.f - b.f || a.h - b.h);
    const current = openList.shift();
    const curKey = key(current.r, current.c);

    if (closedSet.has(curKey)) continue;
    closedSet.add(curKey);
    visitedSteps.push(current);

    if (curKey === goalKey) {
      found = true;
      break;
    }

    for (const [dr, dc] of dirs) {
      const nr = current.r + dr;
      const nc = current.c + dc;
      if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) continue;
      if (walls[nr][nc] === 1) continue;

      const nKey = key(nr, nc);
      if (closedSet.has(nKey)) continue;

      const tentativeG = current.g + 1;
      if (gScore[nKey] === undefined || tentativeG < gScore[nKey]) {
        gScore[nKey] = tentativeG;
        parent[nKey] = curKey;
        const h = algorithm === "astar" ? manhattan(nr, nc) : 0;
        openList.push({ r: nr, c: nc, g: tentativeG, h, f: tentativeG + h });
      }
    }
  }

  // Truy vết đường ngắn nhất
  const path = [];
  if (found) {
    let step = goalKey;
    while (step) {
      const [r, c] = step.split(",").map(Number);
      path.unshift({ r, c });
      step = parent[step];
    }
  }

  return { found, visitedSteps, path };
}


// [MỚI] Bộ phát âm thanh trực tiếp bằng Web Audio API (không cần file mp3 bên ngoài)
let audioCtx = null;
function getAudioContext() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

// [SỬA] Âm thanh tiếng chú chuột "chít chít" lớn hơn và rõ ràng hơn khi di chuyển
function playMouseSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  // Hai tiếng "chít" liên tiếp (tạo cảm giác sinh động hơn)
  [0, 0.09].forEach((offset, idx) => {
    const t = now + offset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = idx === 0 ? "sine" : "triangle";
    const baseFreq = idx === 0 ? 1200 : 1450;
    const peakFreq = idx === 0 ? 2100 : 2400;
    osc.frequency.setValueAtTime(baseFreq, t);
    osc.frequency.exponentialRampToValueAtTime(peakFreq, t + 0.04);
    osc.frequency.exponentialRampToValueAtTime(1500, t + 0.085);

    gain.gain.setValueAtTime(0.24, t); // [SỬA] Tăng âm lượng từ 0.06 lên 0.24
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.095);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.1);
  });
}

// [SỬA] Âm thanh mở cửa / mở khóa lớn hơn, dày hơn và vang hơn khi chú chuột tới lối thoát
function playDoorOpenSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  // 1. Tiếng chốt khóa bật mở rõ ràng (2 nhịp "cạch - cạch")
  [0, 0.09].forEach((offset, idx) => {
    const t = now + offset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(idx === 0 ? 280 : 210, t);
    osc.frequency.exponentialRampToValueAtTime(110, t + 0.1);
    gain.gain.setValueAtTime(0.42, t); // [SỬA] Tăng âm lượng chốt cửa lên 0.42
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.14);
  });

  // 2. Tiếng cửa kẽo kẹt mở ra lớn và dài hơn
  const osc2 = ctx.createOscillator();
  const gain2 = ctx.createGain();
  osc2.type = "sawtooth";
  osc2.frequency.setValueAtTime(260, now + 0.14);
  osc2.frequency.exponentialRampToValueAtTime(560, now + 0.46);
  gain2.gain.setValueAtTime(0.20, now + 0.14); // [SỬA] Tăng từ 0.05 lên 0.20
  gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.54);
  osc2.connect(gain2);
  gain2.connect(ctx.destination);
  osc2.start(now + 0.14);
  osc2.stop(now + 0.56);

  // 3. Hợp âm 4 nốt vang sáng báo mở cửa & thoát thành công (C5 - E5 - G5 - C6)
  [523.25, 659.25, 783.99, 1046.50].forEach((freq, idx) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine";
    const t = now + 0.30 + idx * 0.07;
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.26, t); // [SỬA] Tăng âm lượng từ 0.08 lên 0.26
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.40);
    o.connect(g);
    g.connect(ctx.destination);
    o.start(t);
    o.stop(t + 0.42);
  });
}

// ===== 5. HIỂN THỊ HOẠT ẢNH & CHỈ SỐ g, h, f =====
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// [MỚI] Hàm tạm dừng và chờ người dùng bấm nút Tiếp tục
function waitIfPaused(statPrefix) {
  if (!shouldStop) return Promise.resolve();
  document.getElementById(`${statPrefix}Status`).textContent = "Đã dừng";
  return new Promise((resolve) => {
    const prev = resumeResolver;
    resumeResolver = () => {
      if (prev) prev();
      document.getElementById(`${statPrefix}Status`).textContent = "Đang chạy...";
      resolve();
    };
  });
}

function renderCostBadge(cell, step, algorithm) {
  const hText = algorithm === "astar" ? `h:${step.h}` : "";
  cell.innerHTML = `
    <div class="cost-info">
      <div class="cost-top">
        <span>g:${step.g}</span>
        <span>${hText}</span>
      </div>
      <div class="cost-f">f:${step.f}</div>
    </div>
  `;
}

async function animateResult(container, result, algorithm) {
  const statPrefix = algorithm === "astar" ? "statAStar" : "statDijkstra";
  document.getElementById(`${statPrefix}Status`).textContent = "Đang chạy...";
  // [MỚI] Bắt đầu đo thời gian hoàn thành & đọc giới hạn thời gian (0 = không giới hạn)
  const startTime = performance.now();
  let pausedDuration = 0;
  const rawLimit = inputTimeLimit ? Number(inputTimeLimit.value) : 0;
  const timeLimitSec = rawLimit > 0 ? rawLimit : 0;
  const handleTimeout = (visitedCount) => {
    const elapsedSec = ((performance.now() - startTime - pausedDuration) / 1000).toFixed(2);
    document.getElementById(`${statPrefix}Visited`).textContent = visitedCount;
    document.getElementById(`${statPrefix}Path`).textContent = "-";
    document.getElementById(`${statPrefix}Time`).textContent = `${elapsedSec} s`;
    document.getElementById(`${statPrefix}Status`).textContent = "Đã hết thời gian";
    if (winBanner) {
      winBanner.textContent = `Đã hết thời gian (${timeLimitSec} s)! Chú chuột nhỏ chưa kịp thoát khỏi mê cung`;
      winBanner.classList.remove("hidden");
      winBanner.classList.add("fail");
    }
  };

  let visitedCount = 0; // [MỚI] Đếm số ô đã duyệt thực tế để thống kê chính xác nếu hết giờ
  for (const step of result.visitedSteps) {
    // [SỬA] Chờ tiếp tục thay vì thoát hẳn vòng lặp khi nhấn Dừng chạy
    if (shouldStop) {
      const pauseStart = performance.now();
      await waitIfPaused(statPrefix);
      pausedDuration += performance.now() - pauseStart; // [MỚI] Không cộng thời gian tạm dừng
    }

    // [MỚI] Kiểm tra nếu đã vượt quá giới hạn thời gian trong lúc duyệt ô
    if (timeLimitSec > 0 && (performance.now() - startTime - pausedDuration) / 1000 >= timeLimitSec) {
      handleTimeout(visitedCount);
      return;
    }
    visitedCount++;

    const isStart = step.r === startPos.r && step.c === startPos.c;
    const isGoal = step.r === goalPos.r && step.c === goalPos.c;

    if (!isStart && !isGoal) {
      const cell = getCell(container, step.r, step.c);
      cell.classList.add("visited");
      renderCostBadge(cell, step, algorithm);
      await sleep(Number(speedRange.value));
    }
  }

  if (result.found) {
    // [MỚI] Đặt biểu tượng Chìa khóa (🔑) ở giữa đường đi ngắn nhất để tạo hiệu ứng lấy chìa mở cửa
    const midIdx = result.path.length > 2 ? Math.floor(result.path.length / 2) : -1;
    let keyCell = null;
    if (midIdx > 0 && midIdx < result.path.length - 1) {
      const kp = result.path[midIdx];
      keyCell = getCell(container, kp.r, kp.c);
      if (keyCell) {
        keyCell.classList.add("has-key");
        keyCell.textContent = "🔑";
      }
    }

    // [MỚI] Theo dõi ô trước đó của Con chuột để xóa icon cũ khi chuột bước sang ô mới
    let prevMouseCell = null;

    for (let i = 0; i < result.path.length; i++) {
      const p = result.path[i];
      // [SỬA] Chờ tiếp tục thay vì thoát hẳn vòng lặp khi nhấn Dừng chạy
      if (shouldStop) {
        const pauseStart = performance.now();
        await waitIfPaused(statPrefix);
        pausedDuration += performance.now() - pauseStart; // [MỚI] Không cộng thời gian tạm dừng
      }

      // [MỚI] Kiểm tra nếu đã vượt quá giới hạn thời gian trong lúc con chuột đang di chuyển
      if (timeLimitSec > 0 && (performance.now() - startTime - pausedDuration) / 1000 >= timeLimitSec) {
        handleTimeout(visitedCount);
        return;
      }

      const isStart = p.r === startPos.r && p.c === startPos.c;
      const isGoal = p.r === goalPos.r && p.c === goalPos.c;
      const cell = getCell(container, p.r, p.c);

      // Xóa icon chuột ở ô cũ (trả lại ô đường đi màu xanh hoặc ô xuất phát trống)
      if (prevMouseCell) {
        prevMouseCell.classList.remove("mouse-moving");
        prevMouseCell.textContent = "";
      }

      if (isStart) {
        // Bắt đầu di chuyển từ ô xuất phát
        prevMouseCell = cell;
      } else if (isGoal) {
        // [MỚI] Hiệu ứng mở cửa (🔓) + phát âm thanh mở cửa ngay lúc con chuột tìm được lối ra
        playDoorOpenSound();
        cell.classList.add("door-opening");
        cell.textContent = "🔓";
        await sleep(Math.max(180, Number(speedRange.value) * 3));
        cell.classList.remove("door-opening");
        cell.classList.add("door-opened");
        cell.textContent = "🐭";
        prevMouseCell = null;
      } else {
        // [MỚI] Nếu chuột đi qua ô chứa Chìa khóa, thêm hiệu ứng nhặt chìa khóa
        if (i === midIdx && keyCell) {
          keyCell.classList.remove("has-key");
          keyCell.classList.add("key-collected");
        }
        // Đánh dấu đường ngắn nhất và vẽ Con chuột tại bước hiện tại
        cell.classList.remove("visited");
        cell.classList.add("path", "mouse-moving");
        cell.textContent = "🐭";
        playMouseSound(); // [SỬA] Phát tiếng chú chuột chít rõ hơn ở mỗi bước đi
        prevMouseCell = cell;
        await sleep(Math.max(15, Number(speedRange.value) / 2));
      }
    }
    // [MỚI] Tính và hiển thị thời gian hoàn thành (trừ thời gian tạm dừng)
    const elapsedSec = ((performance.now() - startTime - pausedDuration) / 1000).toFixed(2);
    document.getElementById(`${statPrefix}Visited`).textContent = result.visitedSteps.length;
    document.getElementById(`${statPrefix}Path`).textContent = result.path.length - 1 + " bước";
    document.getElementById(`${statPrefix}Time`).textContent = `${elapsedSec} s`;
    document.getElementById(`${statPrefix}Status`).textContent = "Hoàn thành";
    // [MỚI] Hiện dòng chúc mừng khi con chuột tìm được đường ra
    if (winBanner) {
      winBanner.textContent = "Chú chuột nhỏ đã thoát khỏi mê cung";
      winBanner.classList.remove("hidden", "fail"); // [SỬA] Gỡ trạng thái fail nếu lượt trước thất bại
    }
  } else {
    // [MỚI] Tính và hiển thị thời gian chạy ngay cả khi không tìm thấy đường
    const elapsedSec = ((performance.now() - startTime - pausedDuration) / 1000).toFixed(2);
    document.getElementById(`${statPrefix}Visited`).textContent = result.visitedSteps.length;
    document.getElementById(`${statPrefix}Path`).textContent = "-";
    document.getElementById(`${statPrefix}Time`).textContent = `${elapsedSec} s`;
    document.getElementById(`${statPrefix}Status`).textContent = "Không tìm thấy đường";
    // [MỚI] Hiện dòng thông báo ngược lại khi con chuột không tìm được đường ra
    if (winBanner) {
      winBanner.textContent = "Chú chuột nhỏ không tìm được đường thoát khỏi mê cung";
      winBanner.classList.remove("hidden");
      winBanner.classList.add("fail");
    }
  }
}

function setButtonsDisabled(state) {
  // [SỬA] Quản lý riêng nút Dừng chạy và Tiếp tục
  document.querySelectorAll(".btn").forEach((btn) => {
    if (btn.id === "btnStop") {
      btn.disabled = !state;
    } else if (btn.id === "btnResume") {
      btn.disabled = true; // Mặc định tắt khi bắt đầu chạy hoặc đã chạy xong
    } else {
      btn.disabled = state;
    }
  });
}

function clearPathsOnly() {
  syncGridState(grid1El);
  syncGridState(grid2El);
}

function resetStats() {
  // [MỚI] Ẩn dòng chúc mừng khi bắt đầu lượt chạy mới hoặc xóa đường đi
  if (winBanner) {
    winBanner.classList.add("hidden");
    winBanner.classList.remove("fail"); // [SỬA] Đặt lại trạng thái mặc định cho banner
  }
  ["statDijkstra", "statAStar"].forEach((prefix) => {
    document.getElementById(`${prefix}Visited`).textContent = "-";
    document.getElementById(`${prefix}Path`).textContent = "-";
    document.getElementById(`${prefix}Time`).textContent = "-"; // [MỚI] Reset cột Thời gian hoàn thành
    document.getElementById(`${prefix}Status`).textContent = "Chưa chạy";
  });
}

// ===== 6. GẮN SỰ KIỆN CHO CÁC NÚT BẤM =====
document.getElementById("btnDijkstra").addEventListener("click", async () => {
  if (isRunning) return;
  isRunning = true;
  shouldStop = false; // [MỚI] Đặt lại cờ dừng trước khi chạy
  resumeResolver = null; // [MỚI]
  setButtonsDisabled(true);

  cardBoard2.classList.add("hidden");
  boardsWrapper.classList.remove("compare-mode");
  updateGridLayoutStyle(); // [MỚI] Đồng bộ kích thước ô
  titleBoard1.textContent = "Thuật toán Dijkstra";
  clearPathsOnly();
  resetStats();

  const res = runPathfinding("dijkstra");
  await animateResult(grid1El, res, "dijkstra");

  isRunning = false;
  shouldStop = false; // [MỚI]
  resumeResolver = null; // [MỚI]
  setButtonsDisabled(false);
});

document.getElementById("btnAStar").addEventListener("click", async () => {
  if (isRunning) return;
  isRunning = true;
  shouldStop = false; // [MỚI] Đặt lại cờ dừng trước khi chạy
  resumeResolver = null; // [MỚI]
  setButtonsDisabled(true);

  cardBoard2.classList.add("hidden");
  boardsWrapper.classList.remove("compare-mode");
  updateGridLayoutStyle(); // [MỚI] Đồng bộ kích thước ô
  titleBoard1.textContent = "Thuật toán A* (Manhattan)";
  clearPathsOnly();
  resetStats();

  const res = runPathfinding("astar");
  await animateResult(grid1El, res, "astar");

  isRunning = false;
  shouldStop = false; // [MỚI]
  resumeResolver = null; // [MỚI]
  setButtonsDisabled(false);
});

document.getElementById("btnCompare").addEventListener("click", async () => {
  if (isRunning) return;
  isRunning = true;
  shouldStop = false; // [MỚI] Đặt lại cờ dừng trước khi chạy
  resumeResolver = null; // [MỚI]
  setButtonsDisabled(true);

  cardBoard2.classList.remove("hidden");
  boardsWrapper.classList.add("compare-mode");
  updateGridLayoutStyle(); // [MỚI] Đồng bộ kích thước ô
  titleBoard1.textContent = "Thuật toán Dijkstra";
  clearPathsOnly();
  resetStats();

  const resDijkstra = runPathfinding("dijkstra");
  const resAStar = runPathfinding("astar");

  await Promise.all([
    animateResult(grid1El, resDijkstra, "dijkstra"),
    animateResult(grid2El, resAStar, "astar")
  ]);

  isRunning = false;
  shouldStop = false; // [MỚI]
  resumeResolver = null; // [MỚI]
  setButtonsDisabled(false);
});

// [SỬA] Sự kiện nhấn nút Dừng chạy mê cung (chuyển sang tạm dừng và bật nút Tiếp tục)
btnStop.addEventListener("click", () => {
  if (!isRunning) return;
  shouldStop = true;
  btnStop.disabled = true;
  btnResume.disabled = false;
});

// [MỚI] Sự kiện nhấn nút Tiếp tục chạy mê cung
btnResume.addEventListener("click", () => {
  if (!isRunning || !shouldStop) return;
  shouldStop = false;
  btnResume.disabled = true;
  btnStop.disabled = false;
  if (resumeResolver) {
    const fn = resumeResolver;
    resumeResolver = null;
    fn();
  }
});

document.getElementById("btnSample").addEventListener("click", () => {
  gridError.classList.add("hidden");
  loadSampleMaze();
  clearPathsOnly();
  resetStats();
});

// [MỚI] Sự kiện nhấn nút Mê cung ngẫu nhiên
document.getElementById("btnRandom").addEventListener("click", () => {
  generateRandomMaze(); // [SỬA] Tạo mê cung khó dạng hành lang ngoằn ngoèo giống ảnh mẫu
  clearPathsOnly();
  resetStats();
});

// [MỚI] Sự kiện nhấn nút Áp dụng lưới
btnResizeGrid.addEventListener("click", applyCustomGridSize);

document.getElementById("btnClearPath").addEventListener("click", () => {
  clearPathsOnly();
  resetStats();
});

document.getElementById("btnClearAll").addEventListener("click", () => {
  walls = createEmptyMatrix();
  applyOuterBorderWalls(); // [MỚI] Giữ nguyên 4 viền tường đóng kín chỉ mở 1 lối thoát
  clearPathsOnly();
  resetStats();
});

chkShowCosts.addEventListener("change", () => {
  boardsWrapper.classList.toggle("hide-costs", !chkShowCosts.checked);
});

speedRange.addEventListener("input", () => {
  speedValue.textContent = `${speedRange.value} ms`;
});

// Khởi chạy lần đầu
loadSampleMaze();
