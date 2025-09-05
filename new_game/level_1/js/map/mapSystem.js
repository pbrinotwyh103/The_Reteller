// 查找玩家初始位置
function findPlayerStartPosition(mapData, pid) {
    if (pid === 0) {
        for (let y = 0; y < mapData.length; y++) {
            for (let x = 0; x < mapData[y].length; x++) {
                if (mapData[y][x] === 2) {
                    return { x: x + 0.5, y: y + 0.5 };
                }
            }
        }
    } else {
        const targetValue = pid * 10;
        for (let y = 0; y < mapData.length; y++) {
            for (let x = 0; x < mapData[y].length; x++) {
                if (mapData[y][x] === targetValue) {
                    return { x: x + 0.5, y: y + 0.5 };
                }
            }
        }
    }
    
    return { x: 5, y: 5 };
}

// 解析地图数据
function parseMap(csv) {
    const lines = csv.trim().split('\n');
    const map = lines.map(line => line.split(',').map(item => item === '' ? 0 : Number(item)));
    return map;
}

// 查找隐藏门的所有连通块
function findHiddenDoorBlocks(mapData) {
    const hiddenDoorBlocks = new Map(); // key: 连通块标识, value: 坐标集合
    const visited = new Set();
    
    for (let y = 0; y < mapData.length; y++) {
        for (let x = 0; x < mapData[y].length; x++) {
            const key = `${x},${y}`;
            if (mapData[y][x] === 9999 && !visited.has(key)) {
                // 发现新的连通块
                const blockPositions = getConnectedHiddenDoorBlock(mapData, x, y, visited);
                if (blockPositions.size > 0) {
                    const blockId = `${gameState.cid}-${x}-${y}`; // 使用第一个坐标作为块标识
                    hiddenDoorBlocks.set(blockId, blockPositions);
                }
            }
        }
    }
    
    return hiddenDoorBlocks;
}

// 获取连通的隐藏门块（BFS算法）
function getConnectedHiddenDoorBlock(mapData, startX, startY, visited) {
    const connectedBlock = new Set();
    const queue = [[startX, startY]];
    connectedBlock.add(`${startX},${startY}`);
    visited.add(`${startX},${startY}`);
    
    while (queue.length > 0) {
        const [x, y] = queue.shift();
        
        const neighbors = [
            [x - 1, y],
            [x + 1, y],
            [x, y - 1],
            [x, y + 1]
        ];
        
        for (const [nx, ny] of neighbors) {
            const neighborKey = `${nx},${ny}`;
            if (nx >= 0 && nx < mapData[0].length && 
                ny >= 0 && ny < mapData.length && 
                mapData[ny][nx] === 9999 && 
                !visited.has(neighborKey)) {
                connectedBlock.add(neighborKey);
                visited.add(neighborKey);
                queue.push([nx, ny]);
            }
        }
    }
    
    return connectedBlock;
}

// 渲染地图
function renderMap(mapData) {
    const mapContainer = document.getElementById('map');
    
    mapContainer.className = 'map-container';
    mapContainer.style.gridTemplateColumns = `repeat(${mapData[0].length}, 40px)`;
    mapContainer.innerHTML = '';
    
    // 先找到所有隐藏门连通块
    const hiddenDoorBlocks = findHiddenDoorBlocks(mapData);
    
    mapData.forEach((row, y) => {
        row.forEach((tileType, x) => {
            if (tileType < 0) {
                const tile = document.createElement('div');
                tile.className = 'tile empty';
                mapContainer.appendChild(tile);
                return;
            }
            
            const tile = document.createElement('div');
            tile.className = 'tile';
            
            if (tileType === 1) {
                tile.classList.add('ground');
            } else if (tileType === 3) {
                tile.classList.add('fake-wall');
            } else if (tileType === 11) {
                tile.classList.add('removable-block');
            } else if (tileType === 14) {
                // 检查14是否已被激活
                const activated14Key = `${gameState.cid}-${x}-${y}`;
                if (gameState.activated14Blocks.has(activated14Key)) {
                    tile.classList.add('element-14-active'); // 已激活显示为实体
                } else {
                    tile.classList.add('element-14-inactive'); // 未激活显示为空气
                }
            } else if (tileType === 15) {
                // 检查15是否已被激活
                const activated15Key = `${gameState.cid}-${x}-${y}`;
                if (gameState.activated15Blocks.has(activated15Key)) {
                    tile.classList.add('element-15-active'); // 已激活显示为空气
                } else {
                    tile.classList.add('element-15-inactive'); // 未激活显示为实体
                }
            } else if (tileType === 20) {
                // 国王信息块
                tile.classList.add('king-info-block');
            } else if (tileType === 21) {
                // 检查21是否已被交互
                const skillBlockKey = `${gameState.cid}-${x}-${y}`;
                if (gameState.interactedSkillBlocks.has(skillBlockKey)) {
                    tile.classList.add('empty'); // 已交互显示为空气
                } else {
                    tile.classList.add('skill-unlock-block'); // 未交互显示为技能块
                }
            } else if (tileType === 9999) {
                // 检查这个位置属于哪个隐藏门连通块
                let blockId = null;
                
                for (const [id, positions] of hiddenDoorBlocks) {
                    if (positions.has(`${x},${y}`)) {
                        blockId = id;
                        break;
                    }
                }
                
                // 检查这个连通块是否已被激活
                if (blockId && gameState.hiddenDoors.has(blockId) && gameState.hiddenDoors.get(blockId) >= 3) {
                    tile.classList.add('hidden-door-active'); // 已激活显示为门
                } else {
                    tile.classList.add('hidden-door-inactive'); // 未激活显示为墙
                }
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

// 导出函数
window.findPlayerStartPosition = findPlayerStartPosition;
window.parseMap = parseMap;
window.renderMap = renderMap;
window.findHiddenDoorBlocks = findHiddenDoorBlocks;
window.getConnectedHiddenDoorBlock = getConnectedHiddenDoorBlock;