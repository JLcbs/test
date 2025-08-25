// 游戏配置
const BOARD_WIDTH = 10;
const BOARD_HEIGHT = 20;
const BLOCK_SIZE = 30;

// 游戏状态
let gameState = {
    board: [],
    currentPiece: null,
    nextPiece: null,
    score: 0,
    level: 1,
    lines: 0,
    gameRunning: false,
    gamePaused: false,
    dropTime: 0,
    lastTime: 0
};

// 方块形状定义
const PIECES = {
    I: {
        shape: [
            [1, 1, 1, 1]
        ],
        color: '#00f5ff'
    },
    O: {
        shape: [
            [1, 1],
            [1, 1]
        ],
        color: '#ffff00'
    },
    T: {
        shape: [
            [0, 1, 0],
            [1, 1, 1]
        ],
        color: '#a000f0'
    },
    S: {
        shape: [
            [0, 1, 1],
            [1, 1, 0]
        ],
        color: '#00f000'
    },
    Z: {
        shape: [
            [1, 1, 0],
            [0, 1, 1]
        ],
        color: '#f00000'
    },
    J: {
        shape: [
            [1, 0, 0],
            [1, 1, 1]
        ],
        color: '#0000f0'
    },
    L: {
        shape: [
            [0, 0, 1],
            [1, 1, 1]
        ],
        color: '#ff7f00'
    }
};

// 获取DOM元素
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const nextCanvas = document.getElementById('nextCanvas');
const nextCtx = nextCanvas.getContext('2d');

const startBtn = document.getElementById('startBtn');
const pauseBtn = document.getElementById('pauseBtn');
const restartBtn = document.getElementById('restartBtn');
const gameOverDiv = document.getElementById('gameOver');

const currentScoreSpan = document.getElementById('currentScore');
const highScoreSpan = document.getElementById('highScore');
const levelSpan = document.getElementById('level');
const linesSpan = document.getElementById('lines');
const finalScoreSpan = document.getElementById('finalScore');

// 初始化游戏
function initGame() {
    // 初始化游戏板
    gameState.board = Array(BOARD_HEIGHT).fill().map(() => Array(BOARD_WIDTH).fill(0));
    
    // 重置游戏状态
    gameState.score = 0;
    gameState.level = 1;
    gameState.lines = 0;
    gameState.gameRunning = false;
    gameState.gamePaused = false;
    gameState.dropTime = 0;
    gameState.lastTime = 0;
    
    // 生成第一个方块
    gameState.nextPiece = createPiece();
    spawnPiece();
    
    // 更新显示
    updateDisplay();
    
    // 隐藏游戏结束界面
    gameOverDiv.style.display = 'none';
    
    // 加载最高分
    loadHighScore();
}

// 创建随机方块
function createPiece() {
    const pieceTypes = Object.keys(PIECES);
    const randomType = pieceTypes[Math.floor(Math.random() * pieceTypes.length)];
    const piece = PIECES[randomType];
    
    return {
        shape: piece.shape,
        color: piece.color,
        x: Math.floor(BOARD_WIDTH / 2) - Math.floor(piece.shape[0].length / 2),
        y: 0
    };
}

// 生成新方块
function spawnPiece() {
    gameState.currentPiece = gameState.nextPiece;
    gameState.nextPiece = createPiece();
    
    // 检查游戏是否结束
    if (isCollision(gameState.currentPiece, 0, 0)) {
        gameOver();
        return;
    }
    
    drawNextPiece();
}

// 检查碰撞
function isCollision(piece, dx, dy) {
    const newX = piece.x + dx;
    const newY = piece.y + dy;
    
    for (let y = 0; y < piece.shape.length; y++) {
        for (let x = 0; x < piece.shape[y].length; x++) {
            if (piece.shape[y][x]) {
                const boardX = newX + x;
                const boardY = newY + y;
                
                // 检查边界
                if (boardX < 0 || boardX >= BOARD_WIDTH || boardY >= BOARD_HEIGHT) {
                    return true;
                }
                
                // 检查是否与已有方块碰撞
                if (boardY >= 0 && gameState.board[boardY][boardX]) {
                    return true;
                }
            }
        }
    }
    
    return false;
}

// 移动方块
function movePiece(dx, dy) {
    if (!gameState.gameRunning || gameState.gamePaused) return;
    
    if (!isCollision(gameState.currentPiece, dx, dy)) {
        gameState.currentPiece.x += dx;
        gameState.currentPiece.y += dy;
        draw();
        return true;
    }
    return false;
}

// 旋转方块
function rotatePiece() {
    if (!gameState.gameRunning || gameState.gamePaused) return;
    
    const rotated = rotateMatrix(gameState.currentPiece.shape);
    const originalShape = gameState.currentPiece.shape;
    
    gameState.currentPiece.shape = rotated;
    
    // 检查旋转后是否发生碰撞
    if (isCollision(gameState.currentPiece, 0, 0)) {
        // 尝试向左右移动来避免碰撞
        let canRotate = false;
        for (let offset = 1; offset <= 2; offset++) {
            if (!isCollision(gameState.currentPiece, -offset, 0)) {
                gameState.currentPiece.x -= offset;
                canRotate = true;
                break;
            }
            if (!isCollision(gameState.currentPiece, offset, 0)) {
                gameState.currentPiece.x += offset;
                canRotate = true;
                break;
            }
        }
        
        if (!canRotate) {
            gameState.currentPiece.shape = originalShape;
        }
    }
    
    draw();
}

// 旋转矩阵
function rotateMatrix(matrix) {
    const rows = matrix.length;
    const cols = matrix[0].length;
    const rotated = Array(cols).fill().map(() => Array(rows).fill(0));
    
    for (let i = 0; i < rows; i++) {
        for (let j = 0; j < cols; j++) {
            rotated[j][rows - 1 - i] = matrix[i][j];
        }
    }
    
    return rotated;
}

// 硬下降（瞬间下降）
function hardDrop() {
    if (!gameState.gameRunning || gameState.gamePaused) return;
    
    while (movePiece(0, 1)) {
        // 继续下降直到碰撞
    }
    
    lockPiece();
}

// 锁定方块
function lockPiece() {
    const piece = gameState.currentPiece;
    
    // 将方块添加到游戏板
    for (let y = 0; y < piece.shape.length; y++) {
        for (let x = 0; x < piece.shape[y].length; x++) {
            if (piece.shape[y][x]) {
                const boardX = piece.x + x;
                const boardY = piece.y + y;
                if (boardY >= 0) {
                    gameState.board[boardY][boardX] = piece.color;
                }
            }
        }
    }
    
    // 检查并清除完整的行
    clearLines();
    
    // 生成新方块
    spawnPiece();
}

// 清除完整的行
function clearLines() {
    let linesCleared = 0;
    
    for (let y = BOARD_HEIGHT - 1; y >= 0; y--) {
        if (gameState.board[y].every(cell => cell !== 0)) {
            gameState.board.splice(y, 1);
            gameState.board.unshift(Array(BOARD_WIDTH).fill(0));
            linesCleared++;
            y++; // 重新检查同一行
        }
    }
    
    if (linesCleared > 0) {
        updateScore(linesCleared);
        gameState.lines += linesCleared;
        
        // 每10行增加一个等级
        const newLevel = Math.floor(gameState.lines / 10) + 1;
        if (newLevel > gameState.level) {
            gameState.level = newLevel;
        }
        
        updateDisplay();
    }
}

// 更新分数
function updateScore(linesCleared) {
    const baseScore = [0, 100, 300, 500, 800];
    const points = baseScore[linesCleared] * gameState.level;
    gameState.score += points;
}

// 游戏主循环
function gameLoop(currentTime) {
    if (!gameState.gameRunning || gameState.gamePaused) {
        requestAnimationFrame(gameLoop);
        return;
    }
    
    const deltaTime = currentTime - gameState.lastTime;
    gameState.lastTime = currentTime;
    gameState.dropTime += deltaTime;
    
    // 根据等级调整下降速度
    const dropInterval = Math.max(100, 1000 - (gameState.level - 1) * 100);
    
    if (gameState.dropTime > dropInterval) {
        if (!movePiece(0, 1)) {
            lockPiece();
        }
        gameState.dropTime = 0;
    }
    
    draw();
    requestAnimationFrame(gameLoop);
}

// 绘制游戏
function draw() {
    // 清除画布
    ctx.fillStyle = '#1a202c';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // 绘制游戏板
    drawBoard();
    
    // 绘制当前方块
    if (gameState.currentPiece) {
        drawPiece(ctx, gameState.currentPiece, gameState.currentPiece.x, gameState.currentPiece.y);
    }
    
    // 绘制网格
    drawGrid();
}

// 绘制游戏板
function drawBoard() {
    for (let y = 0; y < BOARD_HEIGHT; y++) {
        for (let x = 0; x < BOARD_WIDTH; x++) {
            if (gameState.board[y][x]) {
                ctx.fillStyle = gameState.board[y][x];
                ctx.fillRect(x * BLOCK_SIZE, y * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
                
                // 绘制方块边框
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 1;
                ctx.strokeRect(x * BLOCK_SIZE, y * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
            }
        }
    }
}

// 绘制方块
function drawPiece(context, piece, offsetX, offsetY) {
    context.fillStyle = piece.color;
    
    for (let y = 0; y < piece.shape.length; y++) {
        for (let x = 0; x < piece.shape[y].length; x++) {
            if (piece.shape[y][x]) {
                const drawX = (offsetX + x) * BLOCK_SIZE;
                const drawY = (offsetY + y) * BLOCK_SIZE;
                
                context.fillRect(drawX, drawY, BLOCK_SIZE, BLOCK_SIZE);
                
                // 绘制方块边框
                context.strokeStyle = '#ffffff';
                context.lineWidth = 1;
                context.strokeRect(drawX, drawY, BLOCK_SIZE, BLOCK_SIZE);
            }
        }
    }
}

// 绘制网格
function drawGrid() {
    ctx.strokeStyle = '#2d3748';
    ctx.lineWidth = 1;
    
    // 垂直线
    for (let x = 0; x <= BOARD_WIDTH; x++) {
        ctx.beginPath();
        ctx.moveTo(x * BLOCK_SIZE, 0);
        ctx.lineTo(x * BLOCK_SIZE, canvas.height);
        ctx.stroke();
    }
    
    // 水平线
    for (let y = 0; y <= BOARD_HEIGHT; y++) {
        ctx.beginPath();
        ctx.moveTo(0, y * BLOCK_SIZE);
        ctx.lineTo(canvas.width, y * BLOCK_SIZE);
        ctx.stroke();
    }
}

// 绘制下一个方块
function drawNextPiece() {
    nextCtx.fillStyle = '#1a202c';
    nextCtx.fillRect(0, 0, nextCanvas.width, nextCanvas.height);
    
    if (gameState.nextPiece) {
        const piece = gameState.nextPiece;
        const blockSize = 20;
        const offsetX = (nextCanvas.width - piece.shape[0].length * blockSize) / 2 / blockSize;
        const offsetY = (nextCanvas.height - piece.shape.length * blockSize) / 2 / blockSize;
        
        nextCtx.fillStyle = piece.color;
        
        for (let y = 0; y < piece.shape.length; y++) {
            for (let x = 0; x < piece.shape[y].length; x++) {
                if (piece.shape[y][x]) {
                    const drawX = (offsetX + x) * blockSize;
                    const drawY = (offsetY + y) * blockSize;
                    
                    nextCtx.fillRect(drawX, drawY, blockSize, blockSize);
                    
                    // 绘制方块边框
                    nextCtx.strokeStyle = '#ffffff';
                    nextCtx.lineWidth = 1;
                    nextCtx.strokeRect(drawX, drawY, blockSize, blockSize);
                }
            }
        }
    }
}

// 更新显示
function updateDisplay() {
    currentScoreSpan.textContent = gameState.score;
    levelSpan.textContent = gameState.level;
    linesSpan.textContent = gameState.lines;
    
    // 更新最高分
    const highScore = getHighScore();
    if (gameState.score > highScore) {
        saveHighScore(gameState.score);
    }
    highScoreSpan.textContent = getHighScore();
}

// 保存最高分
function saveHighScore(score) {
    localStorage.setItem('tetrisHighScore', score);
}

// 获取最高分
function getHighScore() {
    return parseInt(localStorage.getItem('tetrisHighScore')) || 0;
}

// 加载最高分
function loadHighScore() {
    highScoreSpan.textContent = getHighScore();
}

// 开始游戏
function startGame() {
    if (!gameState.gameRunning) {
        gameState.gameRunning = true;
        gameState.gamePaused = false;
        gameState.lastTime = performance.now();
        startBtn.textContent = '重新开始';
        pauseBtn.disabled = false;
        requestAnimationFrame(gameLoop);
    } else {
        // 重新开始游戏
        initGame();
        startGame();
    }
}

// 暂停/继续游戏
function togglePause() {
    if (gameState.gameRunning) {
        gameState.gamePaused = !gameState.gamePaused;
        pauseBtn.textContent = gameState.gamePaused ? '继续' : '暂停';
        
        if (!gameState.gamePaused) {
            gameState.lastTime = performance.now();
        }
    }
}

// 游戏结束
function gameOver() {
    gameState.gameRunning = false;
    gameState.gamePaused = false;
    
    // 更新最高分
    const highScore = getHighScore();
    if (gameState.score > highScore) {
        saveHighScore(gameState.score);
        highScoreSpan.textContent = gameState.score;
    }
    
    // 显示游戏结束界面
    finalScoreSpan.textContent = gameState.score;
    gameOverDiv.style.display = 'block';
    
    // 重置按钮状态
    startBtn.textContent = '开始游戏';
    pauseBtn.textContent = '暂停';
    pauseBtn.disabled = true;
}

// 键盘事件处理
document.addEventListener('keydown', (event) => {
    if (!gameState.gameRunning || gameState.gamePaused) {
        if (event.key === 'p' || event.key === 'P') {
            togglePause();
        }
        return;
    }
    
    switch (event.key) {
        case 'ArrowLeft':
        case 'a':
        case 'A':
            movePiece(-1, 0);
            break;
        case 'ArrowRight':
        case 'd':
        case 'D':
            movePiece(1, 0);
            break;
        case 'ArrowDown':
        case 's':
        case 'S':
            movePiece(0, 1);
            break;
        case 'ArrowUp':
        case 'w':
        case 'W':
            rotatePiece();
            break;
        case ' ':
            event.preventDefault();
            hardDrop();
            break;
        case 'p':
        case 'P':
            togglePause();
            break;
    }
});

// 事件监听器
startBtn.addEventListener('click', startGame);
pauseBtn.addEventListener('click', togglePause);
restartBtn.addEventListener('click', () => {
    initGame();
    startGame();
});

// 初始化游戏
initGame();
draw(); 