const PLAYER_ATTACK_RANGE = 4; // 玩家攻击范围(格子单位)，比怪物0.8大很多
const PLAYER_ATTACK_COOLDOWN = 500; // 玩家攻击冷却时间(毫秒)

// 游戏状态
const gameState = {
    playerX: 0,
    playerY: 0,
    // isJumping 状态被保留，但其控制逻辑已改变
    isJumping: false,
    cameraX: 0,
    cameraY: 0,
    mapData: null,
    // keys 对象被 isMovingLeft/Right 标志替换
    tileSize: 40,
    viewportWidth: 1280,
    viewportHeight: 720,
    // --- 从 move.js 逻辑衍生的新运动属性 ---
    speed: 0.1, // 水平移动速度
    isMovingLeft: 0,
    isMovingRight: 0,
    LeftRightOperationCnt: 1,
    jumpInitialY: 0,
    jumpTimeCounter: 0,
    currentJumpSpeed: 0, // 用于区分普通跳跃和下落
    jumpInitialSpeed: -0.4, // 初始向上速度（负数代表向上）
    gravity: 0.01, // 重力加速度（正数代表向下）
    // --- 新增：贴图和朝向相关状态 ---
    towardLeftRight: 1, // 1 for right, -1 for left
    isAttacking: false,
    // --- --------------------------------- ---
    isTransitioning: false, // 【修改点 1】新增状态锁，防止重复触发传送
    cid: 101,           // 当前房间ID
    pid: 0,              // 上一个房间ID
    playerHealth: 100,
    playerMaxHealth: 100,
    canAttack: true,
    clearedRooms: {}, // 用于记录已肃清的房间ID, 例如 {101: true, 102: true}
    /* 这是合并过程的修改 */
    fakeWallPositions: new Set(), // 存储所有假墙的位置
    currentFakeWallBlock: new Set(), // 存储当前玩家所在的假墙连通块
    interactionButtons: [], // 存储所有交互按钮位置
    removableBlocks: new Map(), // 存储所有可移除方块状态 {x,y} => {isRemoving, progress}
    showingPrompt: false, // 是否显示交互提示
    activeButton: null, // 当前激活的按钮
    removingBlocks: [], // 正在移除的方块列表
    interactedButtons: new Set() // 记录已交互的按钮（跨地图持久化）
    /* 修改结束 */
};

/* 这是合并过程的修改: 从move.js移植的新函数 */
// 查找所有假墙位置
function findFakeWalls(mapData) {
    const fakeWalls = new Set();
    for (let y = 0; y < mapData.length; y++) {
        for (let x = 0; x < mapData[y].length; x++) {
            if (mapData[y][x] === 3) {
                fakeWalls.add(`${x},${y}`);
            }
        }
    }
    return fakeWalls;
}

// 查找所有交互按钮和可移除方块
function findInteractiveElements(mapData) {
    const buttons = [];
    const blocks = new Map();
    
    for (let y = 0; y < mapData.length; y++) {
        for (let x = 0; x < mapData[y].length; x++) {
            if (mapData[y][x] === 9011) {
                buttons.push({ x, y });
            } else if (mapData[y][x] === 11) {
                blocks.set(`${x},${y}`, { isRemoving: false, progress: 0 });
            }
        }
    }
    
    return { buttons, blocks };
}

// 获取指定位置的连通假墙块（BFS算法）
function getConnectedFakeWallBlock(startX, startY) {
    if (!gameState.fakeWallPositions.has(`${startX},${startY}`)) {
        return new Set(); // 起始位置不是假墙
    }
    
    const connectedBlock = new Set();
    const queue = [[startX, startY]];
    connectedBlock.add(`${startX},${startY}`);
    
    while (queue.length > 0) {
        const [x, y] = queue.shift();
        
        // 检查四个方向的相邻位置
        const neighbors = [
            [x - 1, y], // 左
            [x + 1, y], // 右
            [x, y - 1], // 上
            [x, y + 1]  // 下
        ];
        
        for (const [nx, ny] of neighbors) {
            const key = `${nx},${ny}`;
            if (gameState.fakeWallPositions.has(key) && !connectedBlock.has(key)) {
                connectedBlock.add(key);
                queue.push([nx, ny]);
            }
        }
    }
    
    return connectedBlock;
}

// 更新当前玩家所在的假墙连通块
function updateCurrentFakeWallBlock() {
    const playerTileX = Math.floor(gameState.playerX);
    const playerTileY = Math.floor(gameState.playerY);
    
    // 获取玩家所在的连通块
    const newBlock = getConnectedFakeWallBlock(playerTileX, playerTileY);
    
    // 检查是否需要更新显示（只有当连通块发生变化时才更新）
    if (newBlock.size !== gameState.currentFakeWallBlock.size || 
        ![...newBlock].every(pos => gameState.currentFakeWallBlock.has(pos))) {
        
        gameState.currentFakeWallBlock = newBlock;
        return true; // 需要更新显示
    }
    
    return false; // 不需要更新显示
}

// 更新假墙的显示状态
function updateFakeWallDisplay() {
    // 只有当玩家所在的连通块发生变化时才更新显示
    if (updateCurrentFakeWallBlock()) {
        const mapContainer = document.getElementById('map');
        const tiles = mapContainer.children;
        const mapWidth = gameState.mapData[0].length;
        
        // 重置所有假墙为不透明状态
        gameState.fakeWallPositions.forEach(posKey => {
            const [x, y] = posKey.split(',').map(Number);
            const index = y * mapWidth + x;
            if (index < tiles.length && tiles[index]) {
                const tile = tiles[index];
                tile.classList.remove('fake-wall-inside');
                tile.classList.add('fake-wall');
            }
        });
        
        // 将当前连通块设置为半透明
        gameState.currentFakeWallBlock.forEach(posKey => {
            const [x, y] = posKey.split(',').map(Number);
            const index = y * mapWidth + x;
            if (index < tiles.length && tiles[index]) {
                const tile = tiles[index];
                tile.classList.remove('fake-wall');
                tile.classList.add('fake-wall-inside');
            }
        });
    }
}

// 检查玩家是否靠近交互按钮
function checkNearInteractionButton() {
    const playerTileX = Math.floor(gameState.playerX);
    const playerTileY = Math.floor(gameState.playerY);
    
    for (const button of gameState.interactionButtons) {
        // 检查玩家是否在按钮周围1格范围内
        const distance = Math.abs(button.x - playerTileX) + Math.abs(button.y - playerTileY);
        if (distance <= 1) {
            return button;
        }
    }
    
    return null;
}

// 显示交互提示
function showInteractionPrompt(button) {
    if (gameState.showingPrompt) return;
    
    gameState.showingPrompt = true;
    gameState.activeButton = button;
    
    const prompt = document.createElement('div');
    prompt.className = 'interaction-prompt';
    prompt.id = 'interactionPrompt';
    prompt.textContent = '按 E 交互';
    
    // 计算提示位置（按钮上方）
    const promptX = (button.x * gameState.tileSize) - gameState.cameraX + (gameState.tileSize / 2);
    const promptY = (button.y * gameState.tileSize) - gameState.cameraY - 10;
    
    prompt.style.left = promptX + 'px';
    prompt.style.top = promptY + 'px';
    
    document.getElementById('gameContainer').appendChild(prompt);
}

// 隐藏交互提示
function hideInteractionPrompt() {
    if (!gameState.showingPrompt) return;
    
    gameState.showingPrompt = false;
    gameState.activeButton = null;
    
    const prompt = document.getElementById('interactionPrompt');
    if (prompt) {
        prompt.remove();
    }
}

// 更新交互按钮的显示状态
function updateInteractionButtonDisplay() {
    const mapContainer = document.getElementById('map');
    const mapWidth = gameState.mapData[0].length;
    
    gameState.interactionButtons.forEach(button => {
        const index = button.y * mapWidth + button.x;
        if (index < mapContainer.children.length && mapContainer.children[index]) {
            const tile = mapContainer.children[index];
            
            // 移除旧的类
            tile.classList.remove('interaction-button', 'interaction-button-interacted');
            
            // 检查按钮是否已被交互
            const buttonKey = `${gameState.cid}-${button.x}-${button.y}`;
            if (gameState.interactedButtons.has(buttonKey)) {
                tile.classList.add('interaction-button-interacted');
            } else {
                tile.classList.add('interaction-button');
            }
        }
    });
}

// 开始移除方块
function startRemovingBlocks(button) {
    // 记录这个按钮已被交互
    const buttonKey = `${gameState.cid}-${button.x}-${button.y}`;
    gameState.interactedButtons.add(buttonKey);
    
    // 更新按钮显示状态
    updateInteractionButtonDisplay();
    
    // 查找与当前按钮关联的可移除方块（这里简化为所有11方块）
    gameState.removableBlocks.forEach((blockState, posKey) => {
        if (!blockState.isRemoving) {
            const [x, y] = posKey.split(',').map(Number);
            gameState.removingBlocks.push({ x, y, progress: 0 });
        }
    });
    
    // 隐藏提示
    hideInteractionPrompt();
}

// 更新移除进度
function updateRemovingBlocks() {
    if (gameState.removingBlocks.length === 0) return;
    
    const mapContainer = document.getElementById('map');
    const mapWidth = gameState.mapData[0].length;
    
    for (let i = gameState.removingBlocks.length - 1; i >= 0; i--) {
        const block = gameState.removingBlocks[i];
        block.progress += 0.5; // 移除速度
        
        // 更新进度条显示
        let progressBar = document.getElementById(`progress-${block.x}-${block.y}`);
        if (!progressBar) {
            progressBar = document.createElement('div');
            progressBar.className = 'removing-progress';
            progressBar.id = `progress-${block.x}-${block.y}`;
            progressBar.innerHTML = '<div class="removing-progress-bar"></div>';
            
            const barX = (block.x * gameState.tileSize) - gameState.cameraX + 5;
            const barY = (block.y * gameState.tileSize) - gameState.cameraY - 10;
            
            progressBar.style.left = barX + 'px';
            progressBar.style.top = barY + 'px';
            
            document.getElementById('gameContainer').appendChild(progressBar);
        }
        
        const barFill = progressBar.querySelector('.removing-progress-bar');
        barFill.style.width = block.progress + '%';
        
        // 更新方块透明度
        const index = block.y * mapWidth + block.x;
        if (index < mapContainer.children.length && mapContainer.children[index]) {
            const tile = mapContainer.children[index];
            tile.style.opacity = (100 - block.progress) / 100;
        }
        
        // 如果移除完成
        if (block.progress >= 100) {
            // 更新游戏状态
            gameState.removableBlocks.set(`${block.x},${block.y}`, { isRemoving: true, progress: 100 });
            
            // 移除进度条
            if (progressBar) {
                progressBar.remove();
            }
            
            // 从正在移除列表中移除
            gameState.removingBlocks.splice(i, 1);
            
            // 更新地图数据，使方块可通行
            gameState.mapData[block.y][block.x] = 0;
        }
    }
}

// 交互功能
function interact() {
    if (gameState.showingPrompt && gameState.activeButton) {
        startRemovingBlocks(gameState.activeButton);
    }
}
/* --- 新函数移植结束 --- */

// 查找玩家初始位置
function findPlayerStartPosition(mapData, pid) {
    // 如果pid为0，查找默认出生点2
    if (pid === 0) {
        for (let y = 0; y < mapData.length; y++) {
            for (let x = 0; x < mapData[y].length; x++) {
                if (mapData[y][x] === 2) {
                    return { x: x + 0.5, y: y + 0.5 }; // 在格子中心
                }
            }
        }
    } else {
        // 否则查找pid*10的位置
        const targetValue = pid * 10;
        for (let y = 0; y < mapData.length; y++) {
            for (let x = 0; x < mapData[y].length; x++) {
                if (mapData[y][x] === targetValue) {
                    return { x: x + 0.5, y: y + 0.5 }; // 在格子中心
                }
            }
        }
    }
    
    // 如果没找到对应的出生点，使用默认位置
    return { x: 5, y: 5 };
}

// 检查位置是否可以通行（不是固体方块）
function isWalkable(x, y) {
    // 检查边界
    if (x < 0 || x >= gameState.mapData[0].length || y < 0 || y >= gameState.mapData.length) {
        return false;
    }
    
    const tileX = Math.floor(x);
    const tileY = Math.floor(y);
    const tileType = gameState.mapData[tileY][tileX];

    // 这是合并过程的修改
    // 检查是否为正在移除的方块，如果是，则可以通行
    const posKey = `${tileX},${tileY}`;
    const blockState = gameState.removableBlocks.get(posKey);
    if (blockState && blockState.isRemoving) {
        return true;
    }
    
    // 固体方块（1）和可移除方块（11）不可通行，假墙（3）可以通行
    return tileType !== 1 && tileType !== 11;
    // 修改结束
}

// 检查是否站在固体方块上
function isOnGround() {
    const footY = gameState.playerY + 0.4; // 玩家脚部位置
    // 这是合并过程的修改
    const tileY = Math.floor(footY);
    const tileX = Math.floor(gameState.playerX);

    if (tileX >= 0 && tileX < gameState.mapData[0].length && 
        tileY >= 0 && tileY < gameState.mapData.length) {
        const tileType = gameState.mapData[tileY][tileX];
        // 假墙(3)和可移除方块(11)不能作为立足点
        if (tileType === 3 || tileType === 11) return false; 
    }
    // 修改结束
    return !isWalkable(gameState.playerX, footY);
}

// 检查是否踩在传送门上
function checkPortal() {
    const tileX = Math.floor(gameState.playerX);
    const tileY = Math.floor(gameState.playerY);
    
    if (tileX >= 0 && tileX < gameState.mapData[0].length && 
        tileY >= 0 && tileY < gameState.mapData.length) {
        
        const tileType = gameState.mapData[tileY][tileX];
        // 传送门为大于 100 但小于 1000 的元素块
        if (tileType > 100 && tileType < 1000 && tileType !== 2) {
            return tileType;
        }
    }
    return null;
}

// 加载新地图
async function loadNewMap(portalType) {
    // 计算地图文件名
    const hundreds = Math.floor(portalType / 100);
    const remainder = portalType % 100;
    const mapFileName = `../map/map${hundreds}-${remainder}.csv`;
    
    // 更新房间ID：pid = cid，cid = 新房间ID
    gameState.pid = gameState.cid;
    gameState.cid = portalType;
    
    try {
        const response = await fetch(mapFileName);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const csvData = await response.text();
        const newMapData = parseMap(csvData);
        
        // 更新地图数据
        gameState.mapData = newMapData;
        
        /* 这是合并过程的修改 */
        // 查找所有假墙位置
        gameState.fakeWallPositions = findFakeWalls(newMapData);
        gameState.currentFakeWallBlock = new Set(); // 重置当前连通块

        // 查找交互元素
        const { buttons, blocks } = findInteractiveElements(newMapData);
        gameState.interactionButtons = buttons;
        gameState.removableBlocks = blocks;
        gameState.removingBlocks = [];

        // 恢复已交互按钮的状态
        for (const button of buttons) {
            const buttonKey = `${gameState.cid}-${button.x}-${button.y}`;
            if (gameState.interactedButtons.has(buttonKey)) {
                // 如果这个按钮已经被交互过，立即将相关方块标记为已移除
                gameState.removableBlocks.forEach((blockState, posKey) => {
                    if (!blockState.isRemoving) {
                        const [x, y] = posKey.split(',').map(Number);
                        // 直接标记为已移除
                        gameState.removableBlocks.set(posKey, { isRemoving: true, progress: 100 });
                        // 更新地图数据，使方块可通行
                        gameState.mapData[y][x] = 0;
                    }
                });
            }
        }
        /* 修改结束 */
        
        // 重新渲染地图
        renderMap(newMapData);

        /* 这是合并过程的修改 */
        // 更新按钮显示状态
        updateInteractionButtonDisplay();
        /* 修改结束 */

        // 检查这个即将进入的房间是否已经被记录为“已肃清”
        if (!gameState.clearedRooms[gameState.cid]) {
            // 如果没有被记录，则正常生成怪物
            spawnMonsters(newMapData);
        } else {
            // 如果已经被记录，则清空怪物数组，确保没有怪物
            console.log(`房间 ${gameState.cid} 已肃清，不再生成怪物。`);
            monsters.length = 0; 
        }
        
        // 设置玩家到新地图的出生点
        const startPos = findPlayerStartPosition(newMapData, gameState.pid);
        gameState.playerX = startPos.x;
        gameState.playerY = startPos.y;
        gameState.isJumping = false; // 重置跳跃状态
        
        // 更新显示
        updateCamera();
        
        /* 这是合并过程的修改 */
        updateFakeWallDisplay();
        // 隐藏任何可能存在的提示
        hideInteractionPrompt();
        /* 修改结束 */
        
        console.log(`成功加载地图: ${mapFileName}`);
    } catch (error) {
        console.error(`加载地图 ${mapFileName} 失败:`, error);
    } finally {
        // 【修改点 3】无论成功或失败，都在最后释放状态锁，允许下一次传送
        gameState.isTransitioning = false;
    }
}

// 更新玩家位置
function updatePlayerPosition() {
    const player = document.getElementById('player');
    // 计算玩家在视口中的相对位置
    const relativeX = (gameState.playerX * gameState.tileSize) - gameState.cameraX;
    const relativeY = (gameState.playerY * gameState.tileSize) - gameState.cameraY;
    
    player.style.left = (relativeX - 60) + 'px'; // 减去半径使中心对齐
    player.style.top = (relativeY - 60) + 'px';
}

// 更新摄像机位置（带边界限制）
function updateCamera() {
    // 计算目标摄像机位置（玩家居中）
    const targetCameraX = (gameState.playerX * gameState.tileSize) - (gameState.viewportWidth / 2);
    const targetCameraY = (gameState.playerY * gameState.tileSize) - (gameState.viewportHeight / 2);
    
    // 计算地图边界
    const mapWidth = gameState.mapData[0].length * gameState.tileSize;
    const mapHeight = gameState.mapData.length * gameState.tileSize;
    
    // 应用边界限制
    gameState.cameraX = Math.max(0, Math.min(targetCameraX, mapWidth - gameState.viewportWidth));
    gameState.cameraY = Math.max(0, Math.min(targetCameraY, mapHeight - gameState.viewportHeight));
    
    // 应用摄像机变换到地图
    const mapContainer = document.getElementById('map');
    mapContainer.style.transform = `translate(${-gameState.cameraX}px, ${-gameState.cameraY}px)`;
    
    // 更新玩家显示位置
    updatePlayerPosition();

    /* 这是合并过程的修改 */
    // 更新交互提示位置
    if (gameState.showingPrompt && gameState.activeButton) {
        const prompt = document.getElementById('interactionPrompt');
        if (prompt) {
            const promptX = (gameState.activeButton.x * gameState.tileSize) - gameState.cameraX + (gameState.tileSize / 2);
            const promptY = (gameState.activeButton.y * gameState.tileSize) - gameState.cameraY - 10;
            prompt.style.left = promptX + 'px';
            prompt.style.top = promptY + 'px';
        }
    }

    // 更新移除进度条位置
    gameState.removingBlocks.forEach(block => {
        const progressBar = document.getElementById(`progress-${block.x}-${block.y}`);
        if (progressBar) {
            const barX = (block.x * gameState.tileSize) - gameState.cameraX + 5;
            const barY = (block.y * gameState.tileSize) - gameState.cameraY - 10;
            progressBar.style.left = barX + 'px';
            progressBar.style.top = barY + 'px';
        }
    });
    /* 修改结束 */
}

// ==================================================================
// 以下是根据 move.js 逻辑修改的运动函数
// ==================================================================

// 移动玩家（水平移动），替换原 movePlayer 函数
function moveCharacter() {
    if (gameState.isMovingLeft > gameState.isMovingRight) {
        const newX = gameState.playerX - gameState.speed;
        if (isWalkable(newX, gameState.playerY)) {
            gameState.playerX = newX;
            fall(); // 移动后检查是否从平台掉落
        }
    }

    if (gameState.isMovingRight > gameState.isMovingLeft) {
        const newX = gameState.playerX + gameState.speed;
        if (isWalkable(newX, gameState.playerY)) {
            gameState.playerX = newX;
            fall(); // 移动后检查是否从平台掉落
        }
    }
}

// 更新玩家物理（重力、跳跃等），替换原 updatePlayerPhysics 函数
function updatePlayerJumpAndFall() {
    // 检查玩家是否在没有移动的情况下从边缘掉落
    if (!gameState.isJumping) {
        fall();
    }
    
    // 如果不在跳跃/下落状态，则无需进行物理计算
    if (!gameState.isJumping) {
        // 即使不跳跃，也要检查传送门
        const portalType = checkPortal();
        if (portalType && !gameState.isTransitioning && getMonsters().length === 0) {
            gameState.isTransitioning = true;
            loadNewMap(portalType);
            return;
        }
        updateCamera(); // 即使不移动，也要确保相机位置正确
        return;
    }

    const t = gameState.jumpTimeCounter;
    const y0 = gameState.jumpInitialY;
    const v0 = gameState.currentJumpSpeed; // 向上为负, 下落为0
    const g = gameState.gravity;           // 向下为正

    // 物理公式 (Y轴向下为正): y = y0 + v0*t + 0.5*g*t^2
    const displacement = (v0 * t) + (0.5 * g * t * t);
    const newY = y0 + displacement;

    // 通过当前速度判断是向上还是向下运动
    const verticalVelocity = v0 + g * t;

    if (verticalVelocity >= 0) { // 向下运动
        const footY = newY + 0.4; // 玩家脚部位置
        if (!isWalkable(gameState.playerX, footY)) {
            // 降落在地面上
            gameState.playerY = Math.floor(footY) - 0.4;
            gameState.isJumping = false;
            gameState.jumpTimeCounter = 0;
        } else {
            // 继续下落
            gameState.playerY = newY;
            gameState.jumpTimeCounter++;
        }
    } else { // 向上运动
        const headY = newY - 0.4; // 玩家头部位置
        if (!isWalkable(gameState.playerX, headY)) {
            // 撞到天花板
            gameState.playerY = Math.floor(headY) + 1 + 0.4;
            // 立即开始下落
            gameState.jumpInitialY = gameState.playerY;
            gameState.jumpTimeCounter = 0;
            gameState.currentJumpSpeed = 0;
        } else {
            // 继续上升
            gameState.playerY = newY;
            gameState.jumpTimeCounter++;
        }
    }
    
    // 检查传送门
    const portalType = checkPortal();
    // 【修改点 2】只有在不在传送过程中时，才触发新的传送
    if (portalType && !gameState.isTransitioning && getMonsters().length === 0) {
        gameState.isTransitioning = true; // 设置状态锁
        loadNewMap(portalType);
        return; // 如果传送了，就不再继续更新
    }
    
    updateCamera();
}

// 跳跃功能，替换原 jump 函数
function jump() {
    if (!gameState.isJumping && isOnGround()) {
        gameState.isJumping = true;
        gameState.jumpTimeCounter = 0;
        gameState.jumpInitialY = gameState.playerY;
        gameState.currentJumpSpeed = gameState.jumpInitialSpeed; // 设置为初始跳跃速度
    }
}

// 从平台掉落的函数
function fall() {
    if (gameState.isJumping || isOnGround()) {
        return;
    }
    gameState.isJumping = true;
    gameState.jumpTimeCounter = 0;
    gameState.jumpInitialY = gameState.playerY;
    gameState.currentJumpSpeed = 0; // 下落是初始速度为0的特殊跳跃
}

// ==================================================================
// --- 新增：从 move.js 移植的贴图和攻击逻辑 ---
// ==================================================================

// 攻击功能
// player_move.js

// ▼▼▼ 用下面的新函数，完整替换掉你原来的 attack 函数 ▼▼▼
function attack() {
    // 检查冷却和是否已在攻击动画中
    if (!gameState.canAttack || gameState.isAttacking) {
        return;
    }

    // 1. 开始攻击动画和冷却
    gameState.isAttacking = true;
    gameState.canAttack = false;

    setTimeout(() => {
        gameState.isAttacking = false;
    }, 300); // 攻击动画持续0.3秒 (可以根据你的gif调整)

    setTimeout(() => {
        gameState.canAttack = true;
    }, PLAYER_ATTACK_COOLDOWN);

    // 2. 查找并攻击范围内的怪物
    const allMonsters = getMonsters(); // 从 monster1.js 获取怪物列表

    for (const monster of allMonsters) {
        const dx = monster.x - gameState.playerX;
        const dy = monster.y - gameState.playerY;
        const distance = Math.sqrt(dx * dx + dy * dy);

        // 检查距离是否在攻击范围内
        if (distance <= PLAYER_ATTACK_RANGE) {
            // 检查玩家是否面朝怪物
            // gameState.towardLeftRight: 1是右, -1是左
            // dx > 0 意味着怪物在玩家右边
            const isFacingMonster = 
                (gameState.towardLeftRight === 1 && dx > 0) || 
                (gameState.towardLeftRight === -1 && dx < 0);
            
            // 增加一个垂直方向的容错，确保不会攻击到头顶或脚下太远的怪物
            const isVerticallyAligned = Math.abs(dy) < 1.5; // 垂直距离小于1.5个格子

            if (isFacingMonster && isVerticallyAligned) {
                console.log('攻击命中!');
                // 找到目标，造成1点伤害
                damageMonster(monster, 1); 
                
                // 每次攻击只命中一个目标，找到后就停止查找
                break; 
            }
        }
    }
}
// ▲▲▲ 替换结束 ▲▲▲


// 根据游戏状态更新玩家贴图
function updatePlayerTexture() {
    const player = document.getElementById('player');
    if (!player) return;

    // 攻击状态优先
    if (gameState.isAttacking) {
        if (gameState.towardLeftRight === -1) {
            player.style.backgroundImage = 'url("../image/movement/attack_left.gif")';
        } else {
            player.style.backgroundImage = 'url("../image/movement/attack_right.gif")';
        }
        return; // 攻击时直接返回，不处理其他状态
    }

    // 移动状态
    if (gameState.isMovingLeft > gameState.isMovingRight) {
        player.style.backgroundImage = 'url("../image/movement/run_left.gif")';
    } else if (gameState.isMovingRight > gameState.isMovingLeft) {
        player.style.backgroundImage = 'url("../image/movement/run_right.gif")';
    } else {
        // 静止状态
        if (gameState.towardLeftRight === -1) {
            player.style.backgroundImage = 'url("../image/movement/stand_left.gif")';
        } else {
            player.style.backgroundImage = 'url("../image/movement/stand_right.gif")';
        }
    }
}

// ==================================================================
// --- 新增：血量相关功能 ---
// ==================================================================

// 更新血量条的函数
function updateHealthBar() {
    const healthBar = document.getElementById('health-bar-current');
    const healthText = document.getElementById('health-text');

    if (healthBar && healthText) {
        // 确保血量不低于0
        const currentHealth = Math.max(0, gameState.playerHealth);
        
        // 计算血量百分比
        const healthPercentage = (currentHealth / gameState.playerMaxHealth) * 100;
        
        // 更新血量条的宽度
        healthBar.style.width = healthPercentage + '%';
        
        // 更新显示的文字
        healthText.textContent = `${Math.round(currentHealth)} / ${gameState.playerMaxHealth}`;
    }
}


/**
 * 新增：根据怪物是否存在，更新传送门的视觉状态
 */
function updatePortalStatus() {
    const doors = document.querySelectorAll('.door');
    if (getMonsters().length > 0) {
        // 如果还有怪物，给所有门添加 'locked' 样式
        doors.forEach(door => door.classList.add('locked'));
    } else {
        // 如果没有怪物，移除所有门的 'locked' 样式
        doors.forEach(door => door.classList.remove('locked'));
    }
}


// ==================================================================

// 游戏循环，替换原 gameLoop 函数
function gameLoop() {
    // 水平移动逻辑
    moveCharacter();
    
    // 垂直移动和物理逻辑
    updatePlayerJumpAndFall();

    updateMonsters();

    
    // 新增：更新玩家贴图
    updatePlayerTexture();


    updateHealthBar();

    updatePortalStatus(); // 更新传送门的视觉状态

    /* 这是合并过程的修改 */
    updateFakeWallDisplay(); // 更新假墙显示

    // 检查是否靠近交互按钮
    const nearButton = checkNearInteractionButton();
    if (nearButton) {
        // 检查这个按钮是否已经被交互过
        const buttonKey = `${gameState.cid}-${nearButton.x}-${nearButton.y}`;
        if (!gameState.interactedButtons.has(buttonKey)) {
            showInteractionPrompt(nearButton);
        }
    } else {
        hideInteractionPrompt();
    }

    // 更新方块移除进度
    updateRemovingBlocks();
    /* 修改结束 */

    renderMonsters();
    
    requestAnimationFrame(gameLoop);
}

// 绑定事件，替换原 bindEvents 函数
function bindEvents() {
    document.addEventListener('keydown', (e) => {
        // 攻击时不允许移动或跳跃
        if (gameState.isAttacking) {
            e.preventDefault();
            return;
        }

        if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') {
            if (gameState.isMovingLeft === 0) {
                gameState.isMovingLeft = gameState.LeftRightOperationCnt;
                gameState.LeftRightOperationCnt++;
            }
            gameState.towardLeftRight = -1; // 移动时更新朝向
        } else if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') {
            if (gameState.isMovingRight === 0) {
                gameState.isMovingRight = gameState.LeftRightOperationCnt;
                gameState.LeftRightOperationCnt++;
            }
            gameState.towardLeftRight = 1; // 移动时更新朝向
        } else if (e.key === 'k' || e.key === 'K') {
            jump();
        } else if (e.key === 'j' || e.key === 'J') { // 新增：攻击键
            attack();
        } else if (e.key === 'e' || e.key === 'E') { // 这是合并过程的修改
            interact();
        } else if (e.key === 'h' || e.key === 'H') { // 新增：测试扣血键
            // 每次按下H键，扣10点血
            if (gameState.playerHealth > 0) {
                gameState.playerHealth -= 10;
            }
        }
        e.preventDefault();
    });
    
    document.addEventListener('keyup', (e) => {
        if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') {
            gameState.isMovingLeft = 0;
            // 如果已经没有左右移动，则将最后朝向确定为左
            if (gameState.isMovingRight === 0) {
                gameState.towardLeftRight = -1;
            }
        } else if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') {
            gameState.isMovingRight = 0;
            // 如果已经没有左右移动，则将最后朝向确定为右
            if (gameState.isMovingLeft === 0) {
                gameState.towardLeftRight = 1;
            }
        }
    });
}

// ==================================================================
// 以下为未修改的原始函数
// ==================================================================

// 初始化游戏
function initGame(mapData) {
    gameState.mapData = mapData;
    
    /* 这是合并过程的修改 */
    // 查找所有假墙位置
    gameState.fakeWallPositions = findFakeWalls(mapData);
    gameState.currentFakeWallBlock = new Set(); // 初始化当前连通块

    // 查找交互元素
    const { buttons, blocks } = findInteractiveElements(mapData);
    gameState.interactionButtons = buttons;
    gameState.removableBlocks = blocks;

    // 恢复已交互按钮的状态 (虽然在初始地图上可能没用，但保持逻辑一致性)
    for (const button of buttons) {
        const buttonKey = `${gameState.cid}-${button.x}-${button.y}`;
        if (gameState.interactedButtons.has(buttonKey)) {
            gameState.removableBlocks.forEach((blockState, posKey) => {
                if (!blockState.isRemoving) {
                    const [x, y] = posKey.split(',').map(Number);
                    gameState.removableBlocks.set(posKey, { isRemoving: true, progress: 100 });
                    gameState.mapData[y][x] = 0;
                }
            });
        }
    }
    /* 修改结束 */

    spawnMonsters(mapData);

    // 设置玩家初始位置
    const startPos = findPlayerStartPosition(mapData, gameState.pid);
    gameState.playerX = startPos.x;
    gameState.playerY = startPos.y;
    
    // 初始化显示
    updateCamera();
    
    /* 这是合并过程的修改 */
    updateFakeWallDisplay();
    updateInteractionButtonDisplay(); // 更新按钮显示
    /* 修改结束 */
    
    // 绑定事件并开始游戏循环
    bindEvents();
    gameLoop();
}

// 解析地图数据的函数（需要在move.js中也定义）
function parseMap(csv) {
    const lines = csv.trim().split('\n');
    const map = lines.map(line => line.split(',').map(item => item === '' ? 0 : Number(item)));
    return map;
}

// 渲染地图的函数（需要在move.js中也定义）
function renderMap(mapData) {
    const mapContainer = document.getElementById('map');
    
    // 设置网格列数
    mapContainer.className = 'map-container';
    mapContainer.style.gridTemplateColumns = `repeat(${mapData[0].length}, 40px)`;
    
    // 清空容器
    mapContainer.innerHTML = '';
    
    // 渲染地图
    mapData.forEach(row => {
        row.forEach(tileType => {
            // 这是合并过程的修改：移除旧的逻辑，替换为新的
            if (tileType < 0) {
                const tile = document.createElement('div');
                tile.className = 'tile empty'; // 创建一个空的占位符即可
                mapContainer.appendChild(tile);
                return; // 直接进入下一次循环
            }
            
            const tile = document.createElement('div');
            tile.className = 'tile';
            
            // 根据类型设置样式
            if (tileType === 1) {
                tile.classList.add('ground');
            } else if (tileType === 3) {
                tile.classList.add('fake-wall');
            } else if (tileType === 11) {
                tile.classList.add('removable-block');
            } else if (tileType === 9011) {
                tile.classList.add('interaction-button');
            } else if (tileType > 100 && tileType < 1000) {
                tile.classList.add('door');
            } else {
                tile.classList.add('empty');
            }
            
            mapContainer.appendChild(tile);
        });
    });
}
