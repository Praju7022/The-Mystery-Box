/**
 * THE MYSTERY BOX CHALLENGE - 2D Game World & Engine
 * Features:
 * - Parallax mountains, hills, and drifting cloud layers
 * - Cascading waterfall animation with water droplets, mist, and river foam
 * - The Golden Mystery Box: Idle glow, opening/closing animation, radiating golden rays, and bursts of sparkles
 * - Red, Blue, and Green Mystery Balls with realistic gravity, bounce restitution, squash-and-stretch, and rolling
 * - Wind-swaying grass fringe, flowers, floating 3D coins, and twinkling stars
 */

// ============================================================================
// 1. PHYSICS BALL CLASS (Red, Blue, Green Mystery Balls)
// ============================================================================
class PhysicsBall {
  constructor(x, y, vx, vy, colorType = 'red') {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.radius = 16;
    this.colorType = colorType; // 'red', 'blue', or 'green'

    // Physics parameters
    this.gravity = 1100;
    this.restitution = 0.74; // Bounciness
    this.friction = 0.985;   // Roll & air resistance
    this.isResting = false;
    this.rot = Math.random() * Math.PI * 2;

    // Squash & Stretch
    this.squashX = 1.0;
    this.squashY = 1.0;

    // Visual Palette & Glow settings
    this.setupVisuals();
  }

  setupVisuals() {
    if (this.colorType === 'red') {
      this.glow = 'rgba(255, 23, 68, 0.65)';
      this.colorLight = '#ff8a80';
      this.colorMain = '#ff1744';
      this.colorDark = '#b71c1c';
      this.colorBorder = '#880e4f';
    } else if (this.colorType === 'blue') {
      this.glow = 'rgba(41, 121, 255, 0.65)';
      this.colorLight = '#82b1ff';
      this.colorMain = '#2979ff';
      this.colorDark = '#1565c0';
      this.colorBorder = '#0d47a1';
    } else { // green
      this.glow = 'rgba(0, 230, 118, 0.65)';
      this.colorLight = '#b9f6ca';
      this.colorMain = '#00e676';
      this.colorDark = '#00c853';
      this.colorBorder = '#1b5e20';
    }
  }

  update(dt, platforms = []) {
    // Apply gravity
    this.vy += this.gravity * dt;
    if (this.vy > 850) this.vy = 850;

    // Apply friction to horizontal velocity
    this.vx *= Math.pow(this.friction, dt * 60);

    // Update position
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Roll rotation based on horizontal movement
    this.rot += (this.vx * dt) / this.radius;

    // Recover squash & stretch
    this.squashX += (1.0 - this.squashX) * Math.min(1, 15 * dt);
    this.squashY += (1.0 - this.squashY) * Math.min(1, 15 * dt);

    // Platform & Ground Collision
    const ballBottom = this.y + this.radius;
    const prevBottom = ballBottom - (this.vy * dt);

    for (const plat of platforms) {
      if (this.x + this.radius * 0.7 > plat.x && this.x - this.radius * 0.7 < plat.x + plat.w) {
        // Hitting top of platform
        if (this.vy >= 0 && prevBottom <= plat.y + 14 && ballBottom >= plat.y) {
          this.y = plat.y - this.radius;

          const impactSpeed = Math.abs(this.vy);
          if (impactSpeed > 45) {
            this.vy = -this.vy * this.restitution;
            // Squash on impact
            const deform = Math.min(0.45, impactSpeed * 0.0008);
            this.squashX = 1.0 + deform * 0.9;
            this.squashY = 1.0 - deform;

            // Audio bounce
            if (window.gameAudio && impactSpeed > 60) {
              window.gameAudio.playBallBounce(this.colorType, impactSpeed);
            }
          } else {
            this.vy = 0;
            this.isResting = true;
          }

          // Rolling friction on contact
          this.vx *= 0.96;
          break;
        }
      }
    }

    // Left and Right Screen Wall Collisions
    if (this.x - this.radius < 15) {
      this.x = 15 + this.radius;
      this.vx = -this.vx * this.restitution;
      this.squashX = 0.75;
      this.squashY = 1.25;
    } else if (this.x + this.radius > 1280 - 15) {
      this.x = 1280 - 15 - this.radius;
      this.vx = -this.vx * this.restitution;
      this.squashX = 0.75;
      this.squashY = 1.25;
    }

    // Bottom safety reset
    if (this.y > 670) {
      this.y = 440;
      this.x = 640 + (Math.random() - 0.5) * 80;
      this.vy = -300;
      this.vx = (Math.random() - 0.5) * 200;
    }
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);

    // 1. Ball Ground Shadow
    ctx.save();
    const shadowAlpha = Math.max(0.1, 0.45 - (this.vy > 0 ? 0 : 0.05));
    ctx.fillStyle = `rgba(14, 25, 18, ${shadowAlpha})`;
    ctx.beginPath();
    ctx.ellipse(0, this.radius + 3, this.radius * 0.9 * this.squashX, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Apply Squash & Stretch and Rolling Rotation
    ctx.scale(this.squashX, this.squashY);

    // 2. Glowing Radial Aura
    const glowGrad = ctx.createRadialGradient(0, 0, this.radius * 0.6, 0, 0, this.radius * 2.2);
    glowGrad.addColorStop(0, this.glow);
    glowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glowGrad;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius * 2.2, 0, Math.PI * 2);
    ctx.fill();

    // 3. Spherical 3D Shading
    ctx.rotate(this.rot);
    const sphereGrad = ctx.createRadialGradient(
      -this.radius * 0.35, -this.radius * 0.35, 2,
      0, 0, this.radius
    );
    sphereGrad.addColorStop(0, '#ffffff');
    sphereGrad.addColorStop(0.2, this.colorLight);
    sphereGrad.addColorStop(0.65, this.colorMain);
    sphereGrad.addColorStop(1, this.colorDark);

    ctx.fillStyle = sphereGrad;
    ctx.strokeStyle = this.colorBorder;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Ball Decorative Star Emblem on Surface (shows rolling)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.beginPath();
    const r = this.radius * 0.42;
    for (let i = 0; i < 5; i++) {
      const a = (i * 4 * Math.PI) / 5 - Math.PI / 2;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();

    // Specular Highlight Glint
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.arc(-this.radius * 0.35, -this.radius * 0.35, this.radius * 0.22, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}

// ============================================================================
// 2. MAIN GAME WORLD & ENGINE
// ============================================================================
class GameWorld {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas.getContext('2d');

    // Virtual resolution (16:9 widescreen cartoon adventure)
    this.width = 1280;
    this.height = 720;
    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;

    // Game loop state
    this.isRunning = false;
    this.isPaused = false;
    this.lastTime = 0;
    this.worldTime = 0;

    // Camera & Parallax
    this.cameraX = 0;
    this.targetCameraX = 0;

    // World Elements & Platforms
    this.platforms = [
      // Left starting ground platform (where Leo stands)
      { id: 'ground-left', x: 0, y: 550, w: 420, h: 170, color: '#4caf50' },
      // Center raised island pedestal for the Giant Mystery Box
      { id: 'pedestal-center', x: 440, y: 470, w: 400, h: 250, color: '#4caf50' },
      // Right scenic platform with trees & collectibles
      { id: 'ground-right', x: 860, y: 540, w: 420, h: 180, color: '#4caf50' },
      // Small floating stepping-stone platforms
      { id: 'step-1', x: 380, y: 480, w: 90, h: 30, color: '#81c784' },
      { id: 'step-2', x: 810, y: 480, w: 90, h: 30, color: '#81c784' }
    ];

    // The Golden Mystery Box
    this.chest = {
      x: 640 - 80,
      y: 350,
      w: 160,
      h: 125,
      state: 'closed', // 'closed', 'opening', 'open', 'closing'
      lidAngle: 0,     // 0 = closed, ~1.28 = wide open
      targetLidAngle: 0,
      openProgress: 0,
      rayIntensity: 0,
      rayRotation: 0,
      hovered: false,
      sparkles: [],
      lightRays: this.createLightRays(14)
    };

    // Physics Mystery Balls (Red, Blue, Green)
    this.balls = [];
    // Default initial inventory: 3 Red, 2 Blue, 1 Green
    this.inventory = { red: 3, blue: 2, green: 1 };

    // Decorative Clouds
    this.clouds = [
      { x: 100, y: 80, w: 180, h: 65, speed: 10, layer: 0.1 },
      { x: 460, y: 130, w: 220, h: 75, speed: 16, layer: 0.18 },
      { x: 850, y: 70, w: 160, h: 60, speed: 12, layer: 0.1 },
      { x: 1150, y: 150, w: 200, h: 70, speed: 18, layer: 0.18 }
    ];

    // Decorative Floating Coins
    this.coins = [
      { x: 260, y: 430, radius: 18, spin: 0 },
      { x: 420, y: 390, radius: 18, spin: 1.2 },
      { x: 855, y: 390, radius: 18, spin: 2.4 },
      { x: 1020, y: 420, radius: 18, spin: 0.8 }
    ];

    // Decorative Floating Stars
    this.stars = [
      { x: 640, y: 210, size: 28, rot: 0, bobPhase: 0 },
      { x: 500, y: 270, size: 22, rot: 1, bobPhase: 1.5 },
      { x: 780, y: 270, size: 22, rot: 2, bobPhase: 3.1 },
      { x: 1140, y: 330, size: 24, rot: 0.5, bobPhase: 2.2 }
    ];

    // Waterfall Mist / Water Stream Particles
    this.waterParticles = [];
    for (let i = 0; i < 45; i++) {
      this.waterParticles.push({
        x: 185 + Math.random() * 32,
        y: 280 + Math.random() * 260,
        vy: 220 + Math.random() * 160,
        vx: (Math.random() - 0.5) * 12,
        length: 9 + Math.random() * 15,
        alpha: 0.4 + Math.random() * 0.55
      });
    }

    // Waterfall Splash Droplets & Rising Mist
    this.waterMist = [];
    for (let i = 0; i < 22; i++) {
      this.waterMist.push({
        x: 180 + Math.random() * 45,
        y: 590 + Math.random() * 10,
        vx: (Math.random() - 0.5) * 35,
        vy: -Math.random() * 60 - 20,
        radius: 2 + Math.random() * 4.5,
        alpha: 0.6 + Math.random() * 0.35,
        life: 0.6 + Math.random() * 0.6
      });
    }

    // Atmospheric Forest Floating Sparkles / Spores
    this.forestPollen = [];
    for (let i = 0; i < 35; i++) {
      this.forestPollen.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        vx: (Math.random() - 0.5) * 20,
        vy: -Math.random() * 15 - 5,
        radius: 1.5 + Math.random() * 2.5,
        alpha: 0.3 + Math.random() * 0.6,
        phase: Math.random() * Math.PI * 2
      });
    }

    // Flowers details on platforms
    this.flowers = [
      { x: 80, y: 550, color: '#e91e63', stem: 8 },
      { x: 130, y: 550, color: '#ffeb3b', stem: 11 },
      { x: 160, y: 550, color: '#ff9800', stem: 7 },
      { x: 310, y: 550, color: '#9c27b0', stem: 10 },
      { x: 350, y: 550, color: '#00e676', stem: 9 },
      // Pedestal flowers
      { x: 460, y: 470, color: '#ffeb3b', stem: 10 },
      { x: 490, y: 470, color: '#e91e63', stem: 12 },
      { x: 790, y: 470, color: '#29b6f6', stem: 9 },
      { x: 820, y: 470, color: '#ff9800', stem: 11 },
      // Right platform flowers
      { x: 920, y: 540, color: '#e91e63', stem: 10 },
      { x: 970, y: 540, color: '#ffeb3b', stem: 12 },
      { x: 1160, y: 540, color: '#9c27b0', stem: 9 }
    ];

    // Rocks on platforms
    this.rocks = [
      { x: 45, y: 550, rx: 14, ry: 9, color: '#78909c' },
      { x: 380, y: 550, rx: 10, ry: 7, color: '#607d8b' },
      { x: 450, y: 470, rx: 16, ry: 10, color: '#78909c' },
      { x: 830, y: 470, rx: 12, ry: 8, color: '#607d8b' },
      { x: 900, y: 540, rx: 18, ry: 11, color: '#78909c' }
    ];

    // Player instance (Positioned near the treasure chest on the center pedestal)
    this.player = new Player(485, 376);

    // Resize and input setup
    this.handleResize = this.handleResize.bind(this);
    window.addEventListener('resize', this.handleResize);
    this.handleResize();

    this.bindMouseEvents();
    this.bindKeyShortcuts();
  }

  createLightRays(count) {
    const rays = [];
    for (let i = 0; i < count; i++) {
      rays.push({
        angle: (i / count) * Math.PI - Math.PI,
        width: 0.1 + Math.random() * 0.12,
        length: 260 + Math.random() * 120,
        speed: (Math.random() - 0.5) * 0.4
      });
    }
    return rays;
  }

  initDefaultBalls() {
    // Start with three representative balls on the stage
    this.balls = [
      new PhysicsBall(480, 440, 40, -180, 'red'),
      new PhysicsBall(740, 440, -60, -220, 'blue'),
      new PhysicsBall(960, 510, 80, -150, 'green')
    ];
  }

  handleResize() {
    const dpr = window.devicePixelRatio || 1;
    const windowW = window.innerWidth;
    const windowH = window.innerHeight;

    this.canvas.width = windowW * dpr;
    this.canvas.height = windowH * dpr;

    const scaleX = windowW / this.width;
    const scaleY = windowH / this.height;
    this.scale = Math.max(scaleX, scaleY);

    this.offsetX = (windowW - this.width * this.scale) / 2;
    this.offsetY = (windowH - this.height * this.scale) / 2;

    this.dpr = dpr;
  }

  bindMouseEvents() {
    this.canvas.addEventListener('mousemove', (e) => {
      const mouse = this.screenToWorld(e.clientX, e.clientY);
      const inChest = mouse.x >= this.chest.x - 10 && mouse.x <= this.chest.x + this.chest.w + 10 &&
                      mouse.y >= this.chest.y - 40 && mouse.y <= this.chest.y + this.chest.h + 20;
      this.chest.hovered = inChest;
      this.canvas.style.cursor = inChest ? 'pointer' : 'default';
    });

    this.canvas.addEventListener('click', (e) => {
      const mouse = this.screenToWorld(e.clientX, e.clientY);
      const inChest = mouse.x >= this.chest.x - 10 && mouse.x <= this.chest.x + this.chest.w + 10 &&
                      mouse.y >= this.chest.y - 40 && mouse.y <= this.chest.y + this.chest.h + 20;
      if (inChest) {
        if (window.gameUI && window.gameUI.currentLevel === 2) {
          window.gameUI.handleDraw();
        } else if (!window.gameUI || window.gameUI.currentLevel === 1) {
          this.toggleChest();
        }
      } else {
        // Spawn a ball wherever clicked for interactive play!
        const colors = ['red', 'blue', 'green'];
        const chosen = colors[Math.floor(Math.random() * colors.length)];
        this.balls.push(new PhysicsBall(
          mouse.x,
          mouse.y,
          (Math.random() - 0.5) * 220,
          -120 - Math.random() * 150,
          chosen
        ));
      }
    });
  }

  bindKeyShortcuts() {
    window.addEventListener('keydown', (e) => {
      if (['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;
      if (e.code === 'KeyB') {
        this.toggleChest();
      }
    });
  }

  screenToWorld(clientX, clientY) {
    return {
      x: (clientX - this.offsetX) / this.scale,
      y: (clientY - this.offsetY) / this.scale
    };
  }

  toggleChest() {
    if (this.chest.state === 'closed' || this.chest.state === 'closing') {
      this.openChest();
    } else {
      this.closeChest();
    }
  }

  openChest() {
    this.chest.state = 'opening';
    this.chest.targetLidAngle = 1.28; // Open angle

    // Magical Opening Sound
    if (window.gameAudio) {
      window.gameAudio.playChestOpen();
    }

    // Sparkle Burst
    for (let i = 0; i < 30; i++) {
      this.chest.sparkles.push({
        x: this.chest.x + this.chest.w / 2,
        y: this.chest.y + 40,
        vx: (Math.random() - 0.5) * 320,
        vy: -Math.random() * 320 - 80,
        size: 7 + Math.random() * 13,
        color: ['#ffeb3b', '#00e5ff', '#ffd54f', '#ffffff', '#ff4081'][Math.floor(Math.random() * 5)],
        life: 0.9 + Math.random() * 0.5
      });
    }

    // Launch exact Level 1 Inventory balls: 3 Red, 2 Blue, 1 Green (Total: 6)
    const level1Spawn = ['red', 'red', 'red', 'blue', 'blue', 'green'];
    this.balls = []; // Reset for clean inventory inspection
    level1Spawn.forEach((col, idx) => {
      setTimeout(() => {
        const xSpread = [-120, -50, 40, -90, 80, 10][idx];
        const ball = new PhysicsBall(
          this.chest.x + this.chest.w / 2,
          this.chest.y + 35,
          xSpread + (Math.random() - 0.5) * 40,
          -340 - Math.random() * 180,
          col
        );
        this.balls.push(ball);
        if (window.gameAudio) {
          window.gameAudio.playBallBounce(col, 280);
        }
      }, idx * 110);
    });

    if (window.gameUI) {
      window.gameUI.onChestOpened();
    }
  }

  // Level 2: Animate a single fair-drawn ball emerging dramatically from the chest
  spawnDrawnBall(color, onComplete) {
    this.chest.state = 'opening';
    this.chest.targetLidAngle = 1.28;

    if (window.gameAudio) {
      window.gameAudio.playChestOpen();
    }

    // Sparkle burst
    for (let i = 0; i < 25; i++) {
      this.chest.sparkles.push({
        x: this.chest.x + this.chest.w / 2,
        y: this.chest.y + 35,
        vx: (Math.random() - 0.5) * 280,
        vy: -Math.random() * 280 - 60,
        size: 7 + Math.random() * 12,
        color: ['#ffeb3b', '#00e5ff', '#ffd54f', '#ffffff', '#ff4081'][Math.floor(Math.random() * 5)],
        life: 0.9 + Math.random() * 0.4
      });
    }

    // High arcing drawn ball
    const drawnBall = new PhysicsBall(
      this.chest.x + this.chest.w / 2,
      this.chest.y + 25,
      (Math.random() - 0.5) * 70,
      -520,
      color
    );
    this.balls.push(drawnBall);

    if (onComplete) {
      setTimeout(onComplete, 650);
    }
  }

  // Level 3: Animate ball(s) being drawn and removed without replacement
  animateBallRemoval(colors, onComplete) {
    if (!colors) {
      if (onComplete) onComplete();
      return;
    }
    const colorList = Array.isArray(colors) ? colors : [colors];

    this.chest.state = 'opening';
    this.chest.targetLidAngle = 1.28;

    if (window.gameAudio) {
      window.gameAudio.playChestOpen();
    }

    // Sparkle burst from chest
    for (let i = 0; i < 30; i++) {
      this.chest.sparkles.push({
        x: this.chest.x + this.chest.w / 2,
        y: this.chest.y + 35,
        vx: (Math.random() - 0.5) * 300,
        vy: -Math.random() * 260 - 80,
        size: 7 + Math.random() * 12,
        color: ['#ffeb3b', '#e1bee7', '#ab47bc', '#ffffff', '#ffd54f'][Math.floor(Math.random() * 5)],
        life: 0.9 + Math.random() * 0.5
      });
    }

    // Launch each removed ball towards the left/tray with distinctive arc
    colorList.forEach((col, idx) => {
      setTimeout(() => {
        const removedBall = new PhysicsBall(
          this.chest.x + this.chest.w / 2,
          this.chest.y + 25,
          -200 - idx * 40 + (Math.random() - 0.5) * 30, // Arcs towards left
          -480 - idx * 30,
          col
        );
        this.balls.push(removedBall);

        if (window.gameAudio) {
          window.gameAudio.playBallBounce(col, 260);
        }
      }, idx * 150);
    });

    if (onComplete) {
      setTimeout(onComplete, colorList.length * 150 + 550);
    }
  }

  // Visual refresh for Level 3 remaining balls on platform
  refreshRemainingBallsVisual(remainingInventory) {
    this.balls = [];
    let idx = 0;
    const xOffsets = [-70, -35, 0, 35, 70, 105];
    for (const [col, count] of Object.entries(remainingInventory)) {
      for (let i = 0; i < count; i++) {
        const xPos = this.chest.x + this.chest.w / 2 + (xOffsets[idx % xOffsets.length] || 0);
        const ball = new PhysicsBall(xPos, 440, 0, 0, col);
        ball.isResting = true;
        this.balls.push(ball);
        idx++;
      }
    }
  }

  closeChest() {
    this.chest.state = 'closing';
    this.chest.targetLidAngle = 0; // Shut angle

    if (window.gameAudio) {
      window.gameAudio.playChestClose();
    }

    // Rim dust impact
    for (let i = 0; i < 12; i++) {
      this.chest.sparkles.push({
        x: this.chest.x + 10 + Math.random() * (this.chest.w - 20),
        y: this.chest.y + 55,
        vx: (Math.random() - 0.5) * 140,
        vy: -Math.random() * 60 - 20,
        size: 4 + Math.random() * 6,
        color: '#ffecb3',
        life: 0.4 + Math.random() * 0.3
      });
    }
  }

  start() {
    this.isRunning = true;
    this.isPaused = false;
    this.lastTime = performance.now();
    requestAnimationFrame((t) => this.loop(t));
  }

  pause() {
    this.isPaused = true;
  }

  resume() {
    this.isPaused = false;
    this.lastTime = performance.now();
    requestAnimationFrame((t) => this.loop(t));
  }

  resetScene() {
    this.player.reset();
    this.player.x = 485;
    this.player.y = 376;
    this.balls = [];
    this.chest.state = 'closed';
    this.chest.lidAngle = 0;
    this.chest.targetLidAngle = 0;
    this.chest.rayIntensity = 0;
    if (this.coins) {
      for (const coin of this.coins) {
        coin.collected = false;
      }
    }
  }

  loop(currentTime) {
    if (!this.isRunning) return;

    const dt = Math.min((currentTime - this.lastTime) / 1000, 0.05);
    this.lastTime = currentTime;

    if (!this.isPaused) {
      this.update(dt);
    }

    this.render();

    if (!this.isPaused) {
      requestAnimationFrame((t) => this.loop(t));
    }
  }

  update(dt) {
    this.worldTime += dt;

    // 1. Smooth Camera Tracking for Parallax (focusing around Leo)
    this.targetCameraX = (this.player.x - 640) * 0.16;
    this.cameraX += (this.targetCameraX - this.cameraX) * Math.min(1, 6 * dt);

    // Auto-trigger chest opening when player approaches chest (< 115px) in Level 1
    const chestCenterX = this.chest.x + this.chest.w / 2;
    const playerCenterX = this.player.x + this.player.width / 2;
    const isLevel1 = (!window.gameUI || window.gameUI.currentLevel === 1);
    if (isLevel1 && Math.abs(playerCenterX - chestCenterX) < 115 && this.chest.state === 'closed') {
      this.openChest();
    }

    // 2. Update Clouds (Multi-layer parallax drifting)
    for (const cloud of this.clouds) {
      cloud.x += cloud.speed * dt;
      if (cloud.x > this.width + 120) {
        cloud.x = -cloud.w - 60;
      }
    }

    // 3. Update Waterfall Streams & Rising Mist
    for (const p of this.waterParticles) {
      p.y += p.vy * dt;
      p.x += p.vx * dt;
      if (p.y > 540) {
        p.y = 280;
        p.x = 185 + Math.random() * 32;
      }
    }
    for (const m of this.waterMist) {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      m.life -= dt;
      m.alpha = Math.max(0, m.life);
      if (m.life <= 0) {
        m.x = 180 + Math.random() * 45;
        m.y = 590 + Math.random() * 10;
        m.vx = (Math.random() - 0.5) * 35;
        m.vy = -Math.random() * 60 - 20;
        m.life = 0.6 + Math.random() * 0.6;
      }
    }

    // 4. Update Forest Pollen Sparkles
    for (const p of this.forestPollen) {
      p.y += p.vy * dt;
      p.x += Math.sin(this.worldTime + p.phase) * 15 * dt;
      if (p.y < -10) {
        p.y = this.height + 10;
        p.x = Math.random() * this.width;
      }
    }

    // 5. Update Rotating Coins & Stars
    for (const coin of this.coins) {
      coin.spin += dt * 3.2;
      // Coin collection when player touches floating coins
      if (!coin.collected && Math.hypot((this.player.x + this.player.width / 2) - coin.x, (this.player.y + this.player.height / 2) - coin.y) < (this.player.width / 2 + coin.radius)) {
        coin.collected = true;
        if (window.gameAudio && typeof window.gameAudio.playCoinCollect === 'function') {
          window.gameAudio.playCoinCollect();
        }
        if (window.gameUI) {
          window.gameUI.score += 50;
          window.gameUI.animateScore();
        }
        this.addChestSparkles(coin.x, coin.y, 8);
      }
    }
    for (const star of this.stars) {
      star.rot += dt * 1.6;
    }

    // 6. Update Treasure Chest Animation State & Light Rays
    if (this.chest.state === 'opening') {
      this.chest.lidAngle += (this.chest.targetLidAngle - this.chest.lidAngle) * Math.min(1, 10 * dt);
      this.chest.rayIntensity = Math.min(1, this.chest.rayIntensity + dt * 2.5);
      if (Math.abs(this.chest.lidAngle - this.chest.targetLidAngle) < 0.02) {
        this.chest.lidAngle = this.chest.targetLidAngle;
        this.chest.state = 'open';
      }
    } else if (this.chest.state === 'closing') {
      this.chest.lidAngle += (0 - this.chest.lidAngle) * Math.min(1, 16 * dt);
      this.chest.rayIntensity = Math.max(0, this.chest.rayIntensity - dt * 3.5);
      if (this.chest.lidAngle < 0.02) {
        this.chest.lidAngle = 0;
        this.chest.state = 'closed';
      }
    }

    // Rotate light rays
    this.chest.rayRotation += dt * 0.45;

    // Update Chest Sparkles
    for (let i = this.chest.sparkles.length - 1; i >= 0; i--) {
      const sp = this.chest.sparkles[i];
      sp.life -= dt;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vy += 220 * dt; // gravity
      if (sp.life <= 0) {
        this.chest.sparkles.splice(i, 1);
      }
    }

    // Continuous sparkles while open
    if (this.chest.state === 'open' && Math.random() < 0.3) {
      this.chest.sparkles.push({
        x: this.chest.x + 25 + Math.random() * (this.chest.w - 50),
        y: this.chest.y + 40,
        vx: (Math.random() - 0.5) * 60,
        vy: -Math.random() * 80 - 40,
        size: 5 + Math.random() * 8,
        color: ['#fff9c4', '#ffeb3b', '#00e5ff'][Math.floor(Math.random() * 3)],
        life: 0.8 + Math.random() * 0.4
      });
    }

    // 7. Update Mystery Balls
    for (let i = 0; i < this.balls.length; i++) {
      this.balls[i].update(dt, this.platforms);
    }

    // Keep ball count manageable (max 18 balls)
    if (this.balls.length > 18) {
      this.balls.shift();
    }

    // 8. Update Player
    this.player.update(dt, this.platforms);
  }

  render() {
    const ctx = this.ctx;
    const dpr = this.dpr || 1;

    ctx.save();
    ctx.scale(dpr, dpr);

    // Clear whole viewport
    ctx.fillStyle = '#0b1626';
    ctx.fillRect(0, 0, this.canvas.width / dpr, this.canvas.height / dpr);

    // Center and scale the 1280x720 cartoon world
    ctx.translate(this.offsetX, this.offsetY);
    ctx.scale(this.scale, this.scale);

    // ==========================================
    // 1. SKY & SUN (Static Far Layer)
    // ==========================================
    const skyGrad = ctx.createLinearGradient(0, 0, 0, this.height);
    skyGrad.addColorStop(0, '#29b6f6');    // vivid azure sky
    skyGrad.addColorStop(0.45, '#81d4fa'); // bright cyan
    skyGrad.addColorStop(0.75, '#b3e5fc'); // soft blue
    skyGrad.addColorStop(1, '#e1f5fe');    // glowing horizon
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, this.width, this.height);

    // Sun & Glowing Corona
    ctx.save();
    const sunGrad = ctx.createRadialGradient(220, 110, 15, 220, 110, 110);
    sunGrad.addColorStop(0, '#fffde7');
    sunGrad.addColorStop(0.3, '#fff59d');
    sunGrad.addColorStop(0.7, 'rgba(255, 235, 59, 0.4)');
    sunGrad.addColorStop(1, 'rgba(255, 235, 59, 0)');
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(220, 110, 110, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fffde7';
    ctx.beginPath();
    ctx.arc(220, 110, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // ==========================================
    // 2. PARALLAX FAR MOUNTAINS
    // ==========================================
    ctx.save();
    const mountainParallax = -this.cameraX * 0.22;
    ctx.translate(mountainParallax, 0);

    // Far purple mountains
    this.drawMountain(ctx, 40, 240, 260, 360, '#7986cb', '#c5cae9', true);
    this.drawMountain(ctx, 280, 200, 320, 420, '#5c6bc0', '#9fa8da', true);
    this.drawMountain(ctx, 620, 230, 290, 380, '#5c6bc0', '#9fa8da', true);
    this.drawMountain(ctx, 920, 210, 340, 420, '#7986cb', '#c5cae9', true);
    this.drawMountain(ctx, 1200, 230, 280, 380, '#7986cb', '#c5cae9', true);
    ctx.restore();

    // ==========================================
    // 3. PUFFY CARTOON CLOUDS
    // ==========================================
    for (const cloud of this.clouds) {
      const cloudParallax = -this.cameraX * cloud.layer;
      this.drawCartoonCloud(ctx, cloud.x + cloudParallax, cloud.y, cloud.w, cloud.h);
    }

    // ==========================================
    // 4. PARALLAX ROLLING GREEN HILLS
    // ==========================================
    ctx.save();
    const hillParallax = -this.cameraX * 0.45;
    ctx.translate(hillParallax, 0);

    // Far rolling hills
    ctx.fillStyle = '#43a047';
    ctx.beginPath();
    ctx.moveTo(-100, 520);
    ctx.quadraticCurveTo(240, 360, 580, 490);
    ctx.quadraticCurveTo(900, 370, 1400, 480);
    ctx.lineTo(1400, 720);
    ctx.lineTo(-100, 720);
    ctx.fill();

    // Front rolling hills
    ctx.fillStyle = '#2e7d32';
    ctx.beginPath();
    ctx.moveTo(-100, 540);
    ctx.quadraticCurveTo(340, 430, 740, 530);
    ctx.quadraticCurveTo(1060, 420, 1400, 520);
    ctx.lineTo(1400, 720);
    ctx.lineTo(-100, 720);
    ctx.fill();
    ctx.restore();

    // ==========================================
    // 5. ROCKY CLIFF & ANIMATED WATERFALL
    // ==========================================
    ctx.save();
    const cliffParallax = -this.cameraX * 0.65;
    ctx.translate(cliffParallax, 0);
    this.drawWaterfallCliff(ctx);
    ctx.restore();

    // ==========================================
    // 6. CRYSTAL RIVER & WATER AT BOTTOM
    // ==========================================
    const riverGrad = ctx.createLinearGradient(0, 580, 0, 720);
    riverGrad.addColorStop(0, '#0288d1');
    riverGrad.addColorStop(1, '#01579b');
    ctx.fillStyle = riverGrad;
    ctx.beginPath();
    ctx.moveTo(0, 600);
    ctx.quadraticCurveTo(320, 585, 640, 615);
    ctx.quadraticCurveTo(980, 590, 1280, 615);
    ctx.lineTo(1280, 720);
    ctx.lineTo(0, 720);
    ctx.fill();

    // Animated River Crest Foam Lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    const rippleOffset = Math.sin(this.worldTime * 2.2) * 5;
    ctx.moveTo(0, 610 + rippleOffset);
    ctx.quadraticCurveTo(320, 595 - rippleOffset, 640, 625 + rippleOffset);
    ctx.quadraticCurveTo(980, 600 - rippleOffset, 1280, 625);
    ctx.stroke();

    // ==========================================
    // 7. CARTOON TREES
    // ==========================================
    ctx.save();
    const treeParallax = -this.cameraX * 0.75;
    ctx.translate(treeParallax, 0);
    this.drawCartoonTree(ctx, 960, 360, 50);
    this.drawCartoonTree(ctx, 1140, 330, 64);
    this.drawCartoonTree(ctx, 1220, 380, 46);
    ctx.restore();

    // ==========================================
    // 8. GRASS PLATFORMS & PEDESTALS (Main Foreground)
    // ==========================================
    for (const plat of this.platforms) {
      this.drawGrassPlatform(ctx, plat);
    }

    // ==========================================
    // 9. DECORATIVE FLOWERS & ROCKS (Subtle Wind Movement)
    // ==========================================
    for (const rock of this.rocks) {
      this.drawCartoonRock(ctx, rock.x, rock.y, rock.rx, rock.ry, rock.color);
    }
    for (const fl of this.flowers) {
      this.drawCartoonFlower(ctx, fl.x, fl.y, fl.color, fl.stem);
    }

    // ==========================================
    // 10. FLOATING DECORATIVE COINS & STARS
    // ==========================================
    for (const coin of this.coins) {
      if (coin.collected) continue;
      this.drawSpinningCoin(ctx, coin.x, coin.y, coin.radius, coin.spin);
    }
    for (const star of this.stars) {
      const bob = Math.sin(this.worldTime * 2.5 + star.bobPhase) * 6;
      this.drawTwinklingStar(ctx, star.x, star.y + bob, star.size, star.rot);
    }

    // ==========================================
    // 11. RADIATING GOLDEN LIGHT RAYS (When Chest Opens)
    // ==========================================
    if (this.chest.rayIntensity > 0.01) {
      this.drawGoldenLightRays(ctx);
    }

    // ==========================================
    // 12. THE GOLDEN MYSTERY BOX
    // ==========================================
    this.drawGiantGoldenChest(ctx);

    // ==========================================
    // 13. RED, BLUE, AND GREEN MYSTERY BALLS
    // ==========================================
    for (const ball of this.balls) {
      ball.draw(ctx);
    }

    // ==========================================
    // 14. EXPLORER BOY PLAYER
    // ==========================================
    this.player.draw(ctx);

    // ==========================================
    // 15. CHEST SPARKLES & FOREST PARTICLES
    // ==========================================
    for (const sp of this.chest.sparkles) {
      ctx.save();
      ctx.fillStyle = sp.color;
      ctx.shadowColor = sp.color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.size / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const p of this.forestPollen) {
      ctx.save();
      ctx.fillStyle = `rgba(255, 245, 157, ${p.alpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  // --- Cartoon Drawing Primitives ---

  drawCartoonCloud(ctx, x, y, w, h) {
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    const r = h * 0.45;
    ctx.arc(x + r, y + h - r, r, 0, Math.PI * 2);
    ctx.arc(x + w * 0.35, y + r * 0.9, r * 1.25, 0, Math.PI * 2);
    ctx.arc(x + w * 0.65, y + r * 1.1, r * 1.1, 0, Math.PI * 2);
    ctx.arc(x + w - r, y + h - r, r, 0, Math.PI * 2);
    ctx.fill();

    // Subtle cloud underside shadow
    ctx.fillStyle = 'rgba(207, 216, 220, 0.4)';
    ctx.beginPath();
    ctx.arc(x + w * 0.5, y + h - r * 0.3, r * 0.9, 0, Math.PI);
    ctx.fill();
    ctx.restore();
  }

  drawMountain(ctx, cx, cy, w, h, baseColor, capColor, hasSnow) {
    ctx.save();
    ctx.fillStyle = baseColor;
    ctx.beginPath();
    ctx.moveTo(cx - w / 2, cy + h);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + w / 2, cy + h);
    ctx.closePath();
    ctx.fill();

    if (hasSnow) {
      ctx.fillStyle = capColor;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx - w * 0.2, cy + h * 0.32);
      ctx.lineTo(cx - w * 0.1, cy + h * 0.28);
      ctx.lineTo(cx, cy + h * 0.36);
      ctx.lineTo(cx + w * 0.1, cy + h * 0.27);
      ctx.lineTo(cx + w * 0.2, cy + h * 0.34);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  drawWaterfallCliff(ctx) {
    // Rocky Cliff Platform on left
    ctx.fillStyle = '#4e342e';
    ctx.strokeStyle = '#27150a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 270);
    ctx.quadraticCurveTo(140, 260, 240, 290);
    ctx.lineTo(240, 620);
    ctx.lineTo(0, 620);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cliff top grass
    ctx.fillStyle = '#66bb6a';
    ctx.beginPath();
    ctx.moveTo(0, 265);
    ctx.quadraticCurveTo(140, 255, 240, 285);
    ctx.lineTo(240, 305);
    ctx.quadraticCurveTo(140, 275, 0, 285);
    ctx.closePath();
    ctx.fill();

    // The Cascading Waterfall Stream
    const streamGrad = ctx.createLinearGradient(180, 280, 220, 280);
    streamGrad.addColorStop(0, '#e0f7fa');
    streamGrad.addColorStop(0.5, '#4dd0e1');
    streamGrad.addColorStop(1, '#00bcd4');

    ctx.fillStyle = streamGrad;
    ctx.beginPath();
    ctx.moveTo(180, 285);
    ctx.lineTo(225, 285);
    ctx.lineTo(230, 595);
    ctx.lineTo(175, 595);
    ctx.closePath();
    ctx.fill();

    // Animated Falling water streaks
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.lineWidth = 3;
    for (const p of this.waterParticles) {
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x, p.y + p.length);
      ctx.stroke();
    }

    // Foaming Splash pool at waterfall base
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    const foamW = 40 + Math.sin(this.worldTime * 6) * 6;
    ctx.ellipse(202, 595, foamW, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Animated Rising Mist / Droplets
    for (const m of this.waterMist) {
      ctx.fillStyle = `rgba(255, 255, 255, ${m.alpha * 0.75})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawCartoonTree(ctx, x, y, radius) {
    // Wooden Trunk
    ctx.fillStyle = '#5d4037';
    ctx.strokeStyle = '#27150a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(x - 12, y + radius * 0.7, 24, 140, 8);
    ctx.fill();
    ctx.stroke();

    // Layered Cartoon Canopy Domes
    const greens = ['#1b5e20', '#2e7d32', '#43a047', '#66bb6a'];
    ctx.fillStyle = greens[0];
    ctx.beginPath();
    ctx.arc(x, y + radius * 0.3, radius * 1.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = greens[1];
    ctx.beginPath();
    ctx.arc(x - radius * 0.45, y + radius * 0.1, radius * 0.85, 0, Math.PI * 2);
    ctx.arc(x + radius * 0.45, y + radius * 0.1, radius * 0.85, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = greens[2];
    ctx.beginPath();
    ctx.arc(x, y - radius * 0.25, radius * 0.85, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = greens[3];
    ctx.beginPath();
    ctx.arc(x - radius * 0.2, y - radius * 0.45, radius * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }

  drawGrassPlatform(ctx, plat) {
    const x = plat.x;
    const y = plat.y;
    const w = plat.w;
    const h = plat.h;

    // Dirt base
    const dirtGrad = ctx.createLinearGradient(x, y, x, y + h);
    dirtGrad.addColorStop(0, '#8d6e63');
    dirtGrad.addColorStop(0.3, '#6d4c41');
    dirtGrad.addColorStop(1, '#3e2723');

    ctx.fillStyle = dirtGrad;
    ctx.strokeStyle = '#27150a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(x, y + 16, w, h - 16, [0, 0, 16, 16]);
    ctx.fill();
    ctx.stroke();

    // Underground textures
    ctx.strokeStyle = 'rgba(39, 21, 10, 0.4)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.2, y + 50);
    ctx.lineTo(x + w * 0.25, y + 75);
    ctx.lineTo(x + w * 0.3, y + 68);
    ctx.moveTo(x + w * 0.7, y + 60);
    ctx.lineTo(x + w * 0.76, y + 85);
    ctx.stroke();

    // Lush Layered Grass Fringe
    ctx.fillStyle = '#4caf50';
    ctx.strokeStyle = '#1b5e20';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x - 2, y + 18);
    const step = 28;
    for (let curX = x; curX <= x + w; curX += step) {
      // Subtle grass fringe wind wave
      const windY = Math.sin(this.worldTime * 2.5 + curX * 0.04) * 2;
      ctx.quadraticCurveTo(curX + step / 2, y + 32 + windY, curX + step, y + 18);
    }
    ctx.lineTo(x + w + 2, y);
    ctx.lineTo(x - 2, y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Vibrant Grass Top Highlight Line
    ctx.strokeStyle = '#a5d6a7';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(x, y + 2);
    ctx.lineTo(x + w, y + 2);
    ctx.stroke();
  }

  drawCartoonFlower(ctx, x, y, color, stemH) {
    ctx.save();
    // Smooth natural swaying stem
    const sway = Math.sin(this.worldTime * 2.8 + x * 0.05) * 3.5;
    ctx.strokeStyle = '#2e7d32';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + sway * 0.5, y - stemH / 2, x + sway, y - stemH);
    ctx.stroke();

    // Flower Blossom
    const blossomX = x + sway;
    const blossomY = y - stemH;

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(blossomX - 4, blossomY, 3.5, 0, Math.PI * 2);
    ctx.arc(blossomX + 4, blossomY, 3.5, 0, Math.PI * 2);
    ctx.arc(blossomX, blossomY - 4, 3.5, 0, Math.PI * 2);
    ctx.arc(blossomX, blossomY + 4, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Yellow Center
    ctx.fillStyle = '#ffeb3b';
    ctx.beginPath();
    ctx.arc(blossomX, blossomY, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawCartoonRock(ctx, x, y, rx, ry, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.strokeStyle = '#263238';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, y - ry + 2, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.beginPath();
    ctx.ellipse(x - rx * 0.3, y - ry * 1.3, rx * 0.4, ry * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawSpinningCoin(ctx, x, y, radius, spin) {
    ctx.save();
    ctx.translate(x, y);
    const bob = Math.sin(this.worldTime * 3 + spin) * 5;
    ctx.translate(0, bob);

    const cosScale = Math.cos(spin);
    ctx.scale(cosScale, 1);

    ctx.fillStyle = '#b26a00';
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();

    const coinGrad = ctx.createRadialGradient(-radius * 0.3, -radius * 0.3, 2, 0, 0, radius);
    coinGrad.addColorStop(0, '#fff9c4');
    coinGrad.addColorStop(0.3, '#ffd54f');
    coinGrad.addColorStop(0.8, '#ff8f00');
    coinGrad.addColorStop(1, '#b26a00');

    ctx.fillStyle = coinGrad;
    ctx.strokeStyle = '#793b00';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, radius - 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (Math.abs(cosScale) > 0.3) {
      ctx.fillStyle = '#ffe082';
      ctx.beginPath();
      const r = radius * 0.45;
      for (let i = 0; i < 5; i++) {
        const a1 = (i * 4 * Math.PI) / 5 - Math.PI / 2;
        const px = Math.cos(a1) * r;
        const py = Math.sin(a1) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }

  drawTwinklingStar(ctx, x, y, size, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);

    ctx.shadowColor = '#ffd54f';
    ctx.shadowBlur = 12;

    const starGrad = ctx.createLinearGradient(0, -size, 0, size);
    starGrad.addColorStop(0, '#fff59d');
    starGrad.addColorStop(0.5, '#ffd54f');
    starGrad.addColorStop(1, '#ff6f00');

    ctx.fillStyle = starGrad;
    ctx.strokeStyle = '#b26a00';
    ctx.lineWidth = 2;

    ctx.beginPath();
    const spikes = 5;
    const outerR = size;
    const innerR = size * 0.45;
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const angle = (i * Math.PI) / spikes - Math.PI / 2;
      const sx = Math.cos(angle) * r;
      const sy = Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-outerR * 0.25, -outerR * 0.25, size * 0.15, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // =========================================================================
  // RADIATING GOLDEN LIGHT RAYS
  // Volumetric celestial light fan bursting from inside the open chest
  // =========================================================================
  drawGoldenLightRays(ctx) {
    const cx = this.chest.x + this.chest.w / 2;
    const cy = this.chest.y + 40;

    ctx.save();
    ctx.translate(cx, cy);

    for (const ray of this.chest.lightRays) {
      const curAngle = ray.angle + this.chest.rayRotation * ray.speed;
      const alpha = (0.28 + Math.sin(this.worldTime * 4 + ray.angle) * 0.1) * this.chest.rayIntensity;

      const rayGrad = ctx.createRadialGradient(0, 0, 10, 0, 0, ray.length);
      rayGrad.addColorStop(0, `rgba(255, 255, 255, ${alpha * 1.5})`);
      rayGrad.addColorStop(0.3, `rgba(255, 235, 59, ${alpha})`);
      rayGrad.addColorStop(0.7, `rgba(255, 193, 7, ${alpha * 0.5})`);
      rayGrad.addColorStop(1, 'rgba(255, 160, 0, 0)');

      ctx.fillStyle = rayGrad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, ray.length, curAngle - ray.width, curAngle + ray.width);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }

  // =========================================================================
  // THE GIANT GOLDEN TREASURE CHEST ("MYSTERY BOX")
  // Centerpiece with opening/closing animations and golden radiance
  // =========================================================================
  drawGiantGoldenChest(ctx) {
    const cx = this.chest.x + this.chest.w / 2;
    const cy = this.chest.y + this.chest.h;

    ctx.save();
    ctx.translate(cx, cy);

    // Hover or breathing pulse
    const hoverScale = this.chest.hovered ? 1.04 : 1.0;
    const breathe = Math.sin(this.worldTime * 2.6) * 0.02;
    ctx.scale(hoverScale + breathe, hoverScale + breathe);

    // 1. Ambient Golden Radiance Halo Glow
    const glowRadius = this.chest.state === 'open' ? 140 : 110;
    const haloAlpha = this.chest.state === 'open' ? 0.75 : 0.45;
    const haloGrad = ctx.createRadialGradient(0, -65, 20, 0, -65, glowRadius);
    haloGrad.addColorStop(0, `rgba(255, 245, 157, ${haloAlpha})`);
    haloGrad.addColorStop(0.4, `rgba(255, 215, 0, ${haloAlpha * 0.7})`);
    haloGrad.addColorStop(1, 'rgba(255, 160, 0, 0)');
    ctx.fillStyle = haloGrad;
    ctx.beginPath();
    ctx.ellipse(0, -65, glowRadius, glowRadius * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2. Chest Ground Shadow
    ctx.fillStyle = 'rgba(14, 35, 16, 0.65)';
    ctx.beginPath();
    ctx.ellipse(0, -6, 75, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    const bodyW = 140;
    const bodyH = 75;

    // 3. Chest Interior Cavity (Visible when open)
    if (this.chest.lidAngle > 0.1) {
      ctx.save();
      // Dark treasure interior
      ctx.fillStyle = '#210d02';
      ctx.strokeStyle = '#4e2300';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(-bodyW / 2 + 6, -bodyH - 12, bodyW - 12, 34, 8);
      ctx.fill();
      ctx.stroke();

      // Glowing Golden Heap Inside
      const heapGrad = ctx.createRadialGradient(0, -bodyH + 2, 4, 0, -bodyH + 2, 45);
      heapGrad.addColorStop(0, '#fffde7');
      heapGrad.addColorStop(0.5, '#ffd54f');
      heapGrad.addColorStop(1, '#ff8f00');
      ctx.fillStyle = heapGrad;
      ctx.beginPath();
      ctx.ellipse(0, -bodyH + 2, 42, 14, 0, 0, Math.PI * 2);
      ctx.fill();

      // Sparkle glints inside
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-16, -bodyH + 1, 2.5, 0, Math.PI * 2);
      ctx.arc(14, -bodyH + 3, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 4. Main Chest Body
    const bodyGrad = ctx.createLinearGradient(0, -bodyH, 0, 0);
    bodyGrad.addColorStop(0, '#fdd835');
    bodyGrad.addColorStop(0.45, '#f57f17');
    bodyGrad.addColorStop(1, '#8c3b00');

    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = '#4e2300';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-bodyW / 2, -bodyH);
    ctx.lineTo(bodyW / 2, -bodyH);
    ctx.lineTo(bodyW / 2 - 8, -6);
    ctx.lineTo(-bodyW / 2 + 8, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Wood Plank Insets
    const plankW = 28;
    const plankH = 50;
    const woodGrad = ctx.createLinearGradient(0, -plankH, 0, 0);
    woodGrad.addColorStop(0, '#795548');
    woodGrad.addColorStop(1, '#4e342e');

    ctx.fillStyle = woodGrad;
    ctx.strokeStyle = '#3e2723';
    ctx.lineWidth = 2.5;
    [-42, 0, 42].forEach(px => {
      ctx.beginPath();
      ctx.roundRect(px - plankW / 2, -bodyH + 12, plankW, plankH, 4);
      ctx.fill();
      ctx.stroke();
    });

    // Golden Body Rivets / Studs
    ctx.fillStyle = '#fffde7';
    ctx.strokeStyle = '#793b00';
    ctx.lineWidth = 1.5;
    [
      [-55, -bodyH + 8], [-52, -14],
      [55, -bodyH + 8], [52, -14]
    ].forEach(([rx, ry]) => {
      ctx.beginPath();
      ctx.arc(rx, ry, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    // 5. Giant Mystical Lock Plate & Glowing Keyhole
    ctx.fillStyle = '#fdd835';
    ctx.strokeStyle = '#3e1800';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(-18, -bodyH - 6, 36, 38, 8);
    ctx.fill();
    ctx.stroke();

    // Keyhole
    ctx.fillStyle = '#211000';
    ctx.beginPath();
    ctx.arc(0, -bodyH + 8, 5, 0, Math.PI * 2);
    ctx.moveTo(-3, -bodyH + 8);
    ctx.lineTo(3, -bodyH + 8);
    ctx.lineTo(2, -bodyH + 20);
    ctx.lineTo(-2, -bodyH + 20);
    ctx.closePath();
    ctx.fill();

    // Glowing Cyan Core inside keyhole (Pulses)
    const keyholePulse = 0.8 + Math.sin(this.worldTime * 4) * 0.2;
    ctx.fillStyle = `rgba(0, 229, 255, ${keyholePulse})`;
    ctx.shadowColor = '#00e5ff';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(0, -bodyH + 11, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // ==========================================
    // 6. DOMED ARCHED CHEST LID (Animated Hinge)
    // ==========================================
    ctx.save();
    // Hinge anchor point at top-center back rim of chest
    ctx.translate(0, -bodyH);
    // Rotate lid backwards according to lidAngle
    ctx.rotate(-this.chest.lidAngle);

    const lidW = 150;
    const lidH = 52;
    const lidGrad = ctx.createLinearGradient(0, -lidH, 0, 0);
    lidGrad.addColorStop(0, '#fff9c4');
    lidGrad.addColorStop(0.3, '#fbc02d');
    lidGrad.addColorStop(0.8, '#f57f17');
    lidGrad.addColorStop(1, '#a04000');

    ctx.fillStyle = lidGrad;
    ctx.strokeStyle = '#4e2300';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-lidW / 2, 0);
    ctx.bezierCurveTo(-lidW / 2, -lidH * 1.5, lidW / 2, -lidH * 1.5, lidW / 2, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Lid Rim Band
    ctx.fillStyle = '#ffecb3';
    ctx.strokeStyle = '#4e2300';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-lidW / 2 - 4, -4, lidW + 8, 12, 5);
    ctx.fill();
    ctx.stroke();

    // Gold Straps and Reinforcements on Lid
    ctx.fillStyle = '#ffe082';
    ctx.strokeStyle = '#793b00';
    ctx.lineWidth = 2;
    [-45, 0, 45].forEach(px => {
      ctx.beginPath();
      ctx.roundRect(px - 6, -lidH * 0.9, 12, lidH * 0.9, 3);
      ctx.fill();
      ctx.stroke();
    });

    // Lid Studs
    ctx.fillStyle = '#fffde7';
    ctx.strokeStyle = '#793b00';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, -lidH * 0.6, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Specular Shine on Lid
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, -lidH * 0.5, lidW * 0.35, -Math.PI * 0.8, -Math.PI * 0.4);
    ctx.stroke();

    ctx.restore(); // restore lid hinge

    ctx.restore(); // restore chest translate
  }
}

// Export to window
window.GameWorld = GameWorld;
window.PhysicsBall = PhysicsBall;
