// 远程技能系统

const SKILL_SPEED = 0.2;
let activeSkills = [];

// 技能类
class Skill {
    constructor(x, y, direction) {
        this.x = x;
        this.y = y;
        this.direction = direction; // 1为右，-1为左
        this.element = null;
        this.hitMonsters = new Set(); // 记录已击中的怪物，防止多次伤害
        this.createElement();
    }
    
    createElement() {
        this.element = document.createElement('div');
        this.element.className = 'skill';
        this.element.style.backgroundImage = 'url("../../image/skill/skill1.png")';
        this.element.style.backgroundSize = 'contain';
        this.element.style.backgroundRepeat = 'no-repeat';
        this.element.style.backgroundPosition = 'center';
        this.element.style.position = 'absolute';
        this.element.style.width = '20px';
        this.element.style.height = '20px';
        this.element.style.zIndex = '8'; // 在怪物之下，玩家之上
        this.element.style.transform = 'translate(-50%, -50%)'; // 居中对齐
        document.getElementById('map').appendChild(this.element);
    }
    
    update() {
        // 更新位置
        this.x += this.direction * SKILL_SPEED;
        
        // 检查边界
        if (this.x < 0 || this.x >= gameState.mapData[0].length || 
            this.y < 0 || this.y >= gameState.mapData.length) {
            return false; // 技能超出边界，需要销毁
        }
        
        // 检查碰撞（障碍物）
        if (!isWalkable(this.x, this.y)) {
            // 检查是否碰到元素15
            const tileX = Math.floor(this.x);
            const tileY = Math.floor(this.y);
            if (tileX >= 0 && tileX < gameState.mapData[0].length && 
                tileY >= 0 && tileY < gameState.mapData.length) {
                const tileType = gameState.mapData[tileY][tileX];
                if (tileType === 15) {
                    // 触发14/15交互机制
                    this.trigger1415Interaction(tileX, tileY);
                    return false; // 技能碰到15后消失
                }
            }
            return false; // 碰到障碍物，需要销毁
        }
        
        // 检查怪物碰撞
        this.checkMonsterCollision();
        
        // 更新显示位置
        this.updateDisplay();
        return true; // 技能仍然存活
    }
    
    trigger1415Interaction(tileX, tileY) {
        // 记录被激活的15块
        const activated15Key = `${gameState.cid}-${tileX}-${tileY}`;
        gameState.activated15Blocks.add(activated15Key);
        
        // 查找并激活所有14块
        for (let y = 0; y < gameState.mapData.length; y++) {
            for (let x = 0; x < gameState.mapData[y].length; x++) {
                if (gameState.mapData[y][x] === 14) {
                    const activated14Key = `${gameState.cid}-${x}-${y}`;
                    gameState.activated14Blocks.add(activated14Key);
                }
            }
        }
        
        // 更新地图显示
        this.updateMapDisplay();
    }
    
    updateMapDisplay() {
        const mapContainer = document.getElementById('map');
        const mapWidth = gameState.mapData[0].length;
        
        // 更新所有相关方块的显示
        for (let y = 0; y < gameState.mapData.length; y++) {
            for (let x = 0; x < gameState.mapData[y].length; x++) {
                const index = y * mapWidth + x;
                if (index >= mapContainer.children.length) continue;
                
                const tile = mapContainer.children[index];
                const tileType = gameState.mapData[y][x];
                
                if (tileType === 15) {
                    const activated15Key = `${gameState.cid}-${x}-${y}`;
                    if (gameState.activated15Blocks.has(activated15Key)) {
                        // 15已被激活，显示为空气块
                        tile.className = 'tile element-15-active';
                    } else {
                        // 15未被激活，显示为实体块
                        tile.className = 'tile element-15-inactive';
                    }
                } else if (tileType === 14) {
                    const activated14Key = `${gameState.cid}-${x}-${y}`;
                    if (gameState.activated14Blocks.has(activated14Key)) {
                        // 14已被激活，显示为实体块
                        tile.className = 'tile element-14-active';
                    } else {
                        // 14未被激活，显示为空气块
                        tile.className = 'tile element-14-inactive';
                    }
                }
            }
        }
    }
    
    updateDisplay() {
        if (this.element) {
            // 计算技能在世界坐标系中的位置
            const worldX = this.x * gameState.tileSize;
            const worldY = this.y * gameState.tileSize;
            
            // 由于技能元素是地图容器的子元素，而地图容器已经被translate变换
            // 所以技能只需要设置相对于地图容器的坐标即可
            // 地图容器的translate会自动应用到技能上
            this.element.style.left = worldX + 'px';
            this.element.style.top = worldY + 'px';
            
            console.log(`技能显示 - 世界坐标: (${worldX}, ${worldY}), 相对坐标: (${this.x}, ${this.y})`);
        }
    }
    
    checkMonsterCollision() {
        const monsters = getMonsters();
        for (const monster of monsters) {
            // 检查是否已经击中过这个怪物
            if (this.hitMonsters.has(monster)) {
                continue;
            }
            
            const dx = this.x - monster.x;
            const dy = this.y - monster.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            // 简单的距离检测（技能和怪物距离小于1个单位认为击中）
            if (distance < 1) {
                damageMonster(monster, 2); // 造成2点伤害
                this.hitMonsters.add(monster); // 记录已击中
            }
        }
    }
    
    destroy() {
        if (this.element) {
            this.element.remove();
            this.element = null;
        }
    }
}

// 发射技能
function castSkill() {
    // 检查技能是否已解锁
    if (!gameState.skillUnlocked) {
        console.log('技能未解锁！');
        return;
    }
    
    console.log(`=== 发射技能 ===`);
    console.log(`玩家世界坐标: (${gameState.playerX}, ${gameState.playerY})`);
    console.log(`摄像机位置: (${gameState.cameraX}, ${gameState.cameraY})`);
    console.log(`玩家在世界中的像素位置: (${
        gameState.playerX * gameState.tileSize
    }, ${
        gameState.playerY * gameState.tileSize
    })`);
    
    const skill = new Skill(gameState.playerX, gameState.playerY, gameState.towardLeftRight);
    activeSkills.push(skill);
    
    // 立即输出技能的初始显示位置信息
    setTimeout(() => {
        if (skill.element) {
            console.log(`技能元素已创建，世界坐标: (${skill.x * gameState.tileSize}, ${skill.y * gameState.tileSize})`);
        }
    }, 0);
}

// 更新所有技能
function updateSkills() {
    for (let i = activeSkills.length - 1; i >= 0; i--) {
        const skill = activeSkills[i];
        const isAlive = skill.update();
        
        if (!isAlive) {
            skill.destroy();
            activeSkills.splice(i, 1);
        }
    }
}

// 清理所有技能（地图切换时使用）
function clearSkills() {
    activeSkills.forEach(skill => skill.destroy());
    activeSkills.length = 0;
}

// 导出函数
window.castSkill = castSkill;
window.updateSkills = updateSkills;
window.clearSkills = clearSkills;