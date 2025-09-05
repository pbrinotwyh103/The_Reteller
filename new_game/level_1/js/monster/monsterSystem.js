//monsterSystem.js
const KNOCKBACK_STRENGTH = 2;
let monsters = [];

const monsterTemplates = {
    1: {
        health: 3,
        speed: 0.02,
        chaseSpeed: 0.03,
        damage: 20,
        detectionRange: 8,
        attackRange: 0.2,
        texture: 'url("../../image/monster/map1/monster1.png")',
        attackCooldown: 1000
    }
};

function spawnMonsters(mapData) {
    const mapContainer = document.getElementById('map');
    monsters.forEach(monster => {
        if (monster.element) {
            mapContainer.removeChild(monster.element);
        }
    });
    monsters.length = 0;

    for (let y = 0; y < mapData.length; y++) {
        for (let x = 0; x < mapData[y].length; x++) {
            const tileType = mapData[y][x];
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

function createMonster(id, x, y) {
    const template = monsterTemplates[id];
    
    const monsterElement = document.createElement('div');
    monsterElement.className = 'monster';
    monsterElement.style.backgroundImage = template.texture;
    document.getElementById('map').appendChild(monsterElement);

    const monster = {
        id: id,
        x: x,
        y: y,
        health: template.health,
        ...template,
        element: monsterElement,
        state: 'wandering',
        direction: 1,
        wanderTargetX: x + (Math.random() * 4 - 2),
        lastAttackTime: 0,
        chaseStartTime: 0,
        cooldownEndTime: 0
    };
    
    monsters.push(monster);
}

function updateMonsters() {
    const now = Date.now();

    monsters.forEach(monster => {
        const dx = gameState.playerX - monster.x;
        const dy = gameState.playerY - monster.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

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
                if (isWalkable(nextX, monster.y) && !isWalkable(nextX, monster.y + 0.5)) {
                    monster.x = nextX;
                } else {
                    monster.wanderTargetX = monster.x + (Math.random() * 8 - 4);
                    monster.direction *= -1;
                }
            }
        }

        else if (monster.state === 'chasing') {
            if (now - monster.chaseStartTime > 2000) {
                monster.state = 'cooldown';
                monster.cooldownEndTime = now + 5000;
                monster.element.classList.remove('chasing-effect');
                return; 
            }

            const chaseDirection = Math.sign(dx);
            const nextX = monster.x + chaseDirection * monster.chaseSpeed;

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

        else if (monster.state === 'cooldown') {
            if (now > monster.cooldownEndTime) {
                monster.state = 'wandering';
            }
            
            if (Math.abs(monster.x - monster.wanderTargetX) < 0.5) {
                monster.wanderTargetX = monster.x + (Math.random() * 8 - 4);
                monster.direction *= -1;
            }
            const nextX = monster.x + monster.speed * monster.direction;
            if (isWalkable(nextX, monster.y) && !isWalkable(nextX, monster.y + 0.5)) {
                monster.x = nextX;
            } else {
                monster.wanderTargetX = monster.x + (Math.random() * 8 - 4);
                monster.direction *= -1;
            }
        }

        if (distance < monster.attackRange && now - monster.lastAttackTime > monster.attackCooldown) {
            gameState.playerHealth -= monster.damage;
            monster.lastAttackTime = now;

            if (monster.state === 'chasing') {
                monster.state = 'cooldown';
                monster.cooldownEndTime = now + 5000;
                monster.element.classList.remove('chasing-effect');
            }
        }
    });
}

function renderMonsters() {
    monsters.forEach(monster => {
        const relativeX = (monster.x * gameState.tileSize) - gameState.cameraX;
        const relativeY = (monster.y * gameState.tileSize) - gameState.cameraY;
        
        monster.element.style.left = (relativeX - 20) + 'px';
        monster.element.style.top = (relativeY - 20) + 'px';
    });
}

function getMonsters() {
    return monsters;
}

function damageMonster(monster, amount) {
    if (!monster || monster.health <= 0) return;

    monster.health -= amount;
    
    monster.element.classList.add('hit');
    setTimeout(() => {
        if (monster.element) {
            monster.element.classList.remove('hit');
        }
    }, 150);

    if (monster.health > 0) {
        applyKnockback(monster);
    }

    if (monster.health <= 0) {
        killMonster(monster);
    }
}

function killMonster(monster) {
    console.log('一个怪物被击败了!');
    
    monster.element.classList.add('dying');

    setTimeout(() => {
        if (monster.element) {
            monster.element.remove();
        }
        
        monsters = monsters.filter(m => m !== monster);

        if (monsters.length === 0) {
            console.log(`房间 ${gameState.cid} 已肃清!`);
            gameState.clearedRooms[gameState.cid] = true;
        }

    }, 400);
}

function applyKnockback(monster) {
    const dx = monster.x - gameState.playerX;
    const direction = Math.sign(dx) || 1;
    const newX = monster.x + direction * KNOCKBACK_STRENGTH;

    if (isWalkable(newX, monster.y) && !isWalkable(newX, monster.y + 0.5)) {
        monster.x = newX;
        monster.state = 'cooldown';
        monster.cooldownEndTime = Date.now() + 300;
    }
}

// 导出函数
window.spawnMonsters = spawnMonsters;
window.updateMonsters = updateMonsters;
window.renderMonsters = renderMonsters;
window.getMonsters = getMonsters;
window.damageMonster = damageMonster;
window.killMonster = killMonster;
window.applyKnockback = applyKnockback;