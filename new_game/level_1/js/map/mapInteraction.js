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
                buttons.push({ x: x, y: y });
            } else if (mapData[y][x] === 11) {
                blocks.set(`${x},${y}`, { isRemoving: false, progress: 0 });
            }
        }
    }
    
    return { buttons: buttons, blocks: blocks };
}

// 获取指定位置的连通假墙块（BFS算法）
function getConnectedFakeWallBlock(startX, startY) {
    if (!gameState.fakeWallPositions.has(`${startX},${startY}`)) {
        return new Set();
    }
    
    const connectedBlock = new Set();
    const queue = [[startX, startY]];
    connectedBlock.add(`${startX},${startY}`);
    
    while (queue.length > 0) {
        const [x, y] = queue.shift();
        
        const neighbors = [
            [x - 1, y],
            [x + 1, y],
            [x, y - 1],
            [x, y + 1]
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
    
    const newBlock = getConnectedFakeWallBlock(playerTileX, playerTileY);
    
    if (newBlock.size !== gameState.currentFakeWallBlock.size || 
        ![...newBlock].every(pos => gameState.currentFakeWallBlock.has(pos))) {
        
        gameState.currentFakeWallBlock = newBlock;
        return true;
    }
    
    return false;
}

// 更新假墙的显示状态
function updateFakeWallDisplay() {
    if (updateCurrentFakeWallBlock()) {
        const mapContainer = document.getElementById('map');
        const tiles = mapContainer.children;
        const mapWidth = gameState.mapData[0].length;
        
        gameState.fakeWallPositions.forEach(posKey => {
            const [x, y] = posKey.split(',').map(Number);
            const index = y * mapWidth + x;
            if (index < tiles.length && tiles[index]) {
                const tile = tiles[index];
                tile.classList.remove('fake-wall-inside');
                tile.classList.add('fake-wall');
            }
        });
        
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

// 检查玩家是否靠近交互按钮、国王信息块或技能块
function checkNearInteractionButton() {
    const playerTileX = Math.floor(gameState.playerX);
    const playerTileY = Math.floor(gameState.playerY);
    
    // 检查标准交互按钮
    for (const button of gameState.interactionButtons) {
        const distance = Math.abs(button.x - playerTileX) + Math.abs(button.y - playerTileY);
        if (distance <= 1) {
            return { type: 'button', data: button };
        }
    }
    
    // 检查国王信息块和技能块
    if (playerTileX >= 0 && playerTileX < gameState.mapData[0].length && 
        playerTileY >= 0 && playerTileY < gameState.mapData.length) {
        const tileType = gameState.mapData[playerTileY][playerTileX];
        if (tileType === 20) {
            return { type: 'kingInfo', data: { x: playerTileX, y: playerTileY } };
        }
        if (tileType === 21) {
            // 检查是否已被交互
            const skillBlockKey = `${gameState.cid}-${playerTileX}-${playerTileY}`;
            if (!gameState.interactedSkillBlocks.has(skillBlockKey)) {
                return { type: 'skillBlock', data: { x: playerTileX, y: playerTileY } };
            }
        }
        
        // 也检查周围的格子
        const neighbors = [
            [playerTileX - 1, playerTileY],
            [playerTileX + 1, playerTileY],
            [playerTileX, playerTileY - 1],
            [playerTileX, playerTileY + 1]
        ];
        
        for (const [nx, ny] of neighbors) {
            if (nx >= 0 && nx < gameState.mapData[0].length && 
                ny >= 0 && ny < gameState.mapData.length) {
                const neighborTileType = gameState.mapData[ny][nx];
                if (neighborTileType === 20) {
                    return { type: 'kingInfo', data: { x: nx, y: ny } };
                }
                if (neighborTileType === 21) {
                    // 检查是否已被交互
                    const skillBlockKey = `${gameState.cid}-${nx}-${ny}`;
                    if (!gameState.interactedSkillBlocks.has(skillBlockKey)) {
                        return { type: 'skillBlock', data: { x: nx, y: ny } };
                    }
                }
            }
        }
    }
    
    return null;
}

// 显示交互提示
function showInteractionPrompt(interactionData) {
    if (gameState.showingPrompt) return;
    
    gameState.showingPrompt = true;
    gameState.activeButton = interactionData;
    
    const prompt = document.createElement('div');
    prompt.className = 'interaction-prompt';
    prompt.id = 'interactionPrompt';
    
    if (interactionData.type === 'kingInfo') {
        prompt.textContent = '按 E 查看信息';
    } else if (interactionData.type === 'skillBlock') {
        prompt.textContent = '按 E 交互';
    } else {
        prompt.textContent = '按 E 交互';
    }
    
    let promptX, promptY;
    promptX = (interactionData.data.x * gameState.tileSize) - gameState.cameraX + (gameState.tileSize / 2);
    promptY = (interactionData.data.y * gameState.tileSize) - gameState.cameraY - 10;
    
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
    
    // 同时隐藏国王信息对话框
    hideKingInfoDialog();
    // 同时隐藏技能信息对话框
    hideSkillInfoDialog();
}

// 更新交互按钮的显示状态
function updateInteractionButtonDisplay() {
    const mapContainer = document.getElementById('map');
    const mapWidth = gameState.mapData[0].length;
    
    gameState.interactionButtons.forEach(button => {
        const index = button.y * mapWidth + button.x;
        if (index < mapContainer.children.length && mapContainer.children[index]) {
            const tile = mapContainer.children[index];
            
            tile.classList.remove('interaction-button', 'interaction-button-interacted');
            
            const buttonKey = `${gameState.cid}-${button.x}-${button.y}`;
            if (gameState.interactedButtons.has(buttonKey)) {
                tile.classList.add('interaction-button-interacted');
            } else {
                tile.classList.add('interaction-button');
            }
        }
    });
    
    // 更新技能块的显示状态
    for (let y = 0; y < gameState.mapData.length; y++) {
        for (let x = 0; x < gameState.mapData[y].length; x++) {
            if (gameState.mapData[y][x] === 21) {
                const index = y * mapWidth + x;
                if (index < mapContainer.children.length && mapContainer.children[index]) {
                    const tile = mapContainer.children[index];
                    const skillBlockKey = `${gameState.cid}-${x}-${y}`;
                    if (gameState.interactedSkillBlocks.has(skillBlockKey)) {
                        tile.className = 'tile empty';
                    } else {
                        tile.className = 'tile skill-unlock-block';
                    }
                }
            }
        }
    }
}

// 开始移除方块
function startRemovingBlocks(button) {
    const buttonKey = `${gameState.cid}-${button.x}-${button.y}`;
    gameState.interactedButtons.add(buttonKey);
    
    updateInteractionButtonDisplay();
    
    gameState.removableBlocks.forEach((blockState, posKey) => {
        if (!blockState.isRemoving) {
            const [x, y] = posKey.split(',').map(Number);
            gameState.removingBlocks.push({ x: x, y: y, progress: 0 });
        }
    });
    
    hideInteractionPrompt();
}

// 更新移除进度
function updateRemovingBlocks() {
    if (gameState.removingBlocks.length === 0) return;
    
    const mapContainer = document.getElementById('map');
    const mapWidth = gameState.mapData[0].length;
    
    for (let i = gameState.removingBlocks.length - 1; i >= 0; i--) {
        const block = gameState.removingBlocks[i];
        block.progress += 0.5;
        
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
        
        const index = block.y * mapWidth + block.x;
        if (index < mapContainer.children.length && mapContainer.children[index]) {
            const tile = mapContainer.children[index];
            tile.style.opacity = (100 - block.progress) / 100;
        }
        
        if (block.progress >= 100) {
            gameState.removableBlocks.set(`${block.x},${block.y}`, { isRemoving: true, progress: 100 });
            
            if (progressBar) {
                progressBar.remove();
            }
            
            gameState.removingBlocks.splice(i, 1);
            gameState.mapData[block.y][block.x] = 0;
        }
    }
}

// 显示国王信息对话框
function showKingInfoDialog() {
    // 如果对话框已经存在，先移除
    hideKingInfoDialog();
    
    const dialog = document.createElement('div');
    dialog.className = 'king-info-dialog';
    dialog.id = 'kingInfoDialog';
    
    dialog.innerHTML = `
        <div class="king-info-dialog-content">
            王子被关在了城堡的第 3 层
        </div>
        <div class="king-info-dialog-close">
            点击外部关闭
        </div>
    `;
    
    // 添加点击外部关闭的功能
    dialog.addEventListener('click', (e) => {
        e.stopPropagation();
    });
    
    // 点击对话框外部关闭
    const gameContainer = document.getElementById('gameContainer');
    const closeHandler = function(e) {
        if (e.target.id === 'gameContainer') {
            hideKingInfoDialog();
        }
    };
    gameContainer.addEventListener('click', closeHandler);
    // 保存引用以便后续移除
    gameContainer.closeHandler = closeHandler;
    
    gameContainer.appendChild(dialog);
}

// 隐藏国王信息对话框
function hideKingInfoDialog() {
    const dialog = document.getElementById('kingInfoDialog');
    if (dialog) {
        dialog.remove();
    }
    
    // 移除事件监听器
    const gameContainer = document.getElementById('gameContainer');
    if (gameContainer.closeHandler) {
        gameContainer.removeEventListener('click', gameContainer.closeHandler);
        gameContainer.closeHandler = null;
    }
}

// 显示技能信息对话框（专用）
function showSkillInfoDialog() {
    // 如果对话框已经存在，先移除
    hideSkillInfoDialog();
    
    // 创建遮罩层
    const overlay = document.createElement('div');
    overlay.className = 'skill-info-overlay';
    overlay.id = 'skillInfoOverlay';
    overlay.style.cssText = `
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background-color: rgba(0, 0, 0, 0.3);
        z-index: 2999;
        cursor: pointer;
    `;
    
    // 创建对话框
    const dialog = document.createElement('div');
    dialog.className = 'skill-info-dialog';
    dialog.id = 'skillInfoDialog';
    dialog.style.cssText = `
        position: absolute;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background-color: rgba(25, 25, 112, 0.95);
        color: #fff;
        padding: 25px;
        border-radius: 15px;
        font-size: 18px;
        z-index: 3000;
        min-width: 400px;
        text-align: center;
        border: 3px solid #4169E1;
        box-shadow: 0 0 30px rgba(65, 105, 225, 0.7);
        font-family: 'Courier New', monospace;
    `;
    
    dialog.innerHTML = `
        <div style="font-size: 22px; font-weight: bold; color: #FFD700; margin-bottom: 15px; text-shadow: 0 0 10px rgba(255, 215, 0, 0.5);">
            技能解锁
        </div>
        <div style="margin-bottom: 20px; line-height: 1.6;">
            技能：古老残页<br><br>
            按 u 释放，向前方扔出一个书页碎片，对路径上的敌人造成 2 点伤害。<br><br>
            消耗 1 点战技点。
        </div>
        <div style="font-size: 14px; color: #ADD8E6;">
            点击外部关闭
        </div>
    `;
    
    // 添加点击事件
    overlay.addEventListener('click', (e) => {
        e.stopPropagation();
        hideSkillInfoDialog();
    });
    
    dialog.addEventListener('click', (e) => {
        e.stopPropagation();
    });
    
    // 获取gameContainer并添加元素
    const gameContainer = document.getElementById('gameContainer');
    gameContainer.appendChild(overlay);
    gameContainer.appendChild(dialog);
}

// 隐藏技能信息对话框
function hideSkillInfoDialog() {
    const overlay = document.getElementById('skillInfoOverlay');
    const dialog = document.getElementById('skillInfoDialog');
    
    if (overlay) {
        overlay.remove();
    }
    if (dialog) {
        dialog.remove();
    }
}

// 交互技能块
function interactSkillBlock(skillBlock) {
    const skillBlockKey = `${gameState.cid}-${skillBlock.x}-${skillBlock.y}`;
    
    // 标记为已交互
    gameState.interactedSkillBlocks.add(skillBlockKey);
    
    // 解锁技能
    gameState.skillUnlocked = true;
    
    // 更新地图显示（将技能块变为空气块）
    const mapContainer = document.getElementById('map');
    const mapWidth = gameState.mapData[0].length;
    const index = skillBlock.y * mapWidth + skillBlock.x;
    if (index < mapContainer.children.length && mapContainer.children[index]) {
        const tile = mapContainer.children[index];
        tile.className = 'tile empty';
    }
    
    // 更新地图数据
    gameState.mapData[skillBlock.y][skillBlock.x] = 0;
    
    // 隐藏交互提示
    hideInteractionPrompt();
    
    // 立即显示技能信息框（添加到gameContainer，不依赖于21元素）
    showSkillInfoDialog();
}

// 交互功能
function interact() {
    if (gameState.showingPrompt && gameState.activeButton) {
        if (gameState.activeButton.type === 'kingInfo') {
            showKingInfoDialog();
        } else if (gameState.activeButton.type === 'skillBlock') {
            interactSkillBlock(gameState.activeButton.data);
        } else if (gameState.activeButton.type === 'button') {
            startRemovingBlocks(gameState.activeButton.data);
        }
    }
}

// 导出函数
window.findFakeWalls = findFakeWalls;
window.findInteractiveElements = findInteractiveElements;
window.updateFakeWallDisplay = updateFakeWallDisplay;
window.checkNearInteractionButton = checkNearInteractionButton;
window.showInteractionPrompt = showInteractionPrompt;
window.hideInteractionPrompt = hideInteractionPrompt;
window.updateInteractionButtonDisplay = updateInteractionButtonDisplay;
window.startRemovingBlocks = startRemovingBlocks;
window.updateRemovingBlocks = updateRemovingBlocks;
window.showKingInfoDialog = showKingInfoDialog;
window.hideKingInfoDialog = hideKingInfoDialog;
window.showSkillInfoDialog = showSkillInfoDialog;
window.hideSkillInfoDialog = hideSkillInfoDialog;
window.interactSkillBlock = interactSkillBlock;
window.interact = interact;