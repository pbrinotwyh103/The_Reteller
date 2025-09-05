// 更新玩家物理（重力、跳跃等）
function updatePlayerJumpAndFall() {
    // 检查玩家是否在没有移动的情况下从边缘掉落
    if (!gameState.isJumping) {
        fall();
    }
    
    if (!gameState.isJumping) {
        const portalType = checkPortal();
        if (portalType && !gameState.isTransitioning && getMonsters().length === 0) {
            gameState.isTransitioning = true;
            loadNewMap(portalType);
            return;
        }
        // 检查隐藏房间传送门
        const hiddenPortal = checkHiddenPortal();
        if (hiddenPortal && !gameState.isTransitioning) {
            gameState.isTransitioning = true;
            loadHiddenRoom();
            return;
        }
        updateCamera();
        return;
    }

    const t = gameState.jumpTimeCounter;
    const y0 = gameState.jumpInitialY;
    const v0 = gameState.currentJumpSpeed;
    const g = gameState.gravity;

    const displacement = (v0 * t) + (0.5 * g * t * t);
    const newY = y0 + displacement;
    const verticalVelocity = v0 + g * t;

    if (verticalVelocity >= 0) {
        const footY = newY + 0.4;
        if (!isWalkable(gameState.playerX, footY)) {
            gameState.playerY = Math.floor(footY) - 0.4;
            gameState.isJumping = false;
            gameState.jumpTimeCounter = 0;
        } else {
            gameState.playerY = newY;
            gameState.jumpTimeCounter++;
        }
    } else {
        const headY = newY - 0.4;
        if (!isWalkable(gameState.playerX, headY)) {
            gameState.playerY = Math.floor(headY) + 1 + 0.4;
            gameState.jumpInitialY = gameState.playerY;
            gameState.jumpTimeCounter = 0;
            gameState.currentJumpSpeed = 0;
        } else {
            gameState.playerY = newY;
            gameState.jumpTimeCounter++;
        }
    }
    
    const portalType = checkPortal();
    if (portalType && !gameState.isTransitioning && getMonsters().length === 0) {
        gameState.isTransitioning = true;
        loadNewMap(portalType);
        return;
    }
    
    // 检查隐藏房间传送门
    const hiddenPortal = checkHiddenPortal();
    if (hiddenPortal && !gameState.isTransitioning) {
        gameState.isTransitioning = true;
        loadHiddenRoom();
        return;
    }
    
    updateCamera();
}

// 检查是否踩在隐藏房间传送门上
function checkHiddenPortal() {
    const tileX = Math.floor(gameState.playerX);
    const tileY = Math.floor(gameState.playerY);
    
    if (tileX >= 0 && tileX < gameState.mapData[0].length && 
        tileY >= 0 && tileY < gameState.mapData.length) {
        
        const tileType = gameState.mapData[tileY][tileX];
        if (tileType === 9999) {
            // 检查这个隐藏门是否已被激活
            const hiddenDoorBlocks = findHiddenDoorBlocks(gameState.mapData);
            let blockId = null;
            for (const [id, positions] of hiddenDoorBlocks) {
                if (positions.has(`${tileX},${tileY}`)) {
                    blockId = id;
                    break;
                }
            }
            
            // 如果连通块已被激活（攻击3次），则可以传送
            if (blockId && gameState.hiddenDoors.has(blockId) && gameState.hiddenDoors.get(blockId) >= 3) {
                return true;
            }
        }
    }
    return false;
}

// 加载隐藏房间
async function loadHiddenRoom() {
    const mapFileName = '../../map/map1/map1-10.csv';
    const targetPortalId = 110;
    
    gameState.pid = gameState.cid;
    gameState.cid = targetPortalId;
    
    try {
        const response = await fetch(mapFileName);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const csvData = await response.text();
        const newMapData = parseMap(csvData);
        
        gameState.mapData = newMapData;
        
        gameState.fakeWallPositions = findFakeWalls(newMapData);
        gameState.currentFakeWallBlock = new Set();

        const { buttons, blocks } = findInteractiveElements(newMapData);
        gameState.interactionButtons = buttons;
        gameState.removableBlocks = blocks;
        gameState.removingBlocks = [];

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
        
        renderMap(newMapData);
        updateInteractionButtonDisplay();

        if (!gameState.clearedRooms[gameState.cid]) {
            spawnMonsters(newMapData);
        } else {
            console.log(`房间 ${gameState.cid} 已肃清，不再生成怪物。`);
            monsters.length = 0; 
        }
        
        const startPos = findPlayerStartPosition(newMapData, gameState.pid);
        gameState.playerX = startPos.x;
        gameState.playerY = startPos.y;
        gameState.isJumping = false;
        
        updateCamera();
        updateFakeWallDisplay();
        hideInteractionPrompt();
        clearSkills(); // 清理技能
        
        console.log(`成功加载隐藏房间: ${mapFileName}`);
    } catch (error) {
        console.error(`加载隐藏房间 ${mapFileName} 失败:`, error);
    } finally {
        gameState.isTransitioning = false;
    }
}

// 导出函数
window.updatePlayerJumpAndFall = updatePlayerJumpAndFall;
window.checkHiddenPortal = checkHiddenPortal;
window.loadHiddenRoom = loadHiddenRoom;