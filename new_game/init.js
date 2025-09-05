const character = document.getElementById('character');
const gameArea = document.getElementById('gameArea');
const statusDiv = document.getElementById('status'); // 获取 status div
const platforms = document.querySelectorAll('.platform'); // 获取所有平台元素

const hearts = [
    document.getElementById('heart1'),
    document.getElementById('heart2'),
    document.getElementById('heart3'),
    document.getElementById('heart4'),
    document.getElementById('heart5')
];
const killCountSpan = document.getElementById('killCount'); // 新增：获取显示击杀数的元素

let maxHealth = 5; // 血量上限
let characterHealth = maxHealth; // 当前血量
let isInvincible = false;

let isMovingLeft = 0; // 标志是否向左移动
let isMovingRight = 0; // 标志是否向右移动
let LeftRightOperationCnt = 1; // 控制移动状态
let towardLeftRight = -1; // -1为左, 1为右
let isAttacking = false; // 新增：防止攻击动画被中断

let characterLeft = 50; // 小人初始位置的left值
let characterBottom = -200; // 小人初始的bottom值（高度）
const speed = 5; // 小人移动的速度

let interval = 5; // 更新间隔
let gravity = 0.13; // 重力加速度
let jumpIntervalCount = 0; // 跳跃间隔计数
let jumpInitialBottom = 0; // 跳跃初始位置
let groundBottom = -200; // 地面坐标
let isJumping = false;
let jumpIntervalId;

let monsterSpeed = 1; // 怪物的移动速度
let monsters = []; // 存储怪物对象
let killCount = 0; // 新增：统计杀死的怪物数

// --- 新增功能所需变量 ---
let totalMonsters = 0; // 新增：怪物总数
let portal = null; // 新增：传送门元素
// let lastMonsterPosition = { left: 0, bottom: 0 }; // 修改：删除此变量
// --- 结束 ---

// 设置小人初始位置
character.style.left = characterLeft + 'px';
character.style.bottom = characterBottom + 'px';

function gameOver() {
    cancelAnimationFrame(gameLoopId); // 停止游戏循环
    document.getElementById('gameOver').style.display = 'block'; // 显示游戏结束界面
}

// 重新开始游戏
function restartGame() {
    location.reload(); // 刷新页面，重新开始
}