var usr = localStorage.getItem('Hound_' + "CurrentPlayer");
if(!('Hound_' + usr + '_archive_pointer' in localStorage)) localStorage.setItem('Hound_' + usr + '_archive_pointer', 0);

function newgame(){
  localStorage.setItem('Hound_' + usr + '_loadnum', -1);
  window.open("../new_game/introduction.html", "_self");
}

function archive(){
  window.open("../archive/archive.html","_self");
}

function achievement(){
  window.open("../achievement/achievement.html","_self");
}

function about(){
  window.open("../About_Us/aboutus.html","_blank");
}

function home(){
  window.open("../home/home.html","_self");
}

function setting(){
  window.open("../set/set.html","_self");
}


// 等待页面加载完成
document.addEventListener('DOMContentLoaded', function() {
    // 获取音效元素
    const hoverSound = document.getElementById('hoverSound');

    // 检查音频元素是否存在
    if (!hoverSound) {
        console.log('音频元素未找到');
        return;
    }

    // 获取所有菜单按钮
    const buttons = document.querySelectorAll('.menu-buttons input[type="button"]');

    // 音频解锁状态
    let audioUnlocked = false;

    // 解锁音频的函数
    function unlockAudio() {
        if (!audioUnlocked) {
            audioUnlocked = true;
            // 静音播放来解锁音频
            const tempSound = document.createElement('audio');
            tempSound.src = hoverSound.src;
            tempSound.volume = 0;
            tempSound.play().then(() => {
                tempSound.pause();
            }).catch(() => {});
        }
    }

    // 页面加载完成后立即尝试解锁
    setTimeout(unlockAudio, 100);

    // 用户交互时解锁
    document.body.addEventListener('mousedown', unlockAudio, {once: true});
    document.body.addEventListener('keydown', unlockAudio, {once: true});
    document.body.addEventListener('touchstart', unlockAudio, {once: true});

    // 给每个按钮添加事件监听器
    buttons.forEach(button => {
        // 悬停播放音效
        button.addEventListener('mouseenter', function() {
            if (hoverSound) {
                hoverSound.currentTime = 0;
                hoverSound.play().catch(e => {
                    console.log("Hover音效播放需要用户交互解锁");
                });
            }
        });
    });

    console.log('音效系统已初始化，找到按钮数量:', buttons.length);
});