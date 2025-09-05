// 检查是否踩在传送门上
function checkPortal() {
    const tileX = Math.floor(gameState.playerX);
    const tileY = Math.floor(gameState.playerY);
    
    if (tileX >= 0 && tileX < gameState.mapData[0].length && 
        tileY >= 0 && tileY < gameState.mapData.length) {
        
        const tileType = gameState.mapData[tileY][tileX];
        if (tileType > 100 && tileType < 1000 && tileType !== 2 && tileType !== 9999) {
            return tileType;
        }
    }
    return null;
}

// 加载新地图
async function loadNewMap(portalType) {
    const hundreds = Math.floor(portalType / 100);
    const remainder = portalType % 100;
    const mapFileName = `../../map/map1/map${hundreds}-${remainder}.csv`;
    
    gameState.pid = gameState.cid;
    gameState.cid = portalType;
    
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
        
        console.log(`成功加载地图: ${mapFileName}`);
    } catch (error) {
        console.error(`加载地图 ${mapFileName} 失败:`, error);
    } finally {
        gameState.isTransitioning = false;
    }
}

// 导出函数
window.checkPortal = checkPortal;
window.loadNewMap = loadNewMap;