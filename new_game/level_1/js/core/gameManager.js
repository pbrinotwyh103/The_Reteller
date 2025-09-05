// 初始化游戏
function initGame(mapData) {
    gameState.mapData = mapData;
    
    gameState.fakeWallPositions = findFakeWalls(mapData);
    gameState.currentFakeWallBlock = new Set();

    const { buttons, blocks } = findInteractiveElements(mapData);
    gameState.interactionButtons = buttons;
    gameState.removableBlocks = blocks;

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

    spawnMonsters(mapData);

    const startPos = findPlayerStartPosition(mapData, gameState.pid);
    gameState.playerX = startPos.x;
    gameState.playerY = startPos.y;
    
    updateCamera();
    updateFakeWallDisplay();
    updateInteractionButtonDisplay();
    
    bindEvents();
    gameLoop();
}

// 通过 fetch 读取本地 CSV 文件
async function loadMapData() {
    try {
        const response = await fetch('../../map/map1/map1-1.csv');
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const csvData = await response.text();
        return csvData;
    } catch (error) {
        console.error('读取地图文件失败:', error);
        return ``;
    }
}

// 初始化游戏
async function init() {
    try {
        const csvData = await loadMapData();
        const mapData = parseMap(csvData);
        renderMap(mapData);
        initGame(mapData);
    } catch (error) {
        console.error('初始化游戏失败:', error);
    }
}

// 页面加载完成后初始化
window.addEventListener('load', init);

// 导出函数
window.initGame = initGame;
window.loadMapData = loadMapData;
window.init = init;