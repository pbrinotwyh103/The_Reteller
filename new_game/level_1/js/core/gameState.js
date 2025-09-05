// 游戏状态
const gameState = {
    playerX: 0,
    playerY: 0,
    isJumping: false,
    cameraX: 0,
    cameraY: 0,
    mapData: null,
    tileSize: 40,
    viewportWidth: 1280,
    viewportHeight: 720,
    // 运动属性
    speed: 0.1,
    isMovingLeft: 0,
    isMovingRight: 0,
    LeftRightOperationCnt: 1,
    jumpInitialY: 0,
    jumpTimeCounter: 0,
    currentJumpSpeed: 0,
    jumpInitialSpeed: -0.4,
    gravity: 0.01,
    // 贴图和朝向
    towardLeftRight: 1,
    isAttacking: false,
    // 传送状态
    isTransitioning: false,
    cid: 101,
    pid: 0,
    // 生命值
    playerHealth: 100,
    playerMaxHealth: 100,
    canAttack: true,
    // 房间状态
    clearedRooms: {},
    // 地图交互
    fakeWallPositions: new Set(),
    currentFakeWallBlock: new Set(),
    interactionButtons: [],
    removableBlocks: new Map(),
    showingPrompt: false,
    activeButton: null,
    removingBlocks: [],
    interactedButtons: new Set(),
    // 14/15交互状态
    activated14Blocks: new Set(), // 记录已被激活的14块
    activated15Blocks: new Set(), // 记录已被激活的15块
    // 隐藏房间传送门状态
    hiddenDoors: new Map(), // 记录隐藏门的连通块攻击次数 key: 连通块标识, value: 攻击次数
    // 技能解锁状态
    skillUnlocked: false, // 技能1是否解锁
    // 已交互的技能块（用于持久化）
    interactedSkillBlocks: new Set() // 记录已交互的21块
};

// 添加调试 getter 和 setter
Object.defineProperty(gameState, 'playerX', {
    get: function() { return this._playerX; },
    set: function(value) { 
        console.log(`玩家X坐标更新: ${this._playerX} -> ${value}`);
        this._playerX = value; 
    }
});

Object.defineProperty(gameState, 'playerY', {
    get: function() { return this._playerY; },
    set: function(value) { 
        console.log(`玩家Y坐标更新: ${this._playerY} -> ${value}`);
        this._playerY = value; 
    }
});

// Object.defineProperty(gameState, 'cameraX', {
//     get: function() { return this._cameraX; },
//     set: function(value) { 
//         console.log(`摄像机X坐标更新: ${this._cameraX} -> ${value}`);
//         this._cameraX = value; 
//     }
// });

// Object.defineProperty(gameState, 'cameraY', {
//     get: function() { return this._cameraY; },
//     set: function(value) { 
//         console.log(`摄像机Y坐标更新: ${this._cameraY} -> ${value}`);
//         this._cameraY = value; 
//     }
// });

// 初始化私有属性
gameState._playerX = 0;
gameState._playerY = 0;
gameState._cameraX = 0;
gameState._cameraY = 0;

// 导出游戏状态
window.gameState = gameState;