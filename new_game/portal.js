// --- 新增功能 ---
// 新增：创建传送门
function createPortal() {
    portal = document.createElement('div');
    portal.style.position = 'absolute';
    const portalWidth = 100; // 传送门宽度
    const portalHeight = 120; // 传送门高度
    portal.style.width = portalWidth + 'px';
    portal.style.height = portalHeight + 'px';
    portal.style.backgroundImage = "url('../image/portal.jpg')";
    portal.style.backgroundSize = 'contain';
    portal.style.backgroundRepeat = 'no-repeat';

    // --- 修改：计算传送门位置 ---
    const portalLeft = (gameArea.clientWidth / 1) - (portalWidth / 2);
    portal.style.left = portalLeft + 'px';
    portal.style.bottom = groundBottom + 'px'; // 将传送门放在地面上
    // --- 结束修改 ---

    gameArea.appendChild(portal);
}

// 新增：检测与传送门的接触
function checkForPortalContact() {
    if (!portal) return; // 如果传送门不存在，则不执行

    const portalLeft = parseFloat(portal.style.left);
    const portalBottom = parseFloat(portal.style.bottom);
    const portalWidth = 100;
    const portalHeight = 120;

    const characterWidth = 80;
    const characterHeight = 100;

    // 简单的矩形碰撞检测
    if (
        characterLeft < portalLeft + portalWidth &&
        characterLeft + characterWidth > portalLeft &&
        characterBottom < portalBottom + portalHeight &&
        characterBottom + characterHeight > portalBottom
    ) {
        window.location.href = './switch_levels.html'; // 跳转到新页面
    }
}
// --- 结束 ---