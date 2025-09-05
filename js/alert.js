function showAlert(message, title = "提示") {
  const alertBox = document.getElementById('customAlert');
  const titleEl = document.getElementById('alertTitle');
  const messageEl = document.getElementById('alertMessage');
  const button = document.getElementById('alertButton');

  titleEl.textContent = title;
  messageEl.textContent = message;

  alertBox.classList.add('active');

  // 返回Promise，只有点击确定按钮才会resolve
  return new Promise((resolve) => {
    const handleClick = () => {
      alertBox.classList.remove('active');
      button.removeEventListener('click', handleClick);
      resolve();
    };

    button.addEventListener('click', handleClick);

    // 阻止点击背景关闭，必须点击确定按钮
    alertBox.addEventListener('click', (e) => {
      if (e.target === alertBox) {
        e.stopPropagation();
      }
    });
  });
}