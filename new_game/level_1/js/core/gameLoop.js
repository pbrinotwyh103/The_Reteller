//gameLoop.js
// 游戏循环
function gameLoop() {
    moveCharacter();
    updatePlayerJumpAndFall();
    updateMonsters();
    updatePlayerTexture();
    updateHealthBar();
    updatePortalStatus();
    updateFakeWallDisplay();
    
    const nearButton = checkNearInteractionButton();
    if (nearButton) {
        const buttonKey = `${gameState.cid}-${nearButton.x}-${nearButton.y}`;
        if (!gameState.interactedButtons.has(buttonKey)) {
            showInteractionPrompt(nearButton);
        }
    } else {
        hideInteractionPrompt();
    }

    updateRemovingBlocks();
    renderMonsters();
    updateSkills();
    
    requestAnimationFrame(gameLoop);
}

// 导出函数
window.gameLoop = gameLoop;