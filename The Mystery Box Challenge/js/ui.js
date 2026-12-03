/**
 * THE MYSTERY BOX CHALLENGE - UI & Audio System
 * Manages game scenes, HUD updates, modal dialogues, offline Web Audio SFX,
 * Level 1 Inventory Inspection, and Level 2 Predict & Reveal Probability Tracking.
 */

// ============================================================================
// 1. GAME AUDIO SYSTEM
// AudioManager is implemented in js/audio.js with procedural BGM, SFX & volume controls.
// ============================================================================
const GameAudio = window.AudioManager || window.GameAudio;

// ============================================================================
// 2. UI & SCENE MANAGER
// ============================================================================
class GameUI {
  constructor(gameWorld) {
    this.world = gameWorld;
    this.audio = window.gameAudio || (window.AudioManager ? new window.AudioManager() : new GameAudio());
    window.gameAudio = this.audio;
    window.gameUI = this;

    this.currentScene = 'start';
    this.currentLevel = 1;
    this.isTransitioning = false;
    this.toastTimer = null;

    // General Level & Probability State
    this.inventory = { red: 3, blue: 2, green: 1 };
    this.probEngine = new ProbabilityEngine(this.inventory);

    // Level 1 State
    this.questions = this.probEngine.generateLevel1Questions();
    this.totalQuestions = this.questions.length;
    this.currentQuestionIdx = 0;
    this.score = 0;
    this.correctAnswers = 0;
    this.answered = false;
    this.level1Complete = false;

    // Overall Game Stats Tracking Across All 3 Levels
    this.l1Correct = 0;
    this.l1Incorrect = 0;
    this.l2Correct = 0;
    this.l2Incorrect = 0;
    this.l3Correct = 0;
    this.l3Incorrect = 0;

    // Level 2 State (Predict & Reveal)
    this.level2Inventory = { red: 3, blue: 2, green: 1 };
    this.initialLevel2Inventory = { red: 3, blue: 2, green: 1 };
    this.level2DrawHistory = [];
    this.selectedPrediction = null; // 'red' | 'blue' | 'green'
    this.isDrawing = false;
    this.requiredDraws = 5;
    this.level2Correct = 0;
    this.level2Complete = false;
    this.level3Unlocked = false;

    // Level 3 State (Conditional Probability Without Replacement)
    this.level3Challenges = [];
    this.currentL3Idx = 0;
    this.l3Correct = 0;
    this.l3Answered = false;
    this.level3Complete = false;

    // Core Screens & Navigation
    this.startScreen = document.getElementById('start-screen');
    this.gameHud = document.getElementById('game-hud');
    this.controlsHint = document.getElementById('game-controls-hint');
    this.sceneCurtain = document.getElementById('scene-curtain');

    // Level 1 DOM Elements
    this.inventoryPanel = document.getElementById('inventory-panel');
    this.challengePanel = document.getElementById('challenge-panel');
    this.stepBadge = document.getElementById('challenge-step-badge');
    this.questionText = document.getElementById('challenge-question-text');
    this.optionsContainer = document.getElementById('challenge-options');
    this.feedbackBox = document.getElementById('challenge-feedback');
    this.feedbackIcon = document.getElementById('feedback-icon');
    this.feedbackText = document.getElementById('feedback-text');
    this.btnNext = document.getElementById('btn-next-question');
    this.btnNextText = document.getElementById('btn-next-text');
    this.screenFlash = document.getElementById('screen-feedback-flash');

    // Level 2 DOM Elements
    this.predictPanel = document.getElementById('predict-panel');
    this.predictStepBadge = document.getElementById('predict-step-badge');
    this.btnPredRed = document.getElementById('btn-pred-red');
    this.btnPredBlue = document.getElementById('btn-pred-blue');
    this.btnPredGreen = document.getElementById('btn-pred-green');
    this.btnDrawBall = document.getElementById('btn-draw-ball');
    this.drawRevealCard = document.getElementById('draw-reveal-card');
    this.revealBallSphere = document.getElementById('reveal-ball-sphere');
    this.revealBallTitle = document.getElementById('reveal-ball-title');
    this.revealResultMsg = document.getElementById('reveal-result-msg');
    this.predOddsRed = document.getElementById('pred-odds-red');
    this.predOddsBlue = document.getElementById('pred-odds-blue');
    this.predOddsGreen = document.getElementById('pred-odds-green');
    this.trackerDrawCount = document.getElementById('tracker-draw-count');
    this.trackerExplanation = document.getElementById('tracker-explanation');

    // Table Cells
    this.tdRedCount = document.getElementById('td-red-count');
    this.tdRedExp = document.getElementById('td-red-exp');
    this.tdRedTheo = document.getElementById('td-red-theo');
    this.tdBlueCount = document.getElementById('td-blue-count');
    this.tdBlueExp = document.getElementById('td-blue-exp');
    this.tdBlueTheo = document.getElementById('td-blue-theo');
    this.tdGreenCount = document.getElementById('td-green-count');
    this.tdGreenExp = document.getElementById('td-green-exp');
    this.tdGreenTheo = document.getElementById('td-green-theo');

    // Modals
    this.modalComplete = document.getElementById('modal-level-complete');
    this.btnCompleteNext = document.getElementById('btn-complete-next');
    this.btnCompleteReplay = document.getElementById('btn-complete-replay');
    this.completeCorrectCount = document.getElementById('complete-correct-count');
    this.completeAccuracy = document.getElementById('complete-accuracy');
    this.completeScoreAdded = document.getElementById('complete-score-added');

    this.modalLevel2Complete = document.getElementById('modal-level2-complete');
    this.btnComplete2Next = document.getElementById('btn-complete2-next');
    this.btnComplete2Replay = document.getElementById('btn-complete2-replay');
    this.complete2CorrectCount = document.getElementById('complete2-correct-count');
    this.complete2Accuracy = document.getElementById('complete2-accuracy');
    this.complete2ScoreAdded = document.getElementById('complete2-score-added');

    // Level 3 DOM Elements
    this.conditionalPanel = document.getElementById('conditional-panel');
    this.conditionalStepBadge = document.getElementById('conditional-step-badge');
    this.l3RemovedTray = document.getElementById('l3-removed-tray');
    this.l3CountRed = document.getElementById('l3-count-red');
    this.l3CountBlue = document.getElementById('l3-count-blue');
    this.l3CountGreen = document.getElementById('l3-count-green');
    this.l3CountTotal = document.getElementById('l3-count-total');
    this.conditionalQuestionText = document.getElementById('conditional-question-text');
    this.conditionalOptions = document.getElementById('conditional-options');
    this.conditionalFeedback = document.getElementById('conditional-feedback');
    this.conditionalFeedbackIcon = document.getElementById('conditional-feedback-icon');
    this.conditionalFeedbackFormula = document.getElementById('conditional-feedback-formula');
    this.conditionalFeedbackText = document.getElementById('conditional-feedback-text');
    this.btnNextConditional = document.getElementById('btn-next-conditional');
    this.btnNextCondText = document.getElementById('btn-next-cond-text');

    // Grand Victory Modal Elements
    this.modalGrandVictory = document.getElementById('modal-grand-victory');
    this.grandTotalScore = document.getElementById('grand-total-score');
    this.grandCorrectCount = document.getElementById('grand-correct-count');
    this.grandIncorrectCount = document.getElementById('grand-incorrect-count');
    this.grandAccuracy = document.getElementById('grand-accuracy');
    this.grandStarsText = document.getElementById('grand-stars-text');
    this.btnGrandReplayAll = document.getElementById('btn-grand-replay-all');
    this.btnGrandMenu = document.getElementById('btn-grand-menu');
    this.btnGrandReplayL3 = document.getElementById('btn-grand-replay-l3');

    // HUD Elements
    this.stageTitle = document.getElementById('stage-title');
    this.hudLevelBadge = document.getElementById('hud-level-badge');
    this.hudScoreStars = document.getElementById('hud-score-stars');
    this.progressFill = document.getElementById('hud-progress-fill');
    this.progressText = document.getElementById('hud-progress-text');
    this.scoreCoins = document.getElementById('hud-score-coins');

    // Header buttons
    this.btnStartGame = document.getElementById('btn-start-game');
    this.btnHowToPlay = document.getElementById('btn-how-to-play');
    this.btnSoundToggle = document.getElementById('btn-sound-toggle');
    this.btnHudSound = document.getElementById('btn-hud-sound');
    this.btnHudPause = document.getElementById('btn-hud-pause');

    this.modalHow = document.getElementById('modal-how-to-play');
    this.btnCloseModal = document.getElementById('btn-close-modal');
    this.btnHowGotIt = document.getElementById('btn-how-got-it');

    this.modalPause = document.getElementById('modal-pause');
    this.btnPauseResume = document.getElementById('btn-pause-resume');
    this.btnPauseRestart = document.getElementById('btn-pause-restart');
    this.btnPauseMenu = document.getElementById('btn-pause-menu');

    this.toastChest = document.getElementById('toast-chest-interact');
    this.startSoundIcon = document.getElementById('start-sound-icon');
    this.startSoundText = document.getElementById('start-sound-text');
    this.hudSoundIcon = document.getElementById('hud-sound-icon');

    // Master Volume & Sound Popover Elements
    this.hudSoundWrapper = document.getElementById('hud-sound-wrapper');
    this.volumePopover = document.getElementById('volume-popover');
    this.masterVolumeSlider = document.getElementById('master-volume-slider');
    this.volumePctLabel = document.getElementById('volume-pct-label');
    this.btnVolMuteToggle = document.getElementById('btn-vol-mute-toggle');

    this.bindEvents();
    this.initLevel1UI();
    this.syncAudioUI();
  }

  bindEvents() {
    // Menu Buttons: Start Game initializes audio context & starts background music
    this.btnStartGame.addEventListener('click', () => {
      this.audio.ensureResumed();
      this.audio.playClick();
      this.audio.startMusic();
      this.transitionToGame();
    });

    this.btnHowToPlay.addEventListener('click', () => {
      this.audio.playClick();
      this.openHowToPlay();
    });

    this.btnSoundToggle.addEventListener('click', () => {
      this.toggleSound();
    });

    // HUD Speaker Button: Click toggles mute/unmute & reveals volume popover
    this.btnHudSound.addEventListener('click', (e) => {
      e.stopPropagation();
      this.toggleSound();
      if (this.volumePopover) {
        this.volumePopover.classList.remove('popover-hidden');
      }
    });

    // Master Volume Slider: 0% to 100% controls both BGM and SFX simultaneously
    if (this.masterVolumeSlider) {
      this.masterVolumeSlider.addEventListener('input', (e) => {
        const val = parseInt(e.target.value, 10) / 100;
        this.audio.setMasterVolume(val);
        this.syncAudioUI();
      });
      this.masterVolumeSlider.addEventListener('click', (e) => e.stopPropagation());
    }

    // Mini Mute/Unmute Toggle in Volume Popover
    if (this.btnVolMuteToggle) {
      this.btnVolMuteToggle.addEventListener('click', (e) => {
        e.stopPropagation();
        this.toggleSound();
      });
    }

    // Hover interaction for HUD Sound Wrapper & Volume Popover
    if (this.hudSoundWrapper && this.volumePopover) {
      let popoverTimer = null;
      this.hudSoundWrapper.addEventListener('mouseenter', () => {
        if (popoverTimer) clearTimeout(popoverTimer);
        this.volumePopover.classList.remove('popover-hidden');
      });
      this.hudSoundWrapper.addEventListener('mouseleave', () => {
        popoverTimer = setTimeout(() => {
          this.volumePopover.classList.add('popover-hidden');
        }, 450);
      });
      this.volumePopover.addEventListener('click', (e) => e.stopPropagation());
    }

    // Dismiss volume popover when clicking anywhere outside
    document.addEventListener('click', (e) => {
      if (this.volumePopover && !this.volumePopover.classList.contains('popover-hidden')) {
        if (this.hudSoundWrapper && !this.hudSoundWrapper.contains(e.target)) {
          this.volumePopover.classList.add('popover-hidden');
        }
      }
    });

    this.btnHudPause.addEventListener('click', () => {
      this.audio.playClick();
      this.togglePause();
    });

    window.addEventListener('keydown', (e) => {
      if (['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;

      if (e.key === 'Escape') {
        if (this.currentScene === 'game') {
          this.togglePause();
        } else if (!this.modalHow.classList.contains('modal-hidden')) {
          this.closeHowToPlay();
        }
      }
      if (e.key === 'm' || e.key === 'M') {
        this.toggleSound();
      }
    });

    this.btnCloseModal.addEventListener('click', () => {
      this.audio.playClick();
      this.closeHowToPlay();
    });

    this.btnHowGotIt.addEventListener('click', () => {
      this.audio.playClick();
      this.closeHowToPlay();
    });

    this.modalHow.addEventListener('click', (e) => {
      if (e.target === this.modalHow) {
        this.audio.playClick();
        this.closeHowToPlay();
      }
    });

    // Pause Actions
    this.btnPauseResume.addEventListener('click', () => {
      this.audio.playClick();
      this.resumeGame();
    });

    this.btnPauseRestart.addEventListener('click', () => {
      this.audio.playClick();
      this.restartStage();
    });

    this.btnPauseMenu.addEventListener('click', () => {
      this.audio.playClick();
      this.transitionToMenu();
    });

    // Level 1 Actions
    this.btnNext.addEventListener('click', () => {
      this.audio.playClick();
      this.handleNextQuestion();
    });

    this.btnCompleteNext.addEventListener('click', () => {
      this.audio.playClick();
      this.modalComplete.classList.add('modal-hidden');
      this.startLevel2();
    });

    this.btnCompleteReplay.addEventListener('click', () => {
      this.audio.playClick();
      this.modalComplete.classList.add('modal-hidden');
      this.restartStage();
    });

    // Level 2 Actions: Prediction Button Selections
    this.btnPredRed.addEventListener('click', () => {
      this.selectPrediction('red');
    });

    this.btnPredBlue.addEventListener('click', () => {
      this.selectPrediction('blue');
    });

    this.btnPredGreen.addEventListener('click', () => {
      this.selectPrediction('green');
    });

    // Level 2 Action: Large DRAW Button
    this.btnDrawBall.addEventListener('click', () => {
      this.handleDraw();
    });

    // Level 2 Completion Actions
    this.btnComplete2Next.addEventListener('click', () => {
      this.audio.playClick();
      this.modalLevel2Complete.classList.add('modal-hidden');
      this.startLevel3();
    });

    this.btnComplete2Replay.addEventListener('click', () => {
      this.audio.playClick();
      this.modalLevel2Complete.classList.add('modal-hidden');
      this.startLevel2();
    });

    // Level 3 Action: Next Challenge Button
    if (this.btnNextConditional) {
      this.btnNextConditional.addEventListener('click', () => {
        this.audio.playClick();
        this.handleNextConditionalChallenge();
      });
    }

    // Grand Victory Action: Play Again, Main Menu & Replay Level 3
    if (this.btnGrandReplayAll) {
      this.btnGrandReplayAll.addEventListener('click', () => {
        this.audio.playClick();
        if (this.modalGrandVictory) this.modalGrandVictory.classList.add('modal-hidden');
        this.restartStage();
      });
    }

    if (this.btnGrandMenu) {
      this.btnGrandMenu.addEventListener('click', () => {
        this.audio.playClick();
        if (this.modalGrandVictory) this.modalGrandVictory.classList.add('modal-hidden');
        this.transitionToMenu();
      });
    }

    if (this.btnGrandReplayL3) {
      this.btnGrandReplayL3.addEventListener('click', () => {
        this.audio.playClick();
        if (this.modalGrandVictory) this.modalGrandVictory.classList.add('modal-hidden');
        this.startLevel3();
      });
    }
  }

  // =========================================================================
  // LEVEL 1: INVENTORY INSPECTION & BASIC PROBABILITY
  // =========================================================================
  initLevel1UI() {
    this.currentLevel = 1;
    if (this.hudLevelBadge) this.hudLevelBadge.textContent = 'LV 1';
    if (this.hudScoreStars) this.hudScoreStars.textContent = '0 / 3';
    if (this.stageTitle) {
      this.stageTitle.textContent = 'LEVEL 1: Inspect the Inventory';
    }
    this.updateInventoryCounts(this.inventory);
    this.updateProgressBar(0);
  }

  updateInventoryCounts(inv = this.inventory) {
    const elRed = document.getElementById('inv-count-red');
    const elBlue = document.getElementById('inv-count-blue');
    const elGreen = document.getElementById('inv-count-green');
    const elTotal = document.getElementById('inv-count-total');
    if (elRed) elRed.textContent = inv.red;
    if (elBlue) elBlue.textContent = inv.blue;
    if (elGreen) elGreen.textContent = inv.green;
    if (elTotal) elTotal.textContent = inv.red + inv.blue + inv.green;
  }

  updateProgressBar(pct) {
    if (this.progressFill) this.progressFill.style.width = `${pct}%`;
    if (this.progressText) this.progressText.textContent = `${pct}%`;
  }

  onChestOpened() {
    if (this.currentLevel === 1) {
      if (this.inventoryPanel) this.inventoryPanel.classList.remove('scene-hidden');
      if (this.challengePanel && this.challengePanel.classList.contains('scene-hidden')) {
        this.challengePanel.classList.remove('scene-hidden');
        this.loadQuestion(this.currentQuestionIdx);
      }
    }
  }

  loadQuestion(idx) {
    if (idx >= this.totalQuestions) {
      this.showLevelComplete();
      return;
    }

    const q = this.questions[idx];
    this.answered = false;

    this.stepBadge.textContent = `QUESTION ${idx + 1} OF ${this.totalQuestions}`;
    this.questionText.innerHTML = q.prompt;

    this.optionsContainer.innerHTML = '';
    q.options.forEach((optText) => {
      const btn = document.createElement('button');
      btn.className = 'btn-choice';
      btn.setAttribute('type', 'button');
      btn.innerHTML = `
        <span class="choice-3d-shadow"></span>
        <span class="choice-3d-edge"></span>
        <span class="choice-3d-face">${optText}</span>
      `;
      btn.addEventListener('click', () => {
        this.handleAnswer(optText, btn, q);
      });
      this.optionsContainer.appendChild(btn);
    });

    this.feedbackBox.className = 'challenge-feedback feedback-hidden';
    this.btnNext.classList.add('btn-hidden');

    const progressPct = Math.round((idx / this.totalQuestions) * 100);
    this.updateProgressBar(progressPct);
  }

  handleAnswer(selectedOpt, btnElement, q) {
    if (this.answered) return;
    this.answered = true;

    const isCorrect = (selectedOpt === q.correctAnswer);
    const allButtons = this.optionsContainer.querySelectorAll('.btn-choice');

    allButtons.forEach((b) => {
      b.disabled = true;
    });

    if (isCorrect) {
      btnElement.classList.add('opt-correct');
      this.audio.playCorrect();
      this.flashScreen('green');

      this.l1Correct++;
      this.correctAnswers++;
      this.score += 250;
      this.animateScore();

      this.feedbackBox.className = 'challenge-feedback';
      this.feedbackIcon.textContent = '✨';
      this.feedbackText.innerHTML = `<strong>CORRECT!</strong> ${q.explanation}`;
    } else {
      btnElement.classList.add('opt-wrong');
      this.audio.playWrong();
      this.flashScreen('red');

      this.l1Incorrect++;

      allButtons.forEach((b) => {
        const face = b.querySelector('.choice-3d-face');
        if (face && face.textContent.trim() === q.correctAnswer) {
          b.classList.add('opt-correct');
        }
      });

      this.feedbackBox.className = 'challenge-feedback feedback-wrong';
      this.feedbackIcon.textContent = '❌';
      this.feedbackText.innerHTML = `<strong>NOT QUITE!</strong> Correct answer is <strong>${q.correctAnswer}</strong>. ${q.explanation}`;
    }

    this.btnNext.classList.remove('btn-hidden');
    if (this.currentQuestionIdx + 1 < this.totalQuestions) {
      this.btnNextText.textContent = 'NEXT QUESTION ▶';
    } else {
      this.btnNextText.textContent = 'COMPLETE LEVEL 1 ▶';
    }
  }

  handleNextQuestion() {
    this.currentQuestionIdx++;
    if (this.currentQuestionIdx < this.totalQuestions) {
      this.loadQuestion(this.currentQuestionIdx);
    } else {
      this.updateProgressBar(100);
      this.showLevelComplete();
    }
  }

  showLevelComplete() {
    this.level1Complete = true;
    this.audio.playLevelComplete();
    if (this.hudScoreStars) this.hudScoreStars.textContent = '1 / 3';

    if (this.completeCorrectCount) {
      this.completeCorrectCount.textContent = `${this.correctAnswers} / ${this.totalQuestions}`;
    }
    if (this.completeAccuracy) {
      const acc = Math.round((this.correctAnswers / this.totalQuestions) * 100);
      this.completeAccuracy.textContent = `${acc}%`;
    }
    if (this.completeScoreAdded) {
      this.completeScoreAdded.textContent = `+${this.correctAnswers * 250}`;
    }

    if (this.modalComplete) {
      this.modalComplete.classList.remove('modal-hidden');
    }
  }

  // =========================================================================
  // LEVEL 2: PREDICT AND REVEAL (PROBABILITY IN ACTION)
  // =========================================================================
  startLevel2() {
    this.currentLevel = 2;
    this.audio.playTransition();
    if (this.hudLevelBadge) this.hudLevelBadge.textContent = 'LV 2';

    // Reset Level 2 state
    this.level2Inventory = { red: 3, blue: 2, green: 1 };
    this.level2DrawHistory = [];
    this.selectedPrediction = null;
    this.isDrawing = false;
    this.level2Correct = 0;

    // Update HUD Stage Title & Progress
    if (this.stageTitle) {
      this.stageTitle.textContent = 'LEVEL 2: Predict and Reveal';
    }
    this.updateProgressBar(0);

    // Switch panels smoothly
    if (this.challengePanel) this.challengePanel.classList.add('scene-hidden');
    if (this.inventoryPanel) this.inventoryPanel.classList.remove('scene-hidden');
    if (this.predictPanel) this.predictPanel.classList.remove('scene-hidden');
    if (this.drawRevealCard) this.drawRevealCard.classList.add('reveal-hidden');

    // Deselect buttons and update odds
    this.clearPredictionSelection();
    this.updateInventoryCounts(this.level2Inventory);
    this.updateLevel2Tracker();
    this.updatePredictionOddsBadges();

    // World animation: close chest ready for draws
    this.world.chest.state = 'closed';
    this.world.chest.lidAngle = 0;
    this.world.chest.targetLidAngle = 0;
    this.world.balls = [];

    if (this.toastChest) {
      const msg = this.toastChest.querySelector('.toast-msg');
      if (msg) msg.textContent = 'Level 2: Select a prediction and press DRAW BALL!';
      this.showChestToast();
    }
  }

  selectPrediction(color) {
    if (this.isDrawing) return;
    this.audio.playClick();
    this.clearPredictionSelection();

    this.selectedPrediction = color;
    if (color === 'red') this.btnPredRed.classList.add('pred-selected');
    if (color === 'blue') this.btnPredBlue.classList.add('pred-selected');
    if (color === 'green') this.btnPredGreen.classList.add('pred-selected');

    if (this.trackerExplanation) {
      this.trackerExplanation.innerHTML = `You predicted: <strong>${color.toUpperCase()}</strong>. Press <strong>DRAW BALL!</strong> to test probability!`;
    }
  }

  clearPredictionSelection() {
    this.btnPredRed.classList.remove('pred-selected');
    this.btnPredBlue.classList.remove('pred-selected');
    this.btnPredGreen.classList.remove('pred-selected');
    this.selectedPrediction = null;
  }

  updatePredictionOddsBadges() {
    if (this.predOddsRed) this.predOddsRed.textContent = `${this.level2Inventory.red} in Box`;
    if (this.predOddsBlue) this.predOddsBlue.textContent = `${this.level2Inventory.blue} in Box`;
    if (this.predOddsGreen) this.predOddsGreen.textContent = `${this.level2Inventory.green} in Box`;
  }

  // Handle Player Pressing Large Animated DRAW Button
  handleDraw() {
    if (this.isDrawing) return;

    // Check if player selected a prediction
    if (!this.selectedPrediction) {
      this.audio.playWrong();
      if (this.trackerExplanation) {
        this.trackerExplanation.innerHTML = `⚠️ <strong>Please choose a prediction (RED, BLUE, or GREEN)</strong> before drawing!`;
      }
      return;
    }

    // Check if balls remain in inventory; restock if empty
    const totalRemaining = Object.values(this.level2Inventory).reduce((a, b) => a + b, 0);
    if (totalRemaining <= 0) {
      this.level2Inventory = { red: 3, blue: 2, green: 1 };
      this.updateInventoryCounts(this.level2Inventory);
      this.updatePredictionOddsBadges();
    }

    this.isDrawing = true;

    // 1. Fair Random Draw strictly weighted by remaining inventory counts
    const drawnColor = this.probEngine.drawBallFromInventory(this.level2Inventory);

    // 2. Animate drawn ball emerging from chest
    this.world.spawnDrawnBall(drawnColor, () => {
      this.onBallRevealed(drawnColor);
    });
  }

  onBallRevealed(drawnColor) {
    // Record result
    this.level2DrawHistory.push(drawnColor);
    const isCorrect = (this.selectedPrediction === drawnColor);

    // Update Inventory Panel
    this.updateInventoryCounts(this.level2Inventory);
    this.updatePredictionOddsBadges();

    // Reward / Feedback
    if (isCorrect) {
      this.level2Correct++;
      this.l2Correct++;
      this.score += 300;
      this.animateScore();
      this.audio.playCorrect();
      this.flashScreen('green');
    } else {
      this.l2Incorrect++;
      this.audio.playWrong();
      this.flashScreen('red');
    }

    // Display Result Reveal Spotlight Card
    if (this.drawRevealCard) {
      this.drawRevealCard.classList.remove('reveal-hidden');
      this.revealBallSphere.className = `reveal-ball-sphere ball-${drawnColor}`;
      this.revealBallTitle.textContent = `REVEALED: ${drawnColor.toUpperCase()} BALL!`;

      if (isCorrect) {
        this.revealResultMsg.className = 'reveal-correct';
        this.revealResultMsg.innerHTML = `Your Prediction: <strong>${this.selectedPrediction.toUpperCase()}</strong> (CORRECT! +300 pts)`;
      } else {
        this.revealResultMsg.className = 'reveal-wrong';
        this.revealResultMsg.innerHTML = `Your Prediction: <strong>${this.selectedPrediction.toUpperCase()}</strong> (INCORRECT)`;
      }
    }

    // Update Probability Tracking Table & Explanation
    this.updateLevel2Tracker();

    // Update progress bar
    const progressPct = Math.round((this.level2DrawHistory.length / this.requiredDraws) * 100);
    this.updateProgressBar(progressPct);

    // Step badge
    if (this.predictStepBadge) {
      this.predictStepBadge.textContent = `DRAW ${this.level2DrawHistory.length} OF ${this.requiredDraws}`;
    }

    // Reset prediction for next draw
    this.clearPredictionSelection();
    this.isDrawing = false;

    // Check Level 2 Completion
    if (this.level2DrawHistory.length >= this.requiredDraws) {
      setTimeout(() => {
        this.showLevel2Complete();
      }, 1000);
    }
  }

  updateLevel2Tracker() {
    const exp = this.probEngine.getExperimentalFrequencies(this.level2DrawHistory);
    const theo = this.probEngine.getTheoreticalProbabilities(this.initialLevel2Inventory);

    if (this.trackerDrawCount) {
      this.trackerDrawCount.textContent = `Total Draws: ${exp.totalDraws} / ${this.requiredDraws}`;
    }

    // Red Row
    if (this.tdRedCount) this.tdRedCount.textContent = `${exp.counts.red}`;
    if (this.tdRedExp) this.tdRedExp.textContent = `${exp.frequencies.red.pct} (${exp.frequencies.red.fraction})`;
    if (this.tdRedTheo) this.tdRedTheo.textContent = `${theo.red.pct} (${theo.red.fraction})`;

    // Blue Row
    if (this.tdBlueCount) this.tdBlueCount.textContent = `${exp.counts.blue}`;
    if (this.tdBlueExp) this.tdBlueExp.textContent = `${exp.frequencies.blue.pct} (${exp.frequencies.blue.fraction})`;
    if (this.tdBlueTheo) this.tdBlueTheo.textContent = `${theo.blue.pct} (${theo.blue.fraction})`;

    // Green Row
    if (this.tdGreenCount) this.tdGreenCount.textContent = `${exp.counts.green}`;
    if (this.tdGreenExp) this.tdGreenExp.textContent = `${exp.frequencies.green.pct} (${exp.frequencies.green.fraction})`;
    if (this.tdGreenTheo) this.tdGreenTheo.textContent = `${theo.green.pct} (${theo.green.fraction})`;

    // Educational Comparison Explanation
    if (this.trackerExplanation) {
      this.trackerExplanation.textContent = this.probEngine.generateComparisonExplanation(
        this.level2DrawHistory,
        this.initialLevel2Inventory
      );
    }
  }

  showLevel2Complete() {
    this.level2Complete = true;
    this.level3Unlocked = true;
    this.audio.playLevelComplete();
    if (this.hudScoreStars) this.hudScoreStars.textContent = '2 / 3';

    if (this.complete2CorrectCount) {
      this.complete2CorrectCount.textContent = `${this.level2Correct} / ${this.requiredDraws}`;
    }
    if (this.complete2Accuracy) {
      const acc = Math.round((this.level2Correct / this.requiredDraws) * 100);
      this.complete2Accuracy.textContent = `${acc}%`;
    }
    if (this.complete2ScoreAdded) {
      this.complete2ScoreAdded.textContent = `+${this.level2Correct * 300}`;
    }

    if (this.modalLevel2Complete) {
      this.modalLevel2Complete.classList.remove('modal-hidden');
    }
  }

  // =========================================================================
  // LEVEL 3: CONDITIONAL PROBABILITY (WITHOUT REPLACEMENT)
  // =========================================================================
  startLevel3() {
    this.currentLevel = 3;
    this.audio.playTransition();
    if (this.hudLevelBadge) this.hudLevelBadge.textContent = 'LV 3';

    // Reset Level 3 state
    this.level3Challenges = this.probEngine.generateLevel3Challenges();
    this.currentL3Idx = 0;
    this.l3Correct = 0;
    this.l3Answered = false;

    // Update HUD
    if (this.stageTitle) {
      this.stageTitle.textContent = 'LEVEL 3: Conditional Probability';
    }
    this.updateProgressBar(0);

    // Switch panels
    if (this.challengePanel) this.challengePanel.classList.add('scene-hidden');
    if (this.predictPanel) this.predictPanel.classList.add('scene-hidden');
    if (this.inventoryPanel) this.inventoryPanel.classList.remove('scene-hidden');
    if (this.conditionalPanel) this.conditionalPanel.classList.remove('scene-hidden');

    if (this.toastChest) {
      const msg = this.toastChest.querySelector('.toast-msg');
      if (msg) msg.textContent = 'Level 3: Conditional Probability — Balls removed without replacement!';
      this.showChestToast();
    }

    // Load first challenge
    this.loadConditionalChallenge(0);
  }

  loadConditionalChallenge(idx) {
    if (idx >= this.level3Challenges.length) {
      this.showGrandVictory();
      return;
    }

    this.currentL3Idx = idx;
    this.l3Answered = false;
    const ch = this.level3Challenges[idx];

    // 1. Update Step Badge
    if (this.conditionalStepBadge) {
      this.conditionalStepBadge.textContent = `CHALLENGE ${idx + 1} OF ${this.level3Challenges.length} (${ch.difficulty.toUpperCase()})`;
    }

    // 2. Hide previous feedback and Next button
    if (this.conditionalFeedback) {
      this.conditionalFeedback.className = 'challenge-feedback feedback-hidden';
    }
    if (this.btnNextConditional) {
      this.btnNextConditional.classList.add('btn-hidden');
      if (this.btnNextCondText) {
        this.btnNextCondText.textContent = (idx === this.level3Challenges.length - 1)
          ? 'VIEW FINAL VICTORY 🏆'
          : 'NEXT CHALLENGE ▶';
      }
    }

    // 3. Update Step 1 "Removed Balls Tray"
    if (this.l3RemovedTray) {
      this.l3RemovedTray.innerHTML = '';
      ch.removedBalls.forEach((col, i) => {
        const item = document.createElement('div');
        item.className = 'tray-ball-item';
        item.innerHTML = `<span class="inv-ball ball-${col}"></span> <span>Draw #${i + 1}: ${col.toUpperCase()}</span>`;
        this.l3RemovedTray.appendChild(item);
      });
    }

    // 4. Update Step 2 "Updated Remaining Counts" (in card and main HUD)
    if (this.l3CountRed) this.l3CountRed.textContent = ch.updatedInventory.red;
    if (this.l3CountBlue) this.l3CountBlue.textContent = ch.updatedInventory.blue;
    if (this.l3CountGreen) this.l3CountGreen.textContent = ch.updatedInventory.green;
    if (this.l3CountTotal) this.l3CountTotal.textContent = ch.newTotal;
    this.updateInventoryCounts(ch.updatedInventory);

    // 5. World Animation: Animate the removed ball(s) emerging from chest and arcing away
    this.world.animateBallRemoval(ch.removedBalls, () => {
      // Visual ground remaining balls
      this.world.refreshRemainingBallsVisual(ch.updatedInventory);
    });

    // 6. Update Question Text
    if (this.conditionalQuestionText) {
      this.conditionalQuestionText.innerHTML = ch.prompt;
    }

    // 7. Render 3 Options Buttons
    if (this.conditionalOptions) {
      this.conditionalOptions.innerHTML = '';
      ch.options.forEach(opt => {
        const btn = document.createElement('button');
        btn.className = 'btn-choice';
        btn.setAttribute('type', 'button');
        btn.innerHTML = `
          <span class="choice-3d-shadow"></span>
          <span class="choice-3d-edge"></span>
          <span class="choice-3d-face">${opt}</span>
        `;
        btn.addEventListener('click', () => {
          this.handleConditionalAnswer(opt, btn, ch);
        });
        this.conditionalOptions.appendChild(btn);
      });
    }
  }

  handleConditionalAnswer(selected, button, challenge) {
    if (this.l3Answered) return;
    this.l3Answered = true;

    // Disable all options buttons to prevent re-answering
    const allButtons = this.conditionalOptions.querySelectorAll('.btn-choice');
    allButtons.forEach(b => b.setAttribute('disabled', 'true'));

    const isCorrect = (selected === challenge.correctAnswer);

    if (isCorrect) {
      this.l3Correct++;
      this.score += 350;
      this.animateScore();
      this.audio.playCorrect();
      this.flashScreen('green');

      button.classList.add('opt-correct');
      if (this.conditionalFeedback) {
        this.conditionalFeedback.className = 'challenge-feedback';
      }
      if (this.conditionalFeedbackIcon) {
        this.conditionalFeedbackIcon.textContent = '🌟';
      }
      if (this.conditionalFeedbackFormula) {
        this.conditionalFeedbackFormula.textContent = challenge.formula;
      }
      if (this.conditionalFeedbackText) {
        this.conditionalFeedbackText.innerHTML = `<strong>CORRECT! (+350 pts)</strong><br>${challenge.explanation}`;
      }
    } else {
      this.l3Incorrect++;
      this.audio.playWrong();
      this.flashScreen('red');

      button.classList.add('opt-wrong');
      // Highlight the correct answer button
      allButtons.forEach(b => {
        const faceText = b.querySelector('.choice-3d-face');
        if (faceText && faceText.textContent.trim() === challenge.correctAnswer) {
          b.classList.add('opt-correct');
        }
      });

      if (this.conditionalFeedback) {
        this.conditionalFeedback.className = 'challenge-feedback feedback-wrong';
      }
      if (this.conditionalFeedbackIcon) {
        this.conditionalFeedbackIcon.textContent = '❌';
      }
      if (this.conditionalFeedbackFormula) {
        this.conditionalFeedbackFormula.textContent = challenge.formula;
      }
      if (this.conditionalFeedbackText) {
        this.conditionalFeedbackText.innerHTML = `<strong>Incorrect.</strong> Correct answer is <strong>${challenge.correctAnswer}</strong>.<br>${challenge.explanation}`;
      }
    }

    // Update progress bar
    const progress = Math.round(((this.currentL3Idx + 1) / this.level3Challenges.length) * 100);
    this.updateProgressBar(progress);

    // Reveal Next Challenge Button
    if (this.btnNextConditional) {
      this.btnNextConditional.classList.remove('btn-hidden');
    }
  }

  handleNextConditionalChallenge() {
    this.loadConditionalChallenge(this.currentL3Idx + 1);
  }

  showGrandVictory() {
    this.level3Complete = true;
    this.audio.playVictory();

    if (this.conditionalPanel) {
      this.conditionalPanel.classList.add('scene-hidden');
    }

    const totalCorrect = this.l1Correct + this.l2Correct + this.l3Correct;
    const totalIncorrect = this.l1Incorrect + this.l2Incorrect + this.l3Incorrect;
    const totalAttempts = totalCorrect + totalIncorrect;
    const accuracy = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 100;

    let stars = 3;
    if (accuracy < 60) stars = 1;
    else if (accuracy < 80) stars = 2;

    if (this.grandTotalScore) this.grandTotalScore.textContent = this.score.toLocaleString();
    if (this.grandCorrectCount) this.grandCorrectCount.textContent = `${totalCorrect}`;
    if (this.grandIncorrectCount) this.grandIncorrectCount.textContent = `${totalIncorrect}`;
    if (this.grandAccuracy) this.grandAccuracy.textContent = `${accuracy}%`;
    if (this.grandStarsText) this.grandStarsText.textContent = `${stars} / 3 ${'⭐'.repeat(stars)}`;
    if (this.hudScoreStars) this.hudScoreStars.textContent = `${stars} / 3`;

    if (this.modalGrandVictory) {
      const starImgs = this.modalGrandVictory.querySelectorAll('.victory-star');
      starImgs.forEach((star, idx) => {
        if (idx < stars) {
          star.style.opacity = '1';
          star.style.filter = 'drop-shadow(0 0 10px #ffd54f)';
        } else {
          star.style.opacity = '0.35';
          star.style.filter = 'grayscale(100%)';
        }
      });
      this.modalGrandVictory.classList.remove('modal-hidden');
    }
  }

  showLevel3UnlockedToast() {
    if (this.toastChest) {
      const msg = this.toastChest.querySelector('.toast-msg');
      if (msg) msg.textContent = '🎉 Level 3 Unlocked: The Master Probability Challenge!';
      this.showChestToast();
    }
  }

  // =========================================================================
  // UTILITIES & FEEDBACK
  // =========================================================================
  flashScreen(type) {
    if (!this.screenFlash) return;
    this.screenFlash.className = `screen-flash-overlay flash-${type}`;
    setTimeout(() => {
      this.screenFlash.className = 'screen-flash-overlay';
    }, 450);
  }

  animateScore() {
    if (!this.scoreCoins) return;
    this.scoreCoins.textContent = this.score.toLocaleString();
    this.scoreCoins.classList.add('star-pulse-slow');
    if (this.audio && typeof this.audio.playCoinCollect === 'function') {
      this.audio.playCoinCollect();
    }
    setTimeout(() => {
      this.scoreCoins.classList.remove('star-pulse-slow');
    }, 800);
  }

  toggleSound() {
    const isEnabled = this.audio.toggle();
    this.syncAudioUI();
    return isEnabled;
  }

  syncAudioUI() {
    if (!this.audio) return;
    const isMuted = this.audio.isMuted();
    const vol = this.audio.getMasterVolume();
    const pct = isMuted ? 0 : Math.round(vol * 100);
    const icon = isMuted ? '🔇' : '🔊';
    const text = isMuted ? 'SOUND: OFF' : 'SOUND: ON';

    if (this.startSoundIcon) this.startSoundIcon.textContent = icon;
    if (this.startSoundText) this.startSoundText.textContent = text;
    if (this.hudSoundIcon) this.hudSoundIcon.textContent = icon;
    if (this.masterVolumeSlider) this.masterVolumeSlider.value = pct;
    if (this.volumePctLabel) this.volumePctLabel.textContent = `${pct}%`;
    if (this.btnVolMuteToggle) {
      this.btnVolMuteToggle.textContent = isMuted ? '🔇' : (pct > 50 ? '🔊' : '🔉');
    }
  }

  openHowToPlay() {
    this.modalHow.classList.remove('modal-hidden');
  }

  closeHowToPlay() {
    this.modalHow.classList.add('modal-hidden');
  }

  togglePause() {
    if (this.world.isPaused) {
      this.resumeGame();
    } else {
      this.pauseGame();
    }
  }

  pauseGame() {
    this.world.pause();
    this.audio.pauseMusic();
    this.audio.playPause();
    this.modalPause.classList.remove('modal-hidden');
  }

  resumeGame() {
    this.modalPause.classList.add('modal-hidden');
    this.world.resume();
    this.audio.resumeMusic();
    this.audio.playResume();
  }

  restartStage() {
    this.modalPause.classList.add('modal-hidden');
    if (this.modalComplete) this.modalComplete.classList.add('modal-hidden');
    if (this.modalLevel2Complete) this.modalLevel2Complete.classList.add('modal-hidden');
    if (this.modalGrandVictory) this.modalGrandVictory.classList.add('modal-hidden');

    this.currentLevel = 1;
    this.currentQuestionIdx = 0;
    this.score = 0;
    this.correctAnswers = 0;
    this.answered = false;
    this.l1Correct = 0;
    this.l1Incorrect = 0;
    this.l2Correct = 0;
    this.l2Incorrect = 0;
    this.l3Correct = 0;
    this.l3Incorrect = 0;
    this.inventory = { red: 3, blue: 2, green: 1 };
    this.questions = this.probEngine.generateLevel1Questions();
    this.totalQuestions = this.questions.length;

    this.animateScore();
    this.world.resetScene();
    this.world.resume();

    this.initLevel1UI();
    if (this.challengePanel) this.challengePanel.classList.add('scene-hidden');
    if (this.predictPanel) this.predictPanel.classList.add('scene-hidden');
    if (this.conditionalPanel) this.conditionalPanel.classList.add('scene-hidden');
    if (this.inventoryPanel) this.inventoryPanel.classList.add('scene-hidden');
  }

  transitionToGame() {
    if (this.isTransitioning) return;
    this.isTransitioning = true;

    this.score = 0;
    this.currentLevel = 1;
    this.currentQuestionIdx = 0;
    this.correctAnswers = 0;
    this.answered = false;
    this.l1Correct = 0;
    this.l1Incorrect = 0;
    this.l2Correct = 0;
    this.l2Incorrect = 0;
    this.l3Correct = 0;
    this.l3Incorrect = 0;
    this.inventory = { red: 3, blue: 2, green: 1 };
    this.questions = this.probEngine.generateLevel1Questions();
    this.totalQuestions = this.questions.length;

    this.animateScore();
    this.audio.ensureResumed();
    this.audio.startMusic();
    this.audio.playTransition();
    this.sceneCurtain.classList.add('curtain-closing');

    setTimeout(() => {
      this.startScreen.classList.add('scene-hidden');
      this.gameHud.classList.remove('scene-hidden');
      this.controlsHint.classList.remove('scene-hidden');

      this.currentScene = 'game';
      this.audio.playStart();
      this.initLevel1UI();

      this.sceneCurtain.classList.add('curtain-flash-active');

      setTimeout(() => {
        this.sceneCurtain.classList.remove('curtain-closing');
        setTimeout(() => {
          this.sceneCurtain.classList.remove('curtain-flash-active');
          this.isTransitioning = false;
        }, 350);
      }, 150);
    }, 600);
  }

  transitionToMenu() {
    if (this.isTransitioning) return;
    this.isTransitioning = true;

    this.audio.stopMusic();
    this.modalPause.classList.add('modal-hidden');
    if (this.modalComplete) this.modalComplete.classList.add('modal-hidden');
    if (this.modalLevel2Complete) this.modalLevel2Complete.classList.add('modal-hidden');
    if (this.modalGrandVictory) this.modalGrandVictory.classList.add('modal-hidden');

    this.audio.playTransition();
    this.sceneCurtain.classList.add('curtain-closing');

    setTimeout(() => {
      this.startScreen.classList.remove('scene-hidden');
      this.gameHud.classList.add('scene-hidden');
      this.controlsHint.classList.add('scene-hidden');
      if (this.challengePanel) this.challengePanel.classList.add('scene-hidden');
      if (this.predictPanel) this.predictPanel.classList.add('scene-hidden');
      if (this.conditionalPanel) this.conditionalPanel.classList.add('scene-hidden');
      if (this.inventoryPanel) this.inventoryPanel.classList.add('scene-hidden');

      this.world.resetScene();
      this.world.resume();
      this.currentScene = 'start';

      setTimeout(() => {
        this.sceneCurtain.classList.remove('curtain-closing');
        this.isTransitioning = false;
      }, 150);
    }, 600);
  }

  showChestToast() {
    if (this.toastTimer) {
      clearTimeout(this.toastTimer);
    }
    this.toastChest.classList.remove('toast-hidden');
    this.toastTimer = setTimeout(() => {
      this.toastChest.classList.add('toast-hidden');
    }, 3200);
  }
}

// Export to window
window.GameUI = GameUI;
window.GameAudio = GameAudio;
