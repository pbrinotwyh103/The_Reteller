//uiSystem.js
// 更新玩家位置
function updatePlayerPosition() {
    const player = document.getElementById('player');
    const relativeX = (gameState.playerX * gameState.tileSize) - gameState.cameraX;
    const relativeY = (gameState.playerY * gameState.tileSize) - gameState.cameraY;
    
    player.style.left = (relativeX - 60) + 'px';
    player.style.top = (relativeY - 60) + 'px';
}

// 更新摄像机位置
function updateCamera() {
    const targetCameraX = (gameState.playerX * gameState.tileSize) - (gameState.viewportWidth / 2);
    const targetCameraY = (gameState.playerY * gameState.tileSize) - (gameState.viewportHeight / 2);
    
    const mapWidth = gameState.mapData[0].length * gameState.tileSize;
    const mapHeight = gameState.mapData.length * gameState.tileSize;
    
    gameState.cameraX = Math.max(0, Math.min(targetCameraX, mapWidth - gameState.viewportWidth));
    gameState.cameraY = Math.max(0, Math.min(targetCameraY, mapHeight - gameState.viewportHeight));
    
    const mapContainer = document.getElementById('map');
    mapContainer.style.transform = `translate(${-gameState.cameraX}px, ${-gameState.cameraY}px)`;
    
    updatePlayerPosition();

    if (gameState.showingPrompt && gameState.activeButton) {
        const prompt = document.getElementById('interactionPrompt');
        if (prompt) {
            const promptX = (gameState.activeButton.x * gameState.tileSize) - gameState.cameraX + (gameState.tileSize / 2);
            const promptY = (gameState.activeButton.y * gameState.tileSize) - gameState.cameraY - 10;
            prompt.style.left = promptX + 'px';
            prompt.style.top = promptY + 'px';
        }
    }

    gameState.removingBlocks.forEach(block => {
        const progressBar = document.getElementById(`progress-${block.x}-${block.y}`);
        if (progressBar) {
            const barX = (block.x * gameState.tileSize) - gameState.cameraX + 5;
            const barY = (block.y * gameState.tileSize) - gameState.cameraY - 10;
            progressBar.style.left = barX + 'px';
            progressBar.style.top = barY + 'px';
        }
    });
}

// 更新血量条
function updateHealthBar() {
    const healthBar = document.getElementById('health-bar-current');
    const healthText = document.getElementById('health-text');

    if (healthBar && healthText) {
        const currentHealth = Math.max(0, gameState.playerHealth);
        const healthPercentage = (currentHealth / gameState.playerMaxHealth) * 100;
        
        healthBar.style.width = healthPercentage + '%';
        healthText.textContent = `${Math.round(currentHealth)} / ${gameState.playerMaxHealth}`;
    }
}

// 更新传送门状态
function updatePortalStatus() {
    const doors = document.querySelectorAll('.door');
    if (getMonsters().length > 0) {
        doors.forEach(door => door.classList.add('locked'));
    } else {
        doors.forEach(door => door.classList.remove('locked'));
    }
}

// 导出函数
window.updatePlayerPosition = updatePlayerPosition;
window.updateCamera = updateCamera;
window.updateHealthBar = updateHealthBar;
window.updatePortalStatus = updatePortalStatus;