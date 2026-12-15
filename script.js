// --- NAVEGACIÓN GENERAL ---
function showScreen(screenId) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(screenId).classList.add('active');
}

document.getElementById('btnGoParchis').onclick = () => showScreen('parchisApp');
document.getElementById('btnGoStudy').onclick = () => {
  showScreen('studyApp');
  loadNotes();
  loadTasks();
};

// --- LÓGICA DEL PARCHÍS (Idéntica a la corregida) ---
const PLAYERS = ['green', 'yellow', 'blue', 'red']; 
const ROWS = 15, COLS = 15;
const COLORS = { green: '#009b3a', yellow: '#ffd700', blue: '#1565c0', red: '#d32f2f' };
const START_SLOTS = {
  green: [[1,1], [1,2], [2,1], [2,2]],          
  yellow: [[1,12], [1,13], [2,12], [2,13]],     
  red: [[12,1], [12,2], [13,1], [13,2]],        
  blue: [[12,12], [12,13], [13,12], [13,13]]    
};
const PATH = [
  [6,1], [6,2], [6,3], [6,4], [6,5], 
  [5,6], [4,6], [3,6], [2,6], [1,6], [0,6],
  [0,7], [0,8],
  [1,8], [2,8], [3,8], [4,8], [5,8],
  [6,9], [6,10], [6,11], [6,12], [6,13], [6,14],
  [7,14], 
  [8,14], [8,13], [8,12], [8,11], [8,10], [8,9],
  [9,8], [10,8], [11,8], [12,8], [13,8], [14,8],
  [14,7], 
  [14,6], [13,6], [12,6], [11,6], [10,6], [9,6],
  [8,5], [8,4], [8,3], [8,2], [8,1], [8,0],
  [7,0], 
  [6,0]
];
const START_INDEX = { green: 0, yellow: 17, blue: 34, red: 51 };

let board = [];
let pieces = [];
let currentPlayer = 'green';
let diceValue = 0;
let selectedPieceId = null;
let gameMode = 'pvp';
let isAiTurn = false;

const boardEl = document.getElementById('board');
const diceEl = document.getElementById('dice');
const rollBtn = document.getElementById('rollBtn');
const turnText = document.getElementById('turnText');
const turnDot = document.getElementById('turnDot');
const messageEl = document.getElementById('message');
const startScreen = document.getElementById('startScreen');
const gameArea = document.getElementById('gameArea');
const modeSelection = document.getElementById('modeSelection');

function initBoard() {
  board = Array.from({ length: ROWS }, () => Array(COLS).fill({ type: 'white', safe: false, arrow: null }));
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 6; c++) {
      board[r][c] = { type: 'green-bg', safe: false, arrow: null };
      board[r][14 - c] = { type: 'yellow-bg', safe: false, arrow: null };
      board[14 - r][c] = { type: 'red-bg', safe: false, arrow: null };
      board[14 - r][14 - c] = { type: 'blue-bg', safe: false, arrow: null };
    }
  }
  const innerZones = [{ r: 1, c: 1 }, { r: 1, c: 11 }, { r: 11, c: 1 }, { r: 11, c: 11 }];
  innerZones.forEach(zone => {
    for (let r = zone.r; r < zone.r + 2; r++) {
      for (let c = zone.c; c < zone.c + 2; c++) {
        board[r][c] = { type: 'inner-white', safe: false, arrow: null };
      }
    }
  });
  for (let c = 1; c <= 6; c++) board[7][c] = { type: 'path-green', safe: false, arrow: c === 1 ? 'right' : null };
  for (let c = 8; c <= 13; c++) board[7][c] = { type: 'path-blue', safe: false, arrow: c === 13 ? 'left' : null };
  for (let r = 1; r <= 6; r++) board[r][7] = { type: 'path-yellow', safe: false, arrow: r === 1 ? 'down' : null };
  for (let r = 8; r <= 13; r++) board[r][7] = { type: 'path-red', safe: false, arrow: r === 13 ? 'up' : null };
  board[7][7] = { type: 'center', safe: false, arrow: null };
  const stars = [[3, 7], [7, 11], [11, 7], [7, 3], [7, 6], [6, 7], [8, 7], [7, 8]];
  stars.forEach(([r, c]) => { if(board[r] && board[r][c]) board[r][c] = { ...board[r][c], safe: true }; });
}

function initPieces() {
  pieces = [];
  let id = 0;
  PLAYERS.forEach(player => {
    START_SLOTS[player].forEach(([r, c]) => {
      pieces.push({ id: id++, player, row: r, col: c, pathIndex: -1 });
    });
  });
}

function render() {
  boardEl.innerHTML = '';
  let validMoves = [];
  if (selectedPieceId !== null) {
    const p = pieces.find(p => p.id === selectedPieceId);
    if (p) validMoves = getValidMoves(p);
  }
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const cell = document.createElement('div');
      cell.className = 'cell';
      const data = board[r][c];
      if (data.type !== 'white') cell.classList.add(data.type);
      if (data.safe && !data.type.includes('inner')) cell.classList.add('star');
      if (data.arrow) cell.classList.add(`arrow-${data.arrow}`);
      if (data.type === 'center') cell.classList.add('center');
      if (validMoves.some(m => m.r === r && m.c === c)) cell.classList.add('valid-move');
      const cellPieces = pieces.filter(p => p.row === r && p.col === c);
      if (cellPieces.length > 0) {
        const p = cellPieces[0];
        const pieceEl = document.createElement('div');
        pieceEl.className = `piece ${p.player}`;
        if (p.id === selectedPieceId) pieceEl.classList.add('selected');
        pieceEl.onclick = (e) => {
          e.stopPropagation();
          if (isAiTurn || currentPlayer !== p.player || diceValue === 0) return;
          selectedPieceId = (selectedPieceId === p.id) ? null : p.id;
          render();
        };
        cell.appendChild(pieceEl);
      }
      cell.onclick = () => {
        if (isAiTurn || selectedPieceId === null) return;
        const p = pieces.find(p => p.id === selectedPieceId);
        if (p && validMoves.some(m => m.r === r && m.c === c)) movePiece(p, r, c);
        else setMessage("Movimiento no permitido");
      };
      boardEl.appendChild(cell);
    }
  }
  updateUI();
}

function getValidMoves(piece) {
  if (diceValue === 0) return [];
  const moves = [];
  if (piece.pathIndex === -1) {
    if (diceValue === 5) {
      const startIdx = START_INDEX[piece.player];
      const [r, c] = PATH[startIdx];
      if (!pieces.some(p => p.row === r && p.col === c && p.player === piece.player)) moves.push({ r, c, newIndex: startIdx });
    }
    return moves;
  }
  const newIndex = (piece.pathIndex + diceValue) % PATH.length;
  const [r, c] = PATH[newIndex];
  if (!pieces.some(p => p.row === r && p.col === c && p.player === piece.player && p.id !== piece.id)) moves.push({ r, c, newIndex });
  return moves;
}

function movePiece(piece, r, c) {
  pieces.forEach(e => {
    if (e.row === r && e.col === c && e.player !== piece.player) {
      const home = getHomeSlot(e.player);
      e.row = home.row; e.col = home.col; e.pathIndex = -1;
      setMessage(`¡${piece.player.toUpperCase()} COMIO A ${e.player.toUpperCase()}!`);
    }
  });
  piece.row = r; piece.col = c;
  const idx = PATH.findIndex(p => p[0] === r && p[1] === c);
  if (idx !== -1) piece.pathIndex = idx;
  diceValue = 0; diceEl.textContent = '🎲'; selectedPieceId = null;
  nextTurn();
}

function nextTurn() {
  const idx = PLAYERS.indexOf(currentPlayer);
  currentPlayer = PLAYERS[(idx + 1) % PLAYERS.length];
  updateUI(); render();
  if (gameMode === 'pve' && currentPlayer !== 'green') {
    isAiTurn = true; setMessage(`IA (${currentPlayer.toUpperCase()}) PENSANDO...`);
    setTimeout(aiTurn, 800);
  } else {
    isAiTurn = false; setMessage(`TURNO DE ${currentPlayer.toUpperCase()}`);
  }
}

function getHomeSlot(player) {
  const slots = START_SLOTS[player];
  for (let [r, c] of slots) { if (!pieces.some(p => p.row === r && p.col === c)) return { row: r, col: c }; }
  return { row: slots[0][0], col: slots[0][1] };
}

function rollDice() {
  if (isAiTurn || diceValue !== 0) return;
  diceValue = Math.floor(Math.random() * 6) + 1;
  diceEl.textContent = diceValue;
  const hasMoves = pieces.some(p => p.player === currentPlayer && getValidMoves(p).length > 0);
  if (!hasMoves) {
    setMessage(`SACASTE ${diceValue}. SIN MOVIMIENTOS.`);
    setTimeout(() => { diceValue = 0; diceEl.textContent = '🎲'; nextTurn(); }, 1500);
  } else {
    setMessage(`SACASTE ${diceValue}. SELECCIONA FICHA.`); render();
  }
}

function aiTurn() {
  diceValue = Math.floor(Math.random() * 6) + 1;
  diceEl.textContent = diceValue;
  setMessage(`IA (${currentPlayer.toUpperCase()}) SACA ${diceValue}...`);
  setTimeout(() => {
    const myPieces = pieces.filter(p => p.player === currentPlayer);
    const validMoves = [];
    myPieces.forEach(p => {
      getValidMoves(p).forEach(m => {
        const isCapture = pieces.some(e => e.row === m.r && e.col === m.c && e.player !== currentPlayer);
        validMoves.push({ piece: p, r: m.r, c: m.c, priority: isCapture ? 2 : 1 });
      });
    });
    if (validMoves.length > 0) {
      validMoves.sort((a, b) => b.priority - a.priority);
      const bestMove = validMoves[0];
      movePiece(bestMove.piece, bestMove.r, bestMove.c);
    } else {
      setMessage(`IA (${currentPlayer.toUpperCase()}) NO PUEDE MOVER.`);
      setTimeout(() => { diceValue = 0; diceEl.textContent = '🎲'; nextTurn(); }, 1000);
    }
  }, 800);
}

function updateUI() {
  turnText.textContent = `TURNO: ${currentPlayer.toUpperCase()}`;
  turnDot.style.backgroundColor = COLORS[currentPlayer];
  rollBtn.disabled = isAiTurn || diceValue !== 0;
}
function setMessage(txt) { messageEl.textContent = txt; }

function startGame(mode) {
  gameMode = mode; currentPlayer = 'green'; diceValue = 0; selectedPieceId = null; isAiTurn = false;
  startScreen.classList.add('hidden'); gameArea.classList.remove('hidden');
  initBoard(); initPieces(); render();
  setMessage('¡TURNO DE VERDE! Saca un 5 para salir.');
}

document.getElementById('btnStart').onclick = () => { modeSelection.classList.remove('hidden'); };
document.getElementById('btnPvP').onclick = () => startGame('pvp');
document.getElementById('btnPvE').onclick = () => startGame('pve');
document.getElementById('btnRestart').onclick = () => {
  startScreen.classList.remove('hidden'); gameArea.classList.add('hidden'); modeSelection.classList.add('hidden');
};
rollBtn.onclick = rollDice;
diceEl.onclick = rollDice;


// --- LÓGICA DE LA ZONA DE ESTUDIO ---
// Apuntes
const notesArea = document.getElementById('notesArea');
document.getElementById('btnSaveNotes').onclick = () => {
  localStorage.setItem('studyNotes', notesArea.value);
  alert('Apuntes guardados correctamente.');
};
function loadNotes() {
  const saved = localStorage.getItem('studyNotes');
  if (saved) notesArea.value = saved;
}

// Tareas
const taskInput = document.getElementById('taskInput');
const taskList = document.getElementById('taskList');
let tasks = [];

document.getElementById('btnAddTask').onclick = () => {
  const text = taskInput.value.trim();
  if (text) {
    tasks.push(text);
    taskInput.value = '';
    renderTasks();
    saveTasks();
  }
};

function renderTasks() {
  taskList.innerHTML = '';
  tasks.forEach((task, index) => {
    const li = document.createElement('li');
    li.textContent = task;
    const deleteBtn = document.createElement('button');
    deleteBtn.textContent = 'X';
    deleteBtn.onclick = () => {
      tasks.splice(index, 1);
      renderTasks();
      saveTasks();
    };
    li.appendChild(deleteBtn);
    taskList.appendChild(li);
  });
}

function saveTasks() {
  localStorage.setItem('studyTasks', JSON.stringify(tasks));
}

function loadTasks() {
  const saved = localStorage.getItem('studyTasks');
  if (saved) {
    tasks = JSON.parse(saved);
    renderTasks();
  }
}