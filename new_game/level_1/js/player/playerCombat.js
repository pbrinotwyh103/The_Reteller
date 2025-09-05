//playerCombat.js
// 根据游戏状态更新玩家贴图
function updatePlayerTexture() {
    const player = document.getElementById('player');
    if (!player) return;

    if (gameState.isAttacking) {
        if (gameState.towardLeftRight === -1) {
            player.style.backgroundImage = 'url("../../image/movement/attack_left.gif")';
        } else {
            player.style.backgroundImage = 'url("../../image/movement/attack_right.gif")';
        }
        return;
    }

    if (gameState.isMovingLeft > gameState.isMovingRight) {
        player.style.backgroundImage = 'url("../../image/movement/run_left.gif")';
    } else if (gameState.isMovingRight > gameState.isMovingLeft) {
        player.style.backgroundImage = 'url("../../image/movement/run_right.gif")';
    } else {
        if (gameState.towardLeftRight === -1) {
            player.style.backgroundImage = 'url("../../image/movement/stand_left.gif")';
        } else {
            player.style.backgroundImage = 'url("../../image/movement/stand_right.gif")';
        }
    }
}

// 导出函数
window.updatePlayerTexture = updatePlayerTexture;