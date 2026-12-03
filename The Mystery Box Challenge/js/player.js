/**
 * THE MYSTERY BOX CHALLENGE - Cartoon Explorer Player
 * Features rich procedural 2D animations:
 * - Idle breathing, hat/hair breeze sway, and natural blinking
 * - Dynamic walking cycle with alternating leg/arm swing and footstep dust
 * - Jump anticipation, upward stretch, descent pose, and landing squash
 * - Smooth inertia physics and responsive platform collision detection
 */

class Player {
  constructor(x = 485, y = 376) {
    this.startX = x;
    this.startY = y;
    this.x = x;
    this.y = y;
    this.width = 60;
    this.height = 94;

    // Movement Physics
    this.vx = 0;
    this.vy = 0;
    this.targetVx = 0;
    this.maxSpeed = 340;
    this.acceleration = 1800; // Smooth organic ramp-up
    this.deceleration = 1500; // Smooth organic braking
    this.jumpForce = -540;
    this.gravity = 1150;
    this.isGrounded = false;
    this.wasGrounded = false;
    this.facing = 1; // 1 = Right, -1 = Left

    // Squash & Stretch deformation
    this.scaleX = 1.0;
    this.scaleY = 1.0;

    // State & Timers
    this.state = 'idle'; // 'idle', 'walk', 'jump', 'fall'
    this.animTime = 0;
    this.walkCycle = 0;
    this.blinkTimer = 2.5;
    this.isBlinking = false;
    this.dustParticles = [];

    // Key inputs
    this.keys = {
      left: false,
      right: false,
      jump: false
    };

    this.bindControls();
  }

  bindControls() {
    window.addEventListener('keydown', (e) => {
      if (['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;

      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        this.keys.left = true;
      }
      if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        this.keys.right = true;
      }
      if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') {
        if (!this.keys.jump && this.isGrounded) {
          this.jump();
        }
        this.keys.jump = true;
      }
    });

    window.addEventListener('keyup', (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        this.keys.left = false;
      }
      if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        this.keys.right = false;
      }
      if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') {
        this.keys.jump = false;
      }
    });
  }

  jump() {
    if (this.isGrounded) {
      this.vy = this.jumpForce;
      this.isGrounded = false;

      // Jump Stretch
      this.scaleX = 0.82;
      this.scaleY = 1.22;

      this.spawnDust(this.x + this.width / 2, this.y + this.height, 8, 80);
      if (window.gameAudio) {
        window.gameAudio.playJump();
      }
    }
  }

  spawnDust(x, y, count = 6, spread = 50) {
    for (let i = 0; i < count; i++) {
      this.dustParticles.push({
        x: x + (Math.random() - 0.5) * 18,
        y: y - 2 - Math.random() * 4,
        vx: (Math.random() - 0.5) * spread,
        vy: -Math.random() * 45 - 15,
        radius: 3 + Math.random() * 4.5,
        alpha: 0.85,
        life: 0.38 + Math.random() * 0.22
      });
    }
  }

  reset() {
    this.x = this.startX;
    this.y = this.startY;
    this.vx = 0;
    this.vy = 0;
    this.targetVx = 0;
    this.isGrounded = false;
    this.wasGrounded = false;
    this.state = 'idle';
    this.scaleX = 1;
    this.scaleY = 1;
  }

  update(dt, platforms = []) {
    this.animTime += dt;

    // 1. Natural Eye Blinking Cycle
    this.blinkTimer -= dt;
    if (this.blinkTimer <= 0) {
      this.isBlinking = !this.isBlinking;
      this.blinkTimer = this.isBlinking ? 0.12 : (2.2 + Math.random() * 2.8);
    }

    // 2. Horizontal Movement with Smooth Acceleration/Braking
    if (this.keys.left && !this.keys.right) {
      this.targetVx = -this.maxSpeed;
      this.facing = -1;
    } else if (this.keys.right && !this.keys.left) {
      this.targetVx = this.maxSpeed;
      this.facing = 1;
    } else {
      this.targetVx = 0;
    }

    // Smoothly interpolate current velocity toward target
    if (this.targetVx !== 0) {
      const step = this.acceleration * dt;
      if (this.vx < this.targetVx) this.vx = Math.min(this.vx + step, this.targetVx);
      else if (this.vx > this.targetVx) this.vx = Math.max(this.vx - step, this.targetVx);
    } else {
      const step = this.deceleration * dt;
      if (this.vx > 0) this.vx = Math.max(0, this.vx - step);
      else if (this.vx < 0) this.vx = Math.min(0, this.vx + step);
    }

    // 3. Gravity & Vertical Movement
    this.vy += this.gravity * dt;
    if (this.vy > 800) this.vy = 800; // Terminal velocity

    // Integrate Position
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // 4. Platform Collision Detection (Solid Landing Tops)
    this.wasGrounded = this.isGrounded;
    this.isGrounded = false;
    const playerFeet = this.y + this.height;
    const playerBottomPrev = playerFeet - (this.vy * dt);

    for (const plat of platforms) {
      // Horizontal bounds check
      const horizontalMargin = 14;
      if (this.x + this.width - horizontalMargin > plat.x && this.x + horizontalMargin < plat.x + plat.w) {
        // Landing condition: falling downwards and feet crossed platform surface
        if (this.vy >= 0 && playerBottomPrev <= plat.y + 14 && playerFeet >= plat.y) {
          this.y = plat.y - this.height;
          this.vy = 0;
          this.isGrounded = true;

          // Impact Landing Squash & Dust
          if (!this.wasGrounded) {
            this.scaleX = 1.24;
            this.scaleY = 0.78;
            this.spawnDust(this.x + this.width / 2, this.y + this.height, 8, 70);
            if (window.gameAudio) {
              window.gameAudio.playFootstep();
            }
          }
          break;
        }
      }
    }

    // 5. Update State
    if (!this.isGrounded) {
      this.state = this.vy < 0 ? 'jump' : 'fall';
    } else {
      if (Math.abs(this.vx) > 15) {
        this.state = 'walk';
        this.walkCycle += dt * (Math.abs(this.vx) / 28);
        // Periodic walk footstep dust
        if (Math.sin(this.walkCycle * 6) > 0.85 && Math.random() < 0.3) {
          this.spawnDust(this.x + this.width / 2 - this.facing * 12, this.y + this.height, 2, 20);
        }
      } else {
        this.state = 'idle';
      }
    }

    // 6. Smooth recovery of Squash & Stretch deformation
    this.scaleX += (1.0 - this.scaleX) * Math.min(1, 14 * dt);
    this.scaleY += (1.0 - this.scaleY) * Math.min(1, 14 * dt);

    // 7. World Boundary Clamping (1280 wide world)
    if (this.x < 15) {
      this.x = 15;
      this.vx = 0;
    }
    if (this.x > 1280 - this.width - 15) {
      this.x = 1280 - this.width - 15;
      this.vx = 0;
    }

    // Bottom safety catch if fallen into river
    if (this.y > 660) {
      this.x = this.startX;
      this.y = this.startY;
      this.vy = 0;
      this.vx = 0;
      this.isGrounded = true;
      this.scaleX = 1;
      this.scaleY = 1;
    }

    // 8. Update Dust Particles
    for (let i = this.dustParticles.length - 1; i >= 0; i--) {
      const p = this.dustParticles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.alpha = Math.max(0, p.life * 2.2);
      if (p.life <= 0) {
        this.dustParticles.splice(i, 1);
      }
    }
  }

  draw(ctx) {
    // 1. Draw Dust Particles Behind Player
    for (const p of this.dustParticles) {
      ctx.save();
      ctx.fillStyle = `rgba(235, 218, 190, ${p.alpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 2. Draw Realistic Ground Shadow
    ctx.save();
    const shadowAlpha = this.isGrounded ? 0.5 : Math.max(0.15, 0.45 - (this.y - 450) * 0.001);
    const shadowScale = this.isGrounded ? 1.0 : Math.max(0.6, 1.0 - Math.abs(this.vy) * 0.0006);
    ctx.fillStyle = `rgba(14, 32, 18, ${shadowAlpha})`;
    ctx.beginPath();
    ctx.ellipse(
      this.x + this.width / 2,
      this.y + this.height - 2,
      28 * shadowScale * this.scaleX,
      7 * shadowScale,
      0, 0, Math.PI * 2
    );
    ctx.fill();
    ctx.restore();

    // 3. Render Explorer Character
    ctx.save();
    ctx.translate(this.x + this.width / 2, this.y + this.height);
    ctx.scale(this.facing * this.scaleX, this.scaleY);

    // Calculate pose angles based on state
    let bobY = 0;
    let walkAngle = 0;
    let armAngle = 0;
    let bodyLean = 0;
    let hatBounce = 0;
    let scarfWave = Math.sin(this.animTime * 5) * 4;

    if (this.state === 'idle') {
      // Gentle breathing bob
      bobY = Math.sin(this.animTime * 3.2) * 2.2;
      hatBounce = Math.sin(this.animTime * 3.2) * 1.0;
    } else if (this.state === 'walk') {
      // Striding walk cycle
      const stride = this.walkCycle * 6;
      walkAngle = Math.sin(stride) * 0.42;
      armAngle = -Math.sin(stride) * 0.45;
      bobY = Math.abs(Math.sin(stride)) * 5.5;
      bodyLean = 0.08; // slight forward lean
      hatBounce = Math.sin(stride) * 2.5;
    } else if (this.state === 'jump') {
      // Ascending pose
      bobY = -2;
      walkAngle = 0.22;
      armAngle = -0.55; // arms up excitedly
      scarfWave = 6;
    } else if (this.state === 'fall') {
      // Descending pose
      bobY = 0;
      walkAngle = -0.15;
      armAngle = -0.3;
      scarfWave = -5; // scarf blowing up
    }

    ctx.translate(0, -bobY);
    ctx.rotate(bodyLean);

    this.renderCartoonBoy(ctx, walkAngle, armAngle, hatBounce, scarfWave);

    ctx.restore();
  }

  renderCartoonBoy(ctx, walkAngle, armAngle, hatBounce, scarfWave) {
    const headY = -78;

    // --- Backpack peeking behind ---
    ctx.fillStyle = '#8d4004';
    ctx.strokeStyle = '#3e1a05';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-24, -66, 16, 32, 6);
    ctx.fill();
    ctx.stroke();

    // Backpack golden clasp
    ctx.fillStyle = '#f1c40f';
    ctx.beginPath();
    ctx.arc(-16, -50, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // --- Legs & Boots ---
    // Left Leg (Back)
    ctx.save();
    ctx.rotate(-walkAngle);
    ctx.fillStyle = '#e67e22'; // Khaki shorts
    ctx.strokeStyle = '#873600';
    ctx.lineWidth = 2;
    ctx.fillRect(-15, -34, 10, 18);
    // Left Boot
    ctx.fillStyle = '#5d4037';
    ctx.strokeStyle = '#27150a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-17, -16, 14, 16, [4, 4, 2, 4]);
    ctx.fill();
    ctx.stroke();
    // Sole
    ctx.fillStyle = '#211107';
    ctx.fillRect(-17, -3, 15, 3.5);
    ctx.restore();

    // Right Leg (Front)
    ctx.save();
    ctx.rotate(walkAngle);
    ctx.fillStyle = '#e67e22';
    ctx.strokeStyle = '#873600';
    ctx.lineWidth = 2;
    ctx.fillRect(5, -34, 10, 18);
    // Right Boot
    ctx.fillStyle = '#5d4037';
    ctx.strokeStyle = '#27150a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(3, -16, 14, 16, [4, 4, 2, 4]);
    ctx.fill();
    ctx.stroke();
    // Sole
    ctx.fillStyle = '#211107';
    ctx.fillRect(3, -3, 15, 3.5);
    ctx.restore();

    // --- Torso / Adventurer Shirt & Vest ---
    ctx.fillStyle = '#1e88e5'; // Sapphire adventurer shirt
    ctx.strokeStyle = '#0d47a1';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-16, -65, 32, 34, 6);
    ctx.fill();
    ctx.stroke();

    // Vest Darker Overlay
    ctx.fillStyle = '#1565c0';
    ctx.beginPath();
    ctx.moveTo(-16, -65);
    ctx.lineTo(-6, -31);
    ctx.lineTo(-16, -31);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(16, -65);
    ctx.lineTo(6, -31);
    ctx.lineTo(16, -31);
    ctx.closePath();
    ctx.fill();

    // Explorer Belt & Gold Buckle
    ctx.fillStyle = '#4e342e';
    ctx.fillRect(-16, -35, 32, 6);
    ctx.fillStyle = '#ffca28';
    ctx.strokeStyle = '#b26a00';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-5, -36, 10, 8);
    ctx.fillRect(-4, -35, 8, 6);

    // Adventurer Bandana / Scarf with animated flutter
    ctx.fillStyle = '#e53935';
    ctx.strokeStyle = '#b71c1c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-13, -64);
    ctx.quadraticCurveTo(0, -56, 13, -64);
    ctx.quadraticCurveTo(5 + scarfWave * 0.3, -48 + scarfWave * 0.4, 0, -47);
    ctx.quadraticCurveTo(-5, -49, -13, -64);
    ctx.fill();
    ctx.stroke();

    // --- Left Arm (Behind) ---
    ctx.save();
    ctx.rotate(-armAngle);
    ctx.strokeStyle = '#1e88e5';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-14, -60);
    ctx.lineTo(-21, -43);
    ctx.stroke();
    // Hand
    ctx.fillStyle = '#ffd0a8';
    ctx.beginPath();
    ctx.arc(-21, -43, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // --- Head & Cheerful Face ---
    // Ears
    ctx.fillStyle = '#ffd0a8';
    ctx.strokeStyle = '#d79b69';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(-16, headY, 4, 0, Math.PI * 2);
    ctx.arc(16, headY, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Face Circle
    ctx.fillStyle = '#ffd0a8';
    ctx.strokeStyle = '#d79b69';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, headY, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Rosy Cheeks
    ctx.fillStyle = 'rgba(255, 138, 128, 0.6)';
    ctx.beginPath();
    ctx.arc(-9, headY + 5, 3.5, 0, Math.PI * 2);
    ctx.arc(9, headY + 5, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Eyes
    if (this.isBlinking) {
      ctx.strokeStyle = '#3e2723';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-9, headY - 1);
      ctx.lineTo(-3, headY - 1);
      ctx.moveTo(3, headY - 1);
      ctx.lineTo(9, headY - 1);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#212121';
      ctx.beginPath();
      ctx.ellipse(-6, headY - 1, 3.5, 4.5, 0, 0, Math.PI * 2);
      ctx.ellipse(6, headY - 1, 3.5, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Eye Sparkles
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-7, headY - 3, 1.6, 0, Math.PI * 2);
      ctx.arc(5, headY - 3, 1.6, 0, Math.PI * 2);
      ctx.arc(-5, headY, 0.8, 0, Math.PI * 2);
      ctx.arc(7, headY, 0.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Adventurous Smile
    ctx.strokeStyle = '#5d4037';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, headY + 5, 5.2, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    // Hair Tuft / Fringe
    ctx.fillStyle = '#5d2600';
    ctx.beginPath();
    ctx.moveTo(-14, headY - 8);
    ctx.quadraticCurveTo(-6, headY - 14, 0, headY - 7);
    ctx.quadraticCurveTo(8, headY - 15, 14, headY - 8);
    ctx.quadraticCurveTo(0, headY - 16, -14, headY - 8);
    ctx.fill();

    // --- Safari Explorer Hat with Dynamic Bounce ---
    const hatBaseY = headY - 12 - hatBounce * 0.4;
    // Hat Brim
    ctx.fillStyle = '#d35400';
    ctx.strokeStyle = '#6e2c00';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, hatBaseY, 26, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Hat Crown
    ctx.fillStyle = '#e67e22';
    ctx.beginPath();
    ctx.arc(0, hatBaseY - 2, 14, Math.PI, 0);
    ctx.fill();
    ctx.stroke();

    // Green Ribbon Band
    ctx.fillStyle = '#27ae60';
    ctx.fillRect(-14, hatBaseY - 5, 28, 4);

    // Gold Compass Badge on Hat
    ctx.fillStyle = '#ffca28';
    ctx.strokeStyle = '#b7950b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, hatBaseY - 8, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // --- Right Arm (Front) with Magnifying Glass / Adventurer Gear ---
    ctx.save();
    ctx.rotate(armAngle);
    ctx.strokeStyle = '#1e88e5';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(14, -60);
    ctx.lineTo(22, -45);
    ctx.stroke();
    // Hand
    ctx.fillStyle = '#ffd0a8';
    ctx.beginPath();
    ctx.arc(22, -45, 4, 0, Math.PI * 2);
    ctx.fill();

    // Magnifying glass rim
    ctx.strokeStyle = '#f1c40f';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(27, -50, 7.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(129, 212, 250, 0.65)';
    ctx.fill();
    ctx.stroke();

    // Glass handle
    ctx.strokeStyle = '#5d4037';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(22, -45);
    ctx.lineTo(19, -38);
    ctx.stroke();
    ctx.restore();
  }
}

// Export to window
window.Player = Player;
