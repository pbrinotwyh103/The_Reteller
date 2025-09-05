let maxUnlockedLevel = 1;
// 新增：文件系统访问变量
let dataDirHandle = null;

// 新增：检查存档状态并更新UI
async function checkSaveFiles() {
  try {
    // 检查所有9个存档
    for (let i = 0; i < 9; i++) {
      const saveIndex = i + 1;
      const timeElement = document.getElementById(`time${saveIndex}`);
      const sceneElement = document.getElementById(`scene${saveIndex}`);
      const imageElement = document.getElementById(`saveImage${saveIndex}`);
      const timeElementS = document.getElementById(`time${saveIndex}s`);
      const sceneElementS = document.getElementById(`scene${saveIndex}s`);
      const imageElementS = document.getElementById(`saveImage${saveIndex}s`);
      
      try {
        // 尝试获取存档文件
        const response = await fetch(`../data/data${saveIndex}.json`);
        
        if (response.ok) {
          const saveData = await response.json();
          
          // 更新存档信息
          const levelName = getLevelName(saveData.maxUnlockedLevel);
          timeElement.textContent = `进度: 第${saveData.maxUnlockedLevel}关`;
          sceneElement.textContent = levelName;
          timeElementS.textContent = `进度: 第${saveData.maxUnlockedLevel}关`;
          sceneElementS.textContent = levelName;
          
          // 设置存档图片
          imageElement.src = `../image/level${saveData.maxUnlockedLevel}.png`;
          imageElement.style.display = 'block';
          imageElementS.src = `../image/level${saveData.maxUnlockedLevel}.png`;
          imageElementS.style.display = 'block';
        } else {
          // 存档不存在，重置为默认状态
          timeElement.textContent = '空存档';
          sceneElement.textContent = '\u00A0';
          timeElementS.textContent = '空存档';
          sceneElementS.textContent = '\u00A0';
          if (imageElement) {
            imageElement.style.display = 'none';
          }
          if (imageElementS) {
            imageElementS.style.display = 'none';
          }
        }
      } catch (error) {
        console.error(`检查存档 ${saveIndex} 失败:`, error);
        // 出错时也重置为默认状态
        timeElement.textContent = '空存档';
        sceneElement.textContent = '\u00A0';
        timeElementS.textContent = '空存档';
        sceneElementS.textContent = '\u00A0';
        if (imageElement) {
          imageElement.style.display = 'none';
        }
        if (imageElementS) {
          imageElementS.style.display = 'none';
        }
      }
    }
  } catch (error) {
    console.error('检查存档文件失败:', error);
  }
}

// 新增：根据关卡编号获取关卡名称
function getLevelName(level) {
  const levelNames = {
    1: '水晶誓约',
    2: '荆棘丛林',
    3: '月圆之夜',
    4: '纸牌迷宫',
    5: '直面自我'
  };
  return levelNames[level] || `第${level}关`;
}

// 开始游戏函数
function startGame(levelId) {
  // 检查是否已解锁
  if (levelId > maxUnlockedLevel) {
    showAlert('该关卡尚未解锁！请先完成前面的关卡。');
    return;
  }
  
  // 这里可以根据不同的关卡打开不同的页面
  window.open(`./level_${levelId}/level_${levelId}.html`, '_self');
}

// 新增：请求文件系统访问权限
async function requestFileSystemAccess() {
  try {
    // 检查浏览器是否支持File System Access API
    if (!('showDirectoryPicker' in window)) {
      throw new Error('浏览器不支持File System Access API');
    }
    
    // 请求用户选择数据目录的权限
    dataDirHandle = await window.showDirectoryPicker({
      id: 'gameDataDirectory',
      mode: 'readwrite',
      startIn: 'documents'
    });
    
    // 验证权限状态
    const permissionStatus = await dataDirHandle.queryPermission();
    if (permissionStatus !== 'granted') {
      const newPermissionStatus = await dataDirHandle.requestPermission();
      if (newPermissionStatus !== 'granted') {
        throw new Error('用户拒绝了文件系统访问权限');
      }
    }
    
    console.log('已获得文件系统访问权限');
    return true;
  } catch (error) {
    console.error('获取文件系统访问权限失败:', error);
    await showAlert('无法获取文件系统访问权限: ' + error.message);
    return false;
  }
}

// 新增：保存游戏功能
async function savearchive(slotIndex){
  try {
    // 如果没有文件系统访问权限，则请求权限
    if (!dataDirHandle) {
      const accessGranted = await requestFileSystemAccess();
      if (!accessGranted) return;
    }
    
    // 获取当前游戏数据
    const response = await fetch('../data/data0.json');
    const gameData = await response.json();
    
    // 创建或获取存档文件
    const fileHandle = await dataDirHandle.getFileHandle(`data${slotIndex + 1}.json`, { create: true });
    
    // 创建可写流并写入数据
    const writable = await fileHandle.createWritable();
    await writable.write(JSON.stringify(gameData, null, 2));
    await writable.close();
    
    // 新增：保存成功后更新UI
    await showAlert(`游戏已成功保存到存档 ${slotIndex + 1}`);
    checkSaveFiles(); // 更新存档界面显示
  } catch (error) {
    console.error('保存游戏失败:', error);
    await showAlert('保存游戏失败: ' + error.message);
  }
}

// 新增：加载游戏功能
async function loadarchive(slotIndex) {
  try {
    // 如果没有文件系统访问权限，则请求权限
    if (!dataDirHandle) {
      const accessGranted = await requestFileSystemAccess();
      if (!accessGranted) return;
    }
    
    // 获取存档文件
    const fileHandle = await dataDirHandle.getFileHandle(`data${slotIndex + 1}.json`);
    const file = await fileHandle.getFile();
    const gameData = await file.text();
    
    // 创建或获取data0.json文件
    const data0Handle = await dataDirHandle.getFileHandle('data0.json', { create: true });
    
    // 将存档数据写入data0.json
    const writable = await data0Handle.createWritable();
    await writable.write(gameData);
    await writable.close();
    
    // 重新加载页面
    await showAlert(`存档 ${slotIndex + 1} 加载成功，页面即将刷新`, '加载成功');
    checkSaveFiles(); // 新增：更新存档界面显示
    window.location.reload();
  } catch (error) {
    console.error('加载游戏失败:', error);
    await showAlert('加载游戏失败: ' + error.message);
  }
}

document.addEventListener('DOMContentLoaded', function() {
  // 先获取游戏进度数据
  fetch('../data/data0.json')
    .then(response => response.json())
    .then(data => {
      // 从JSON获取当前解锁的最高关卡
      maxUnlockedLevel = data.maxUnlockedLevel;
      
      // 更新UI以反映解锁状态
      updateLevelUnlockStatus();
      
      // 初始化轮播组件
      initCarousel();
    })
    .catch(error => {
      console.error('Error loading level ', error);
      // 如果无法加载数据，仍然初始化轮播组件
      initCarousel();
    });
  
  function initCarousel() {
    const levelContainer = document.querySelector('.level-container');
    const levels = document.querySelectorAll('.level');
    const arrows = document.querySelectorAll('.arrow');
    let currentLevel = 1;
    const totalLevels = levels.length;
    
    // 更新箭头显示状态
    function updateArrows() {
      arrows[0].classList.toggle('hidden', currentLevel === 1);
      arrows[1].classList.toggle('hidden', currentLevel === totalLevels);
    }
    
    // 更新关卡偏移状态和交互性
    function updateLevelOffsets() {
      levels.forEach((level, index) => {
        const levelNum = index + 1;
        level.classList.remove('left-offset', 'right-offset', 'active');
        
        if (levelNum < currentLevel) {
          // 当前关卡左侧的关卡左偏
          level.classList.add('left-offset');
          // 禁用交互
          level.style.pointerEvents = 'none';
        } else if (levelNum > currentLevel) {
          // 当前关卡右侧的关卡右偏
          level.classList.add('right-offset');
          // 禁用交互
          level.style.pointerEvents = 'none';
        } else {
          // 当前关卡
          level.classList.add('active');
          // 启用交互
          level.style.pointerEvents = 'auto';
        }
      });
    }
    
    // 切换关卡
    function goToLevel(level) {
      // 检查是否已解锁
      if (level > maxUnlockedLevel) {
        showAlert('该关卡尚未解锁！请先完成前面的关卡。');
        return;
      }
      
      currentLevel = level;
      levelContainer.style.transform = `translateX(-${(level - 1) * 100}%)`;
      updateArrows();
      updateLevelOffsets();
    }
    
    // 左箭头点击事件
    arrows[0].addEventListener('click', () => {
      if (currentLevel > 1) {
        goToLevel(currentLevel - 1);
      }
    });
    
    // 右箭头点击事件
    arrows[1].addEventListener('click', () => {
      if (currentLevel < totalLevels) {
        goToLevel(currentLevel + 1);
      }
    });
    
    // 初始化箭头状态和关卡偏移
    updateArrows();
    updateLevelOffsets();
  }
  
  // 更新关卡解锁状态
  function updateLevelUnlockStatus() {
    const levels = document.querySelectorAll('.level');
    
    levels.forEach(level => {
      const levelNum = parseInt(level.getAttribute('data-level'));
      if (levelNum > maxUnlockedLevel) {
        // 添加锁定提示
        const lockMessage = document.createElement('div');
        lockMessage.className = 'locked-message';
        lockMessage.textContent = '关卡未解锁';
        level.appendChild(lockMessage);
        
        // 禁用开始按钮
        const startBtn = level.querySelector('.start-btn');
        startBtn.disabled = true;
        startBtn.textContent = '未解锁';
        startBtn.style.background = 'linear-gradient(45deg, #718096, #4a5568)';
        startBtn.style.cursor = 'not-allowed';
      }
    });
  }

  // 新增菜单功能
  const menuIcon = document.getElementById('menuIcon');
  const menuPanel = document.getElementById('menuPanel');
  const menuOverlay = document.getElementById('menuOverlay');
  const returnGame = document.getElementById('returnGame');
  const loadGame = document.getElementById('loadGame');
  const saveGame = document.getElementById('saveGame');
  const loadContainer = document.getElementById('loadContainer');
  const saveContainer = document.getElementById("saveContainer");
  
  // 设置功能
  const settingsMenu = document.getElementById('settingsMenu');
  const settingsContainer = document.getElementById('settingsContainer');
  const settingsVolumeSlider = document.getElementById('settingsVolumeSlider');
  const settingsVolumeValue = document.getElementById('settingsVolumeValue');
  
  // 打开菜单
  menuIcon.addEventListener('click', function() {
    menuPanel.classList.add('open');
    menuOverlay.classList.add('active');
    menuIcon.classList.add('hidden'); // 隐藏菜单按钮
  });
  
  // 关闭菜单
  function closeMenu() {
    menuPanel.classList.remove('open');
    menuOverlay.classList.remove('active');
    menuIcon.classList.remove('hidden'); // 显示菜单按钮
    loadContainer.classList.remove('active'); // 同时关闭存档界面
    saveContainer.classList.remove('active');
    settingsContainer.classList.remove('active'); // 关闭设置界面
  }
  
  // 返回游戏按钮
  returnGame.addEventListener('click', function(e) {
    e.preventDefault();
    closeMenu();
  });
  
  // 加载游戏按钮
  loadGame.addEventListener('click', function(e) {
    e.preventDefault();
    loadContainer.classList.add('active'); // 显示存档界面
    saveContainer.classList.remove('active');
    settingsContainer.classList.remove('active'); // 关闭设置界面
    checkSaveFiles(); // 新增：检查并更新存档状态
  });
  
  saveGame.addEventListener('click', function(e){
    e.preventDefault();
    loadContainer.classList.remove('active'); 
    saveContainer.classList.add('active'); // 显示存档界面
    settingsContainer.classList.remove('active'); // 关闭设置界面
    checkSaveFiles(); // 新增：检查并更新存档状态
  });

  // 打开设置界面
  if (settingsMenu) {
    settingsMenu.addEventListener('click', function(e) {
      e.preventDefault();
      settingsContainer.classList.add('active');
      saveContainer.classList.remove('active');
      loadContainer.classList.remove('active');
      
      // 同步音量值
      try {
        window.parent.postMessage({
          action: 'getVolume'
        }, '*');
      } catch (error) {
        console.log('无法获取音量信息:', error);
      }
    });
  }

  // 音量控制 - 使用正确的元素ID（与HTML中一致）
  const volumeSlider = document.getElementById('volumeSlider');
  const volumeValue = document.getElementById('volumeValue');

  if (volumeSlider) {
    volumeSlider.addEventListener('input', function() {
      const volume = this.value;
      if (volumeValue) {
        volumeValue.textContent = volume + '%';
      }
      
      // 向父页面发送音量设置消息
      try {
        window.parent.postMessage({
          action: 'setVolume',
          volume: volume / 100
        }, '*');
      } catch (error) {
        console.log('无法设置音量:', error);
      }
    });
  }

  // 监听来自父页面的音量信息
  window.addEventListener('message', function(event) {
    if (event.data.action === 'currentVolume') {
      const volume = Math.round(event.data.volume * 100);
      if (volumeSlider) {
        volumeSlider.value = volume;
      }
      if (volumeValue) {
        volumeValue.textContent = volume + '%';
      }
    }
  });

  // 点击遮罩层不关闭菜单（根据要求只能通过返回游戏按钮关闭）
  menuOverlay.addEventListener('click', function(e) {
    e.stopPropagation();
  });
});