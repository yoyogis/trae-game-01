import levels from './levels.js';

// 游戏配置
const gameConfig = {
    tileSize: 60,
    playerSpeed: 0.2,
    levels: levels
};

// 游戏状态
const gameState = {
    currentLevel: 0,
    playerPosition: { x: 0, y: 0 },
    boxes: [],
    targets: [],
    walls: [],
    moves: 0,
    isGameOver: false,
    isLevelCompleted: false
};

// DOM 元素
const gameSvg = document.getElementById('game-svg');
const levelNumberElement = document.getElementById('level-number');
const moveCountElement = document.getElementById('move-count');
const onlineCountElement = document.getElementById('online-count');
const resetButton = document.getElementById('reset-button');
const nextLevelButton = document.getElementById('next-level-button');

// 音效元素

// Socket.io 客户端
const socket = io();

// 会话ID管理
let sessionId = localStorage.getItem('sokobanSessionId');
if (!sessionId) {
    sessionId = generateSessionId();
    localStorage.setItem('sokobanSessionId', sessionId);
}

// 生成唯一会话ID
function generateSessionId() {
    return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
}


// 初始化游戏
function initGame() {
    // 注册事件监听器
    resetButton.addEventListener('click', resetLevel);
    nextLevelButton.addEventListener('click', nextLevel);
    document.addEventListener('keydown', handleKeyDown);
    
    // 加载保存的游戏进度
    loadSavedProgress();
    
    // 监听Socket.io事件
    socket.on('connect', () => {
        console.log('Connected to server');
    });
    
    socket.on('online-users', (count) => {
        onlineCountElement.textContent = count;
    });
}

// 加载保存的游戏进度
async function loadSavedProgress() {
    try {
        const response = await fetch(`/api/game-progress/load?sessionId=${sessionId}`);
        if (response.status === 404) {
            // 没有保存的进度，加载第一关
            loadLevel(gameState.currentLevel);
            return;
        }
        
        if (!response.ok) {
            throw new Error('Failed to load saved progress');
        }
        
        const savedProgress = await response.json();
        
        // 应用保存的进度
        gameState.currentLevel = savedProgress.currentLevel;
        gameState.playerPosition = savedProgress.playerPosition;
        gameState.boxes = savedProgress.boxes;
        gameState.moves = savedProgress.moves;
        
        // 加载关卡
        loadLevelFromSavedProgress(savedProgress.currentLevel);
        
        console.log('Loaded saved progress');
    } catch (error) {
        console.error('Error loading saved progress:', error);
        // 加载第一关
        loadLevel(gameState.currentLevel);
    }
}

// 从保存的进度加载关卡
function loadLevelFromSavedProgress(levelIndex) {
    // 重置游戏状态
    gameState.targets = [];
    gameState.walls = [];
    gameState.isLevelCompleted = false;
    nextLevelButton.disabled = true;
    
    // 更新关卡显示
    levelNumberElement.textContent = levelIndex + 1;
    moveCountElement.textContent = gameState.moves;
    
    // 获取关卡数据
    const levelData = gameConfig.levels[levelIndex];
    
    // 计算游戏区域大小
    const width = levelData[0].length * gameConfig.tileSize;
    const height = levelData.length * gameConfig.tileSize;
    
    // 设置 SVG 画布大小
    gameSvg.setAttribute('width', width);
    gameSvg.setAttribute('height', height);
    
    // 清空 SVG 画布
    gameSvg.innerHTML = '';
    
    // 解析关卡数据
    for (let y = 0; y < levelData.length; y++) {
        const row = levelData[y];
        for (let x = 0; x < row.length; x++) {
            const cell = row[x];
            const xPos = x * gameConfig.tileSize;
            const yPos = y * gameConfig.tileSize;
            
            // 渲染地板
            const floor = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
            floor.setAttribute('x', xPos);
            floor.setAttribute('y', yPos);
            floor.setAttribute('width', gameConfig.tileSize);
            floor.setAttribute('height', gameConfig.tileSize);
            floor.classList.add('floor');
            gameSvg.appendChild(floor);
            
            // 根据单元格类型渲染不同元素
            switch (cell) {
                case '#':
                    // 渲染墙壁
                    const wall = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
                    wall.setAttribute('x', xPos);
                    wall.setAttribute('y', yPos);
                    wall.setAttribute('width', gameConfig.tileSize);
                    wall.setAttribute('height', gameConfig.tileSize);
                    wall.classList.add('wall');
                    gameSvg.appendChild(wall);
                    gameState.walls.push({ x, y });
                    break;
                    
                case 'T':
                    // 渲染目标位置
                    gameState.targets.push({ x, y });
                    renderTarget({ x, y });
                    break;
            }
        }
    }
    
    // 渲染玩家
    renderPlayer();
    
    // 渲染箱子
    gameState.boxes.forEach(box => renderBox(box));
    
    // 检查关卡是否已经完成
    checkLevelCompletion();
}

// 加载指定关卡
function loadLevel(levelIndex) {
    // 重置游戏状态
    gameState.boxes = [];
    gameState.targets = [];
    gameState.walls = [];
    gameState.moves = 0;
    gameState.isLevelCompleted = false;
    nextLevelButton.disabled = true;
    
    // 更新关卡显示
    levelNumberElement.textContent = levelIndex + 1;
    moveCountElement.textContent = gameState.moves;
    
    // 获取关卡数据
    const levelData = gameConfig.levels[levelIndex];
    
    // 计算游戏区域大小
    const width = levelData[0].length * gameConfig.tileSize;
    const height = levelData.length * gameConfig.tileSize;
    
    // 设置 SVG 画布大小
    gameSvg.setAttribute('width', width);
    gameSvg.setAttribute('height', height);
    
    // 清空 SVG 画布
    gameSvg.innerHTML = '';
    
    // 解析关卡数据
    for (let y = 0; y < levelData.length; y++) {
        const row = levelData[y];
        for (let x = 0; x < row.length; x++) {
            const cell = row[x];
            const xPos = x * gameConfig.tileSize;
            const yPos = y * gameConfig.tileSize;
            
            // 渲染地板
            const floor = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
            floor.setAttribute('x', xPos);
            floor.setAttribute('y', yPos);
            floor.setAttribute('width', gameConfig.tileSize);
            floor.setAttribute('height', gameConfig.tileSize);
            floor.classList.add('floor');
            gameSvg.appendChild(floor);
            
            // 根据单元格类型渲染不同元素
            switch (cell) {
                case '#':
                    // 渲染墙壁
                    const wall = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
                    wall.setAttribute('x', xPos);
                    wall.setAttribute('y', yPos);
                    wall.setAttribute('width', gameConfig.tileSize);
                    wall.setAttribute('height', gameConfig.tileSize);
                    wall.classList.add('wall');
                    gameSvg.appendChild(wall);
                    gameState.walls.push({ x, y });
                    break;
                    
                case 'P':
                    // 渲染玩家
                    gameState.playerPosition = { x, y };
                    renderPlayer();
                    break;
                    
                case 'B':
                    // 渲染箱子
                    gameState.boxes.push({ x, y, isOnTarget: false });
                    renderBox({ x, y, isOnTarget: false });
                    break;
                    
                case 'T':
                    // 渲染目标位置
                    gameState.targets.push({ x, y });
                    renderTarget({ x, y });
                    break;
                    
                case 'X':
                    // 渲染在目标位置上的箱子
                    gameState.boxes.push({ x, y, isOnTarget: true });
                    gameState.targets.push({ x, y });
                    renderTarget({ x, y });
                    renderBox({ x, y, isOnTarget: true });
                    break;
            }
        }
    }
}

// 渲染玩家
function renderPlayer() {
    // 清除之前的玩家
    const oldPlayer = gameSvg.querySelector('.player');
    if (oldPlayer) {
        gameSvg.removeChild(oldPlayer);
    }
    
    // 创建新玩家
    const xPos = gameState.playerPosition.x * gameConfig.tileSize + gameConfig.tileSize / 2;
    const yPos = gameState.playerPosition.y * gameConfig.tileSize + gameConfig.tileSize / 2;
    const playerSize = gameConfig.tileSize * 0.6;
    
    const player = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    player.setAttribute('cx', xPos);
    player.setAttribute('cy', yPos);
    player.setAttribute('r', playerSize / 2);
    player.classList.add('player');
    gameSvg.appendChild(player);
}

// 渲染箱子
function renderBox(box) {
    const xPos = box.x * gameConfig.tileSize + gameConfig.tileSize / 4;
    const yPos = box.y * gameConfig.tileSize + gameConfig.tileSize / 4;
    const boxSize = gameConfig.tileSize * 0.5;
    
    const boxElement = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    boxElement.setAttribute('x', xPos);
    boxElement.setAttribute('y', yPos);
    boxElement.setAttribute('width', boxSize);
    boxElement.setAttribute('height', boxSize);
    boxElement.classList.add('box');
    if (box.isOnTarget) {
        boxElement.classList.add('target');
    }
    
    // 添加箱子唯一标识符
    boxElement.dataset.boxId = `${box.x}-${box.y}`;
    
    gameSvg.appendChild(boxElement);
}

// 渲染目标位置
function renderTarget(target) {
    const xPos = target.x * gameConfig.tileSize + gameConfig.tileSize / 4;
    const yPos = target.y * gameConfig.tileSize + gameConfig.tileSize / 4;
    const targetSize = gameConfig.tileSize * 0.5;
    
    const targetElement = document.createElementNS('http://www.w3.org/2000/svg', 'ellipse');
    targetElement.setAttribute('cx', xPos + targetSize / 2);
    targetElement.setAttribute('cy', yPos + targetSize / 2);
    targetElement.setAttribute('rx', targetSize / 2);
    targetElement.setAttribute('ry', targetSize / 4);
    targetElement.classList.add('target');
    
    gameSvg.appendChild(targetElement);
}

// 处理键盘输入
function handleKeyDown(event) {
    if (gameState.isLevelCompleted || gameState.isGameOver) {
        return;
    }
    
    let dx = 0;
    let dy = 0;
    
    switch (event.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
            dy = -1;
            break;
            
        case 'ArrowDown':
        case 's':
        case 'S':
            dy = 1;
            break;
            
        case 'ArrowLeft':
        case 'a':
        case 'A':
            dx = -1;
            break;
            
        case 'ArrowRight':
        case 'd':
        case 'D':
            dx = 1;
            break;
            
        default:
            return;
    }
    
    movePlayer(dx, dy);
}

// 移动玩家
function movePlayer(dx, dy) {
    const newX = gameState.playerPosition.x + dx;
    const newY = gameState.playerPosition.y + dy;
    
    // 检查是否可以移动到新位置
    if (isWallAt(newX, newY)) {
        return;
    }
    
    // 检查新位置是否有箱子
    const boxIndex = getBoxIndexAt(newX, newY);
    
    if (boxIndex !== -1) {
        // 有箱子，尝试推动箱子
        const box = gameState.boxes[boxIndex];
        const newBoxX = box.x + dx;
        const newBoxY = box.y + dy;
        
        // 检查箱子是否可以移动到新位置
        if (isWallAt(newBoxX, newBoxY) || getBoxIndexAt(newBoxX, newBoxY) !== -1) {
            return;
        }
        
        // 可以推动箱子，更新箱子位置
        box.x = newBoxX;
        box.y = newBoxY;
        box.isOnTarget = isTargetAt(newBoxX, newBoxY);
        
        // 更新箱子显示
        const boxElement = gameSvg.querySelector(`[data-box-id="${box.x - dx}-${box.y - dy}"]`);
        if (boxElement) {
            gameSvg.removeChild(boxElement);
        }
        renderBox(box);
        
        // 播放推动音效
        playSound('push');
    } else {
        // 没有箱子，直接移动玩家
        playSound('move');
    }
    
    // 更新玩家位置
    gameState.playerPosition.x = newX;
    gameState.playerPosition.y = newY;
    renderPlayer();
    
    // 更新移动次数
    gameState.moves++;
    moveCountElement.textContent = gameState.moves;
    
    // 检查关卡是否完成
    checkLevelCompletion();
    
    // 保存游戏进度
    saveGameProgress();
}

// 保存游戏进度
async function saveGameProgress() {
    try {
        const progress = {
            sessionId,
            currentLevel: gameState.currentLevel,
            playerPosition: gameState.playerPosition,
            boxes: gameState.boxes,
            moves: gameState.moves
        };
        
        const response = await fetch('/api/game-progress/save', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(progress)
        });
        
        if (!response.ok) {
            throw new Error('Failed to save game progress');
        }
        
        // 通知服务器游戏进度已更新
        socket.emit('game-progress-updated', progress);
        
        console.log('Game progress saved');
    } catch (error) {
        console.error('Error saving game progress:', error);
    }
}

// 检查位置是否有墙壁
function isWallAt(x, y) {
    return gameState.walls.some(wall => wall.x === x && wall.y === y);
}

// 检查位置是否有目标
function isTargetAt(x, y) {
    return gameState.targets.some(target => target.x === x && target.y === y);
}

// 获取位置上的箱子索引
function getBoxIndexAt(x, y) {
    return gameState.boxes.findIndex(box => box.x === x && box.y === y);
}

// 检查关卡是否完成
function checkLevelCompletion() {
    // 检查所有箱子是否都在目标位置上
    const allBoxesOnTarget = gameState.boxes.every(box => box.isOnTarget);
    
    if (allBoxesOnTarget && gameState.boxes.length > 0) {
        gameState.isLevelCompleted = true;
        nextLevelButton.disabled = false;
        
        // 播放关卡完成音效
        playSound('level-completed');
        
        // 显示成功消息
        showSuccessMessage();
        
        // 检查是否是最后一关
        if (gameState.currentLevel === gameConfig.levels.length - 1) {
            gameState.isGameOver = true;
            showGameOverMessage();
        }
    }
}

// 显示成功消息
function showSuccessMessage() {
    const message = document.createElement('div');
    message.classList.add('success-message');
    message.textContent = '关卡完成！';
    document.body.appendChild(message);
    
    // 3秒后移除消息
    setTimeout(() => {
        document.body.removeChild(message);
    }, 3000);
}

// 显示游戏结束消息
function showGameOverMessage() {
    const message = document.createElement('div');
    message.classList.add('success-message');
    message.textContent = '恭喜你完成了所有关卡！';
    document.body.appendChild(message);
    playSound('success');
}

// 重新开始当前关卡
function resetLevel() {
    loadLevel(gameState.currentLevel);
}

// 进入下一关
function nextLevel() {
    if (gameState.currentLevel < gameConfig.levels.length - 1) {
        gameState.currentLevel++;
        loadLevel(gameState.currentLevel);
        
        // 保存游戏进度
        saveGameProgress();
    }
}

// 播放音效
function playSound(soundId) {
  // 创建一个新的AudioContext实例
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  const audioContext = new AudioContext();

  // 创建声音的通用函数
  const createSound = (frequency, startTime, duration, volume = 0.1) => {
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.frequency.setValueAtTime(frequency, startTime);
    gainNode.gain.setValueAtTime(volume, startTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, startTime + duration);
    
    oscillator.start(startTime);
    oscillator.stop(startTime + duration);
  };

  // 根据不同的声音ID设置不同的频率和持续时间
  switch (soundId) {
    case 'move':
      // 移动音效：简单的高低音
      createSound(440, audioContext.currentTime, 0.2); // A4
      createSound(493.88, audioContext.currentTime + 0.1, 0.2); // B4
      break;
    case 'push':
      // 推动音效：较低的音调，稍长的持续时间
      createSound(220, audioContext.currentTime, 0.3, 0.2); // A3
      createSound(261.63, audioContext.currentTime + 0.1, 0.3, 0.2); // C4
      break;
    case 'success':
      // 成功音效：一连串上升的音调
      const frequencies = [392, 493.88, 523.25, 659.25]; // G4, B4, C5, E5
      const duration = 0.1;
      
      frequencies.forEach((frequency, i) => {
        createSound(frequency, audioContext.currentTime + i * duration, duration);
      });
      break;
    case 'level-completed':
      // 关卡完成音效：更复杂的和弦
      const chords = [
        [261.63, 329.63, 392], // C4, E4, G4 和弦
        [329.63, 392, 493.88], // E4, G4, B4 和弦
        [392, 493.88, 523.25], // G4, B4, C5 和弦
        [493.88, 523.25, 659.25] // B4, C5, E5 和弦
      ];
      const chordDuration = 0.2;
      
      chords.forEach((chord, i) => {
        const timeOffset = audioContext.currentTime + i * chordDuration;
        chord.forEach(frequency => {
          createSound(frequency, timeOffset, chordDuration, 0.08);
        });
      });
      break;
    default:
      // 默认音效
      createSound(440, audioContext.currentTime, 0.2); // A4
  }
}

// 启动游戏
initGame();
