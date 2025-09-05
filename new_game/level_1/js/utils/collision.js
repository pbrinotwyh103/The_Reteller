// 检查位置是否可以通行
function isWalkable(x, y) {
    if (!gameState.mapData) return false;
    
    // 检查边界
    if (x < 0 || x >= gameState.mapData[0].length || y < 0 || y >= gameState.mapData.length) {
        return false;
    }
    
    const tileX = Math.floor(x);
    const tileY = Math.floor(y);
    const tileType = gameState.mapData[tileY][tileX];

    // 检查是否为正在移除的方块
    const posKey = `${tileX},${tileY}`;
    const blockState = gameState.removableBlocks.get(posKey);
    if (blockState && blockState.isRemoving) {
        return true;
    }
    
    // 14初始为空气块可以通行，15为实体方块不可通行
    if (tileType === 14) {
        // 检查14是否已被激活（变为实体）
        const activated14Key = `${gameState.cid}-${tileX}-${tileY}`;
        return !gameState.activated14Blocks.has(activated14Key);
    }
    
    if (tileType === 15) {
        // 检查15是否已被激活（变为可通过的空气块）
        const activated15Key = `${gameState.cid}-${tileX}-${tileY}`;
        return gameState.activated15Blocks.has(activated15Key);
    }
    
    // 隐藏门处理
    if (tileType === 9999) {
        // 检查这个隐藏门是否已被激活
        // 需要找到它所属的连通块
        const hiddenDoorBlocks = findHiddenDoorBlocks(gameState.mapData);
        let blockId = null;
        for (const [id, positions] of hiddenDoorBlocks) {
            if (positions.has(`${tileX},${tileY}`)) {
                blockId = id;
                break;
            }
        }
        
        // 如果连通块已被激活（攻击3次），则可以通行
        if (blockId && gameState.hiddenDoors.has(blockId) && gameState.hiddenDoors.get(blockId) >= 3) {
            return true;
        }
        return false; // 未激活的隐藏门不可通行
    }
    
    return tileType !== 1 && tileType !== 11;
}

// 检查是否站在固体方块上
function isOnGround() {
    const footY = gameState.playerY + 0.4;
    const tileY = Math.floor(footY);
    const tileX = Math.floor(gameState.playerX);

    if (tileX >= 0 && tileX < gameState.mapData[0].length && 
        tileY >= 0 && tileY < gameState.mapData.length) {
        const tileType = gameState.mapData[tileY][tileX];
        // 假墙和可移除方块不能作为立足点
        if (tileType === 3 || tileType === 11) return false;
        // 14方块只有被激活后才能作为立足点
        if (tileType === 14) {
            const activated14Key = `${gameState.cid}-${tileX}-${tileY}`;
            return gameState.activated14Blocks.has(activated14Key);
        }
        // 15方块只有被激活后才能作为立足点
        if (tileType === 15) {
            const activated15Key = `${gameState.cid}-${tileX}-${tileY}`;
            return gameState.activated15Blocks.has(activated15Key);
        }
        // 隐藏门只有被激活后才能作为立足点
        if (tileType === 9999) {
            const hiddenDoorBlocks = findHiddenDoorBlocks(gameState.mapData);
            let blockId = null;
            for (const [id, positions] of hiddenDoorBlocks) {
                if (positions.has(`${tileX},${tileY}`)) {
                    blockId = id;
                    break;
                }
            }
            if (blockId && gameState.hiddenDoors.has(blockId) && gameState.hiddenDoors.get(blockId) >= 3) {
                return true;
            }
        }
    }
    return !isWalkable(gameState.playerX, footY);
}

// 导出函数
window.isWalkable = isWalkable;
window.isOnGround = isOnGround;