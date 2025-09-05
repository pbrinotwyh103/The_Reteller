// 更新交互按钮的显示状态
function updateInteractionButtonDisplay() {
    const mapContainer = document.getElementById('map');
    const mapWidth = gameState.mapData[0].length;
    
    gameState.interactionButtons.forEach(button => {
        const index = button.y * mapWidth + button.x;
        if (index < mapContainer.children.length) {
            const tile = mapContainer.children[index];
            
            // 移除旧的类
            tile.classList.remove('interaction-button', 'interaction-button-interacted');
            
            // 检查按钮是否已被交互
            const buttonKey = `${gameState.cid}-${button.x}-${button.y}`;
            if (gameState.interactedButtons.has(buttonKey)) {
                tile.classList.add('interaction-button-interacted');
            } else {
                tile.classList.add('interaction-button');
            }
        }
    });
}

// 开始移除方块
function startRemovingBlocks(button) {
    // 记录这个按钮已被交互
    const buttonKey = `${gameState.cid}-${button.x}-${button.y}`;
    gameState.interactedButtons.add(buttonKey);
    
    // 更新按钮显示状态
    updateInteractionButtonDisplay();
    
    // 查找与当前按钮关联的可移除方块（这里简化为所有11方块）
    gameState.removableBlocks.forEach((blockState, posKey) => {
        if (!blockState.isRemoving) {
            const [x, y] = posKey.split(',').map(Number);
            gameState.removingBlocks.push({ x, y, progress: 0 });
        }
    });
    
    // 隐藏提示
    hideInteractionPrompt();
}