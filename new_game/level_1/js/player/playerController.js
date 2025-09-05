// 攻击参数
const PLAYER_ATTACK_RANGE = 4;
const PLAYER_ATTACK_COOLDOWN = 500;

// 攻击功能
function attack() {
    if (!gameState.canAttack || gameState.isAttacking) {
        return;
    }

    gameState.isAttacking = true;
    gameState.canAttack = false;

    setTimeout(() => {
        gameState.isAttacking = false;
    }, 300);

    setTimeout(() => {
        gameState.canAttack = true;
    }, PLAYER_ATTACK_COOLDOWN);

    // 查找并攻击范围内的怪物
    const allMonsters = getMonsters();
    let hitSomething = false;
    
    for (const monster of allMonsters) {
        const dx = monster.x - gameState.playerX;
        const dy = monster.y - gameState.playerY;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance <= PLAYER_ATTACK_RANGE) {
            const isFacingMonster = 
                (gameState.towardLeftRight === 1 && dx > 0) || 
                (gameState.towardLeftRight === -1 && dx < 0);
            
            const isVerticallyAligned = Math.abs(dy) < 1.5;

            if (isFacingMonster && isVerticallyAligned) {
                damageMonster(monster, 1); 
                hitSomething = true;
                break; 
            }
        }
    }
    
    // 检查是否攻击到隐藏门（即使攻击到怪物也检查，因为可能同时攻击到）
    checkHiddenDoorAttack();
}

// 检查是否攻击到隐藏门
function checkHiddenDoorAttack() {
    // 计算攻击位置（在玩家前方）
    const attackX = gameState.playerX + (gameState.towardLeftRight * 1);
    const attackY = gameState.playerY;
    
    console.log(`攻击检测位置: (${attackX}, ${attackY}), 面向: ${gameState.towardLeftRight}`);
    
    // 检查攻击位置是否有隐藏门
    const tileX = Math.floor(attackX);
    const tileY = Math.floor(attackY);
    
    if (tileX >= 0 && tileX < gameState.mapData[0].length && 
        tileY >= 0 && tileY < gameState.mapData.length) {
        const tileType = gameState.mapData[tileY][tileX];
        console.log(`攻击位置图块类型: ${tileType}`);
        if (tileType === 9999) {
            console.log(`检测到隐藏门在位置 (${tileX}, ${tileY})`);
            // 找到隐藏门连通块
            const hiddenDoorBlocks = findHiddenDoorBlocks(gameState.mapData);
            let targetBlockId = null;
            let targetBlockPositions = null;
            
            for (const [blockId, positions] of hiddenDoorBlocks) {
                if (positions.has(`${tileX},${tileY}`)) {
                    targetBlockId = blockId;
                    targetBlockPositions = positions;
                    console.log(`找到隐藏门连通块: ${blockId}`);
                    break;
                }
            }
            
            if (targetBlockId) {
                // 增加攻击次数
                const currentHits = gameState.hiddenDoors.get(targetBlockId) || 0;
                const newHits = currentHits + 1;
                gameState.hiddenDoors.set(targetBlockId, newHits);
                
                console.log(`隐藏门 ${targetBlockId} 被攻击，当前次数: ${newHits}`);
                
                // 如果达到3次，激活整个连通块
                if (newHits >= 3) {
                    console.log(`隐藏门 ${targetBlockId} 已被激活！`);
                    updateHiddenDoorDisplay(targetBlockPositions, targetBlockId);
                } else {
                    // 显示攻击反馈（闪烁效果）
                    flashHiddenDoorBlock(targetBlockPositions);
                }
            }
        }
    }
}

// 闪烁隐藏门块作为攻击反馈
function flashHiddenDoorBlock(blockPositions) {
    const mapContainer = document.getElementById('map');
    const mapWidth = gameState.mapData[0].length;
    
    // 临时改变样式
    const tilesToFlash = [];
    for (const posKey of blockPositions) {
        const [x, y] = posKey.split(',').map(Number);
        const index = y * mapWidth + x;
        if (index < mapContainer.children.length) {
            const tile = mapContainer.children[index];
            tilesToFlash.push(tile);
            // 临时添加闪烁效果
            tile.style.backgroundColor = 'rgba(255, 255, 255, 0.9)';
        }
    }
    
    // 200ms后恢复原样式
    setTimeout(() => {
        for (const tile of tilesToFlash) {
            tile.style.backgroundColor = '';
        }
    }, 200);
}

// 更新隐藏门显示
function updateHiddenDoorDisplay(blockPositions, blockId) {
    const mapContainer = document.getElementById('map');
    const mapWidth = gameState.mapData[0].length;
    
    // 更新整个连通块的显示
    for (const posKey of blockPositions) {
        const [x, y] = posKey.split(',').map(Number);
        const index = y * mapWidth + x;
        if (index < mapContainer.children.length) {
            const tile = mapContainer.children[index];
            tile.className = 'tile hidden-door-active';
        }
    }
}

// 跳跃功能
function jump() {
    if (!gameState.isJumping && isOnGround()) {
        gameState.isJumping = true;
        gameState.jumpTimeCounter = 0;
        gameState.jumpInitialY = gameState.playerY;
        gameState.currentJumpSpeed = gameState.jumpInitialSpeed;
    }
}

// 从平台掉落
function fall() {
    if (gameState.isJumping || isOnGround()) {
        return;
    }
    gameState.isJumping = true;
    gameState.jumpTimeCounter = 0;
    gameState.jumpInitialY = gameState.playerY;
    gameState.currentJumpSpeed = 0;
}

// 移动玩家
function moveCharacter() {
    if (gameState.isMovingLeft > gameState.isMovingRight) {
        const newX = gameState.playerX - gameState.speed;
        if (isWalkable(newX, gameState.playerY)) {
            gameState.playerX = newX;
            fall();
        }
    }

    if (gameState.isMovingRight > gameState.isMovingLeft) {
        const newX = gameState.playerX + gameState.speed;
        if (isWalkable(newX, gameState.playerY)) {
            gameState.playerX = newX;
            fall();
        }
    }
}

// 绑定事件
function bindEvents() {
    document.addEventListener('keydown', (e) => {
        if (gameState.isAttacking) {
            e.preventDefault();
            return;
        }

        if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') {
            if (gameState.isMovingLeft === 0) {
                gameState.isMovingLeft = gameState.LeftRightOperationCnt;
                gameState.LeftRightOperationCnt++;
            }
            gameState.towardLeftRight = -1;
        } else if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') {
            if (gameState.isMovingRight === 0) {
                gameState.isMovingRight = gameState.LeftRightOperationCnt;
                gameState.LeftRightOperationCnt++;
            }
            gameState.towardLeftRight = 1;
        } else if (e.key === 'k' || e.key === 'K') {
            jump();
        } else if (e.key === 'j' || e.key === 'J') {
            attack();
        } else if (e.key === 'e' || e.key === 'E') {
            interact();
        } else if (e.key === 'u' || e.key === 'U') {
            castSkill();
        } else if (e.key === 'h' || e.key === 'H') {
            if (gameState.playerHealth > 0) {
                gameState.playerHealth -= 10;
            }
        }
        e.preventDefault();
    });
    
    document.addEventListener('keyup', (e) => {
        if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') {
            gameState.isMovingLeft = 0;
            if (gameState.isMovingRight === 0) {
                gameState.towardLeftRight = -1;
            }
        } else if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') {
            gameState.isMovingRight = 0;
            if (gameState.isMovingLeft === 0) {
                gameState.towardLeftRight = 1;
            }
        }
    });
}

// 导出函数
window.attack = attack;
window.jump = jump;
window.fall = fall;
window.moveCharacter = moveCharacter;
window.bindEvents = bindEvents;