const COLS = 10;
const ROWS = 20;
const BLOCK_SIZE = 30;

const COLORS = ['#00f0f0', '#0000f0', '#f0a000', '#f0f000', '#00f000', '#a000f0', '#f00000'];

const SHAPES = [
    [[1,1,1,1]],                    // I
    [[1,0,0],[1,1,1]],              // J
    [[0,0,1],[1,1,1]],              // L
    [[1,1],[1,1]],                  // O
    [[0,1,1],[1,1,0]],              // S
    [[0,1,0],[1,1,1]],              // T
    [[1,1,0],[0,1,1]],              // Z
];

const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const nextCanvas = document.getElementById('next-canvas');
const nextCtx = nextCanvas.getContext('2d');

let board = Array.from({length: ROWS}, () => Array(COLS).fill(0));
let score = 0;
let level = 1;
let lines = 0;
let gameOver = false;
let paused = false;
let dropInterval;
let lastDrop = 0;

let current = null;
let next = null;

const music = new TetrisMusic();

function randomPiece() {
    const idx = Math.floor(Math.random() * SHAPES.length);
    return {
        shape: SHAPES[idx],
        color: COLORS[idx],
        x: Math.floor(COLS / 2) - Math.ceil(SHAPES[idx][0].length / 2),
        y: 0
    };
}

function rotate(shape) {
    const rows = shape.length;
    const cols = shape[0].length;
    const rotated = [];
    for (let c = 0; c < cols; c++) {
        rotated.push([]);
        for (let r = rows - 1; r >= 0; r--) {
            rotated[c].push(shape[r][c]);
        }
    }
    return rotated;
}

function valid(piece, shape, offsetX, offsetY) {
    for (let r = 0; r < shape.length; r++) {
        for (let c = 0; c < shape[r].length; c++) {
            if (!shape[r][c]) continue;
            const nx = piece.x + c + offsetX;
            const ny = piece.y + r + offsetY;
            if (nx < 0 || nx >= COLS || ny >= ROWS) return false;
            if (ny >= 0 && board[ny][nx]) return false;
        }
    }
    return true;
}

function lock() {
    for (let r = 0; r < current.shape.length; r++) {
        for (let c = 0; c < current.shape[r].length; c++) {
            if (!current.shape[r][c]) continue;
            const y = current.y + r;
            const x = current.x + c;
            if (y < 0) {
                triggerGameOver();
                return;
            }
            board[y][x] = current.color;
        }
    }
    clearLines();
    current = next;
    next = randomPiece();
    drawNext();
    if (!valid(current, current.shape, 0, 0)) {
        triggerGameOver();
    }
}

function clearLines() {
    let cleared = 0;
    for (let r = ROWS - 1; r >= 0; r--) {
        if (board[r].every(cell => cell !== 0)) {
            board.splice(r, 1);
            board.unshift(Array(COLS).fill(0));
            cleared++;
            r++;
        }
    }
    if (cleared > 0) {
        const points = [0, 100, 300, 500, 800];
        score += points[cleared] * level;
        lines += cleared;
        level = Math.floor(lines / 10) + 1;
        updateUI();
    }
}

function getDropSpeed() {
    return Math.max(100, 800 - (level - 1) * 80);
}

function ghostY() {
    let offset = 0;
    while (valid(current, current.shape, 0, offset + 1)) {
        offset++;
    }
    return current.y + offset;
}

function drawBlock(context, x, y, color, alpha) {
    context.globalAlpha = alpha || 1;
    context.fillStyle = color;
    context.fillRect(x * BLOCK_SIZE, y * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
    context.strokeStyle = 'rgba(0,0,0,0.3)';
    context.lineWidth = 1;
    context.strokeRect(x * BLOCK_SIZE, y * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
    // highlight
    context.fillStyle = 'rgba(255,255,255,0.15)';
    context.fillRect(x * BLOCK_SIZE + 2, y * BLOCK_SIZE + 2, BLOCK_SIZE - 8, 4);
    context.globalAlpha = 1;
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw board
    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            if (board[r][c]) {
                drawBlock(ctx, c, r, board[r][c]);
            }
        }
    }

    if (!current) return;

    // Draw ghost piece
    const ghostPosY = ghostY();
    for (let r = 0; r < current.shape.length; r++) {
        for (let c = 0; c < current.shape[r].length; c++) {
            if (!current.shape[r][c]) continue;
            const gx = current.x + c;
            const gy = ghostPosY + r;
            if (gy >= 0) {
                drawBlock(ctx, gx, gy, current.color, 0.25);
            }
        }
    }

    // Draw current piece
    for (let r = 0; r < current.shape.length; r++) {
        for (let c = 0; c < current.shape[r].length; c++) {
            if (!current.shape[r][c]) continue;
            if (current.y + r >= 0) {
                drawBlock(ctx, current.x + c, current.y + r, current.color);
            }
        }
    }
}

function drawNext() {
    nextCtx.clearRect(0, 0, nextCanvas.width, nextCanvas.height);
    const shape = next.shape;
    const offsetX = Math.floor((4 - shape[0].length) / 2);
    const offsetY = Math.floor((4 - shape.length) / 2);
    for (let r = 0; r < shape.length; r++) {
        for (let c = 0; c < shape[r].length; c++) {
            if (!shape[r][c]) continue;
            drawBlock(nextCtx, offsetX + c, offsetY + r, next.color);
        }
    }
}

function updateUI() {
    document.getElementById('score').textContent = score;
    document.getElementById('level').textContent = level;
    document.getElementById('lines').textContent = lines;
}

function drop() {
    if (valid(current, current.shape, 0, 1)) {
        current.y++;
    } else {
        lock();
    }
}

function hardDrop() {
    let dropped = 0;
    while (valid(current, current.shape, 0, 1)) {
        current.y++;
        dropped++;
    }
    score += dropped * 2;
    updateUI();
    lock();
}

function triggerGameOver() {
    gameOver = true;
    music.stop();
    document.getElementById('final-score').textContent = score;
    document.getElementById('gameover-overlay').classList.add('active');
}

function gameLoop(time) {
    if (gameOver) return;
    if (!paused) {
        if (time - lastDrop > getDropSpeed()) {
            drop();
            lastDrop = time;
        }
        draw();
    }
    requestAnimationFrame(gameLoop);
}

document.addEventListener('keydown', (e) => {
    if (gameOver) return;

    if (e.key === 'p' || e.key === 'P') {
        paused = !paused;
        document.getElementById('pause-overlay').classList.toggle('active', paused);
        if (paused) music.stop();
        else if (document.getElementById('music-btn').textContent.includes('ON')) music.start();
        return;
    }

    if (paused) return;

    switch (e.key) {
        case 'ArrowLeft':
            if (valid(current, current.shape, -1, 0)) current.x--;
            break;
        case 'ArrowRight':
            if (valid(current, current.shape, 1, 0)) current.x++;
            break;
        case 'ArrowDown':
            if (valid(current, current.shape, 0, 1)) {
                current.y++;
                score += 1;
                updateUI();
                lastDrop = performance.now();
            }
            break;
        case 'ArrowUp':
            const rotated = rotate(current.shape);
            if (valid(current, rotated, 0, 0)) {
                current.shape = rotated;
            } else if (valid(current, rotated, 1, 0)) {
                current.x++;
                current.shape = rotated;
            } else if (valid(current, rotated, -1, 0)) {
                current.x--;
                current.shape = rotated;
            }
            break;
        case ' ':
            e.preventDefault();
            hardDrop();
            break;
    }
});

document.getElementById('music-btn').addEventListener('click', () => {
    const btn = document.getElementById('music-btn');
    const playing = music.toggle();
    btn.textContent = playing ? '♪ BGM ON' : '♪ BGM OFF';
});

// Init
current = randomPiece();
next = randomPiece();
drawNext();
updateUI();
music.start();
requestAnimationFrame(gameLoop);
