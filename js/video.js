document.addEventListener('DOMContentLoaded', function() {
  const video = document.getElementById('introVideo');
  const skipButton = document.getElementById('skipButton');
  const soundButton = document.getElementById('soundButton');

  // 初始化设置：确保视频有声音
  video.muted = false;
  video.volume = 0.8;

  // 发送消息到父页面的辅助函数
  function sendToParent(message) {
    try {
      window.parent.postMessage(message, '*');
      console.log('发送消息到父页面:', message);
    } catch (error) {
      console.log('无法发送消息到父页面:', error);
    }
  }

  // 视频开始播放时，暂停父页面背景音乐
  video.addEventListener('play', function() {
    console.log('视频开始播放，暂停父页面背景音乐');
    sendToParent({
      action: 'pause'
    });
  });

  // 视频播放完毕后，恢复父页面背景音乐并从头开始播放
  video.addEventListener('ended', function() {
    console.log('视频播放完毕，恢复父页面背景音乐并从头开始');
    sendToParent({
      action: 'restart'
    });
    // 延迟跳转
    setTimeout(() => {
      window.location.href = '../new_game/switch_levels.html';
    }, 500);
  });

  // 跳过视频时，恢复父页面背景音乐并从头开始播放
  window.skipVideo = function() {
    console.log('用户跳过视频，恢复父页面背景音乐并从头开始');
    video.pause(); // 暂停视频
    sendToParent({
      action: 'restart'
    });
    // 延迟跳转
    setTimeout(() => {
      window.location.href = '../new_game/switch_levels.html';
    }, 500);
  };

  // 切换声音函数
  window.toggleSound = function() {
    if (video.muted) {
      video.muted = false;
      soundButton.textContent = '🔊';
    } else {
      video.muted = true;
      soundButton.textContent = '🔇';
    }
  };

  // 视频加载完成后显示跳过按钮
  video.oncanplay = function() {
    console.log('视频加载完成，显示跳过按钮');
    skipButton.style.display = 'block';
  };

  // 检测视频是否自动播放成功
  const playPromise = video.play();
  if (playPromise !== undefined) {
    playPromise.then(() => {
      // 自动播放成功，显示声音开启状态
      console.log('视频自动播放成功');
      soundButton.textContent = '🔊';
      video.muted = false;
    }).catch(error => {
      // 自动播放失败，显示提示信息
      console.log('视频自动播放失败，需要用户交互:', error);
      soundButton.textContent = '🔇';
      video.muted = true;
      // 尝试在用户交互后暂停父页面音乐
      document.body.addEventListener('click', function() {
        sendToParent({
          action: 'pause'
        });
      }, { once: true });
    });
  }

  // 新增：禁用视频的右键菜单
  video.addEventListener('contextmenu', function(e) {
    e.preventDefault();
  });

  // 新增：禁用画中画功能
  if ('disablePictureInPicture' in video) {
    video.disablePictureInPicture = true;
  }
});