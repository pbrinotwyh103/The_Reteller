class SnowEffect {
  constructor() {
    this.canvas = document.getElementById('snowCanvas');
    this.ctx = this.canvas.getContext('2d');
    this.snowflakes = [];
    
    this.init();
    this.animate();
  }

  init() {
    // 设置canvas尺寸
    this.resize();
    window.addEventListener('resize', () => this.resize());
    
    // 创建雪花
    this.createSnowflakes();
  }

  resize() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  createSnowflakes() {
    const count = Math.min(200, window.innerWidth * 0.3);
    this.snowflakes = [];
    
    for (let i = 0; i < count; i++) {
      this.snowflakes.push({
        x: Math.random() * this.canvas.width,
        y: Math.random() * this.canvas.height,
        radius: Math.random() * 3 + 1,
        speed: Math.random() * 0.1 + 1,
        opacity: Math.random() * 0.5 + 0.3,
        wind: Math.random() * 0.5 - 0.25
      });
    }
  }

  drawSnowflake(snowflake) {
    this.ctx.beginPath();
    this.ctx.arc(snowflake.x, snowflake.y, snowflake.radius, 0, Math.PI * 2);
    this.ctx.fillStyle = `rgba(255, 255, 255, ${snowflake.opacity})`;
    this.ctx.fill();
    this.ctx.closePath();
  }

  updateSnowflake(snowflake) {
    snowflake.y += snowflake.speed;
    snowflake.x += snowflake.wind;
    
    // 如果雪花飘出屏幕，重新生成
    if (snowflake.y > this.canvas.height) {
      snowflake.y = -10;
      snowflake.x = Math.random() * this.canvas.width;
    }
    
    if (snowflake.x > this.canvas.width || snowflake.x < 0) {
      snowflake.x = Math.random() * this.canvas.width;
    }
  }

  animate() {
    requestAnimationFrame(() => this.animate());
    
    // 清空画布
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    
    // 绘制和更新所有雪花
    this.snowflakes.forEach(snowflake => {
      this.drawSnowflake(snowflake);
      this.updateSnowflake(snowflake);
    });
  }
}

// 页面加载后启动
window.addEventListener('load', () => {
  new SnowEffect();
});