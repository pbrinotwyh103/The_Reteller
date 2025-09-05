const KNOCKBACK_STRENGTH = 2; // 怪物被击退的距离（0.5个图块）

// 全局怪物数组，用于存储当前地图上所有的怪物实例
let monsters = [];

// 怪物的基础属性模板，方便以后扩展
const monsterTemplates = {
    1: { // 怪物编号 1
        health: 3,
        speed: 0.02, // 游荡速度，设置为玩家速度的一半
        chaseSpeed: 0.03, // 追击速度，设置为玩家速度的2倍
        damage: 20,
        detectionRange: 8, // 发现玩家的范围（8个图块单位）
        attackRange: 0.2, // 碰撞判定的范围（小于1个图块）
        texture: 'url("../image/monster/monster1.png")',
        attackCooldown: 1000 // 攻击冷却时间，1000毫秒
    }
    // 可以在这里添加更多怪物模板，如 2: { ... }
};

// 清理并生成新地图的怪物
function spawnMonsters(mapData) {
    // 1. 清理旧的怪物
    // 从DOM中移除怪物元素
    const mapContainer = document.getElementById('map');
    monsters.forEach(monster => {
        if (monster.element) {
            mapContainer.removeChild(monster.element);
        }
    });
    // 清空怪物数组
    monsters.length = 0;

    // 2. 遍历地图数据，生成新的怪物
    for (let y = 0; y < mapData.length; y++) {
        for (let x = 0; x < mapData[y].length; x++) {
            const tileType = mapData[y][x];
            // 我们用负数来代表怪物，-1 代表1号怪物
            if (tileType < 0) {
                const monsterId = -tileType;
                const template = monsterTemplates[monsterId];
                if (template) {
                    createMonster(monsterId, x + 0.5, y + 0.5);
                }
            }
        }
    }
}

// 创建单个怪物实例
function createMonster(id, x, y) {
    const template = monsterTemplates[id];
    
    // 创建怪物DOM元素
    const monsterElement = document.createElement('div');
    monsterElement.className = 'monster';
    monsterElement.style.backgroundImage = template.texture;
    document.getElementById('map').appendChild(monsterElement);

    const monster = {
        id: id,
        x: x,
        y: y,
        health: template.health,
        ...template, // 复制模板中的所有其他属性
        element: monsterElement,
        state: 'wandering', // 初始状态为游荡
        direction: 1, // 1 for right, -1 for left
        wanderTargetX: x + (Math.random() * 4 - 2), // 设置一个初始的游荡目标点
        lastAttackTime: 0, // 上次攻击时间
        // ▼▼▼ 在这里添加以下代码 ▼▼▼
        chaseStartTime: 0,   // 用于记录追击开始的时间
        cooldownEndTime: 0   // 用于记录10秒游走冷却的结束时间
        // ▲▲▲ 添加代码结束 ▲▲▲
    };
    
    monsters.push(monster);
}

// 每帧更新所有怪物的逻辑（AI、移动、攻击）
function updateMonsters() {
    const now = Date.now();

    monsters.forEach(monster => {
        // 计算与玩家的距离
        const dx = gameState.playerX - monster.x;
        const dy = gameState.playerY - monster.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        // ==================================================
        // --- 修正后的状态机逻辑 ---
        // ==================================================

        // 状态 1: 游荡 (Wandering)
        if (monster.state === 'wandering') {
            if (now > monster.cooldownEndTime && distance < monster.detectionRange) {
                monster.state = 'chasing';
                monster.chaseStartTime = now;
                monster.element.classList.add('chasing-effect');
            } else {
                if (Math.abs(monster.x - monster.wanderTargetX) < 0.5) {
                    monster.wanderTargetX = monster.x + (Math.random() * 8 - 4);
                    monster.direction *= -1;
                }
                const nextX = monster.x + monster.speed * monster.direction;
                // ▼▼▼ 修正点 1: 将 +0.1 改为 +0.5 ▼▼▼
                if (isWalkable(nextX, monster.y) && !isWalkable(nextX, monster.y + 0.5)) {
                    monster.x = nextX;
                } else {
                    monster.wanderTargetX = monster.x + (Math.random() * 8 - 4);
                    monster.direction *= -1;
                }
            }
        }

        // 状态 2: 追击 (Chasing)
        else if (monster.state === 'chasing') {
            if (now - monster.chaseStartTime > 2000) {
                monster.state = 'cooldown';
                monster.cooldownEndTime = now + 5000;
                monster.element.classList.remove('chasing-effect');
                return; 
            }

            const chaseDirection = Math.sign(dx);
            const nextX = monster.x + chaseDirection * monster.chaseSpeed;

            // ▼▼▼ 修正点 2: 将 +0.1 改为 +0.5 ▼▼▼
            if (isWalkable(nextX, monster.y) && !isWalkable(nextX, monster.y + 0.5)) {
                monster.x = nextX;
            }

            if (distance < monster.attackRange && now - monster.lastAttackTime > monster.attackCooldown) {
                gameState.playerHealth -= monster.damage;
                monster.lastAttackTime = now;
                console.log(`玩家受到 ${monster.damage} 点伤害, 剩余血量: ${gameState.playerHealth}`);
                
                monster.state = 'cooldown';
                monster.cooldownEndTime = now + 5000;


            }
        }

        // 状态 3: 冷却 (Cooldown)
        else if (monster.state === 'cooldown') {
            if (now > monster.cooldownEndTime) {
                monster.state = 'wandering';
            }
            
            if (Math.abs(monster.x - monster.wanderTargetX) < 0.5) {
                monster.wanderTargetX = monster.x + (Math.random() * 8 - 4);
                monster.direction *= -1;
            }
            const nextX = monster.x + monster.speed * monster.direction;
            // ▼▼▼ 修正点 3: 将 +0.1 改为 +0.5 ▼▼▼
            if (isWalkable(nextX, monster.y) && !isWalkable(nextX, monster.y + 0.5)) {
                monster.x = nextX;
            } else {
                monster.wanderTargetX = monster.x + (Math.random() * 8 - 4);
                monster.direction *= -1;
            }
        }

        if (distance < monster.attackRange && now - monster.lastAttackTime > monster.attackCooldown) {
            gameState.playerHealth -= monster.damage;
            monster.lastAttackTime = now; // 触发攻击冷却，防止连续帧伤害
            console.log(`玩家因触碰/被攻击受到 ${monster.damage} 点伤害, 剩余血量: ${gameState.playerHealth}`);

            // 额外判定：如果这次伤害是在“追击”状态下造成的，则立即结束追击
            if (monster.state === 'chasing') {
                monster.state = 'cooldown';
                monster.cooldownEndTime = now + 5000;

                monster.element.classList.remove('chasing-effect');
            }
        }
    });
}



// 每帧更新所有怪物在屏幕上的位置
function renderMonsters() {
    monsters.forEach(monster => {
        const relativeX = (monster.x * gameState.tileSize) - gameState.cameraX;
        const relativeY = (monster.y * gameState.tileSize) - gameState.cameraY;
        
        monster.element.style.left = (relativeX - 20) + 'px'; // 减去半径
        monster.element.style.top = (relativeY - 20) + 'px';
    });
}

/**
 * 新增：提供一个接口，让其他文件可以获取到怪物列表
 * @returns {Array} 当前所有怪物的数组
 */
function getMonsters() {
    return monsters;
}

/**
 * 新增：对指定的怪物造成伤害
 * @param {object} monster - 要伤害的怪物对象
 * @param {number} amount - 伤害量
 */
function damageMonster(monster, amount) {
    if (!monster || monster.health <= 0) return; // 防止对已死亡的怪物造成伤害

    monster.health -= amount;
    
    // 添加受伤的视觉反馈 (闪烁)
    monster.element.classList.add('hit');
    setTimeout(() => {
        // 检查元素是否还存在，防止怪物在闪烁期间死亡并被移除
        if (monster.element) {
            monster.element.classList.remove('hit');
        }
    }, 150); // 0.15秒后移除hit效果


    if (monster.health > 0) {
        applyKnockback(monster);
    }


    // 检查怪物是否死亡
    if (monster.health <= 0) {
        killMonster(monster);
    }
}

/**
 * 新增：处理怪物死亡的逻辑
 * @param {object} monster - 要被杀死的怪物对象
 */
function killMonster(monster) {
    console.log('一个怪物被击败了!');
    
    // 播放死亡动画
    monster.element.classList.add('dying');

    // 在动画播放后，从DOM和数组中彻底移除怪物
    setTimeout(() => {
        // 从DOM中移除元素
        if (monster.element) {
            monster.element.remove();
        }
        
        // 从monsters数组中移除该怪物 (这是最关键的一步!)
        monsters = monsters.filter(m => m !== monster);

        if (monsters.length === 0) {
            console.log(`房间 ${gameState.cid} 已肃清!`);
            // 将当前房间ID记录到 gameState 的 clearedRooms 对象中
            gameState.clearedRooms[gameState.cid] = true;
        }

    }, 400); // 动画时长为0.4秒
}
// ▲▲▲ 新增代码结束 ▲▲▲

/**
 * 新增：对怪物施加击退效果
 * @param {object} monster - 要被击退的怪物对象
 */
function applyKnockback(monster) {
    // 1. 计算从玩家到怪物的方向
    //    如果怪物在玩家右边(dx > 0)，方向为1 (向右)
    //    如果怪物在玩家左边(dx < 0)，方向为-1 (向左)
    const dx = monster.x - gameState.playerX;
    const direction = Math.sign(dx) || 1; // 如果dx为0，默认向右击退

    // 2. 计算击退后的目标位置
    const newX = monster.x + direction * KNOCKBACK_STRENGTH;

    // 3. 检查目标位置是否可以行走 (不是墙)，并且脚下有地面
    //    这可以防止怪物被推进墙里或悬崖下
    if (isWalkable(newX, monster.y) && !isWalkable(newX, monster.y + 0.5)) {
        
        // 4. 应用击退，更新怪物位置
        monster.x = newX;

        // 5. [关键] 中断怪物当前的AI
        //    强制怪物进入一个短暂的“硬直”或“冷却”状态，
        //    防止它被击退后立即反击，让打击感更强。
        monster.state = 'cooldown';
        monster.cooldownEndTime = Date.now() + 300; // 给予0.3秒的硬直时间
    }
}