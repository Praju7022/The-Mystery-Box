/**
 * THE MYSTERY BOX CHALLENGE - Probability Engine
 * Handles dynamic mathematical probability calculations based on actual chest inventory.
 * Supports single draws, OR conditions, NOT conditions, and impossible events.
 */

class ProbabilityEngine {
  constructor(initialInventory = { red: 3, blue: 2, green: 1 }) {
    this.inventory = { ...initialInventory };
  }

  // Greatest common divisor for fraction reduction
  static gcd(a, b) {
    a = Math.abs(a);
    b = Math.abs(b);
    while (b) {
      const t = b;
      b = a % b;
      a = t;
    }
    return a;
  }

  // Format fraction as irreducible a/b, 0, or 1
  static formatFraction(num, den) {
    if (den === 0) return '0';
    if (num === 0) return '0';
    if (num === den) return '1';
    const divisor = ProbabilityEngine.gcd(num, den);
    const reducedNum = num / divisor;
    const reducedDen = den / divisor;
    if (reducedDen === 1) return `${reducedNum}`;
    return `${reducedNum}/${reducedDen}`;
  }

  // Get total count of all balls currently in the inventory
  getTotalCount() {
    return Object.values(this.inventory).reduce((sum, count) => sum + count, 0);
  }

  // Calculate mathematically correct probability for any event criteria
  calculateProbability(criteria) {
    const total = this.getTotalCount();
    if (total === 0) return { favorable: 0, total: 0, fraction: '0', decimal: 0 };

    let favorable = 0;
    if (typeof criteria === 'string') {
      // Single color draw: 'red', 'blue', 'green', 'yellow'
      favorable = this.inventory[criteria.toLowerCase()] || 0;
    } else if (Array.isArray(criteria)) {
      // OR condition (e.g., ['red', 'blue'])
      favorable = criteria.reduce((sum, col) => sum + (this.inventory[col.toLowerCase()] || 0), 0);
    } else if (criteria.not) {
      // NOT condition (e.g., { not: 'red' })
      const notCount = this.inventory[criteria.not.toLowerCase()] || 0;
      favorable = Math.max(0, total - notCount);
    }

    const fraction = ProbabilityEngine.formatFraction(favorable, total);
    const rawFraction = `${favorable}/${total}`;
    const decimal = favorable / total;

    return {
      favorable,
      total,
      fraction,
      rawFraction,
      decimal
    };
  }

  // Generate plausible unique wrong answer choices
  generateOptions(correctFraction, poolSize = 3) {
    const candidatePool = ['1/5', '2/5', '3/5', '4/5', '1/4', '1/2', '3/4', '1/3', '2/3', '1/6', '5/6', '1', '0'];
    const distractors = candidatePool.filter(opt => opt !== correctFraction);

    // Shuffle distractors
    for (let i = distractors.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [distractors[i], distractors[j]] = [distractors[j], distractors[i]];
    }

    const choices = [correctFraction, distractors[0], distractors[1]];

    // Fisher-Yates shuffle the final 3 choices
    for (let i = choices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [choices[i], choices[j]] = [choices[j], choices[i]];
    }

    return choices;
  }

  // Generate dynamic Level 1 question templates directly from actual inventory
  generateLevel1Questions() {
    const total = this.getTotalCount();
    const questions = [];

    // Template 1: Single Color Probability (e.g. Blue ball)
    const probBlue = this.calculateProbability('blue');
    const simpBlue = probBlue.rawFraction !== probBlue.fraction ? ` = ${probBlue.fraction}` : '';
    questions.push({
      id: 'q-blue',
      category: 'Single Draw',
      prompt: 'What is the probability of drawing a <span class="badge-blue">Blue ball</span>?',
      correctAnswer: probBlue.fraction,
      options: this.generateOptions(probBlue.fraction),
      explanation: `There are ${this.inventory.blue} Blue balls out of ${total} total balls. P(Blue) = ${probBlue.rawFraction}${simpBlue}.`,
      targetColor: 'blue'
    });

    // Template 2: High Probability Color (e.g. Red ball)
    const probRed = this.calculateProbability('red');
    const simpRed = probRed.rawFraction !== probRed.fraction ? ` = ${probRed.fraction}` : '';
    questions.push({
      id: 'q-red',
      category: 'Single Draw',
      prompt: 'What is the probability of drawing a <span class="badge-red">Red ball</span>?',
      correctAnswer: probRed.fraction,
      options: this.generateOptions(probRed.fraction),
      explanation: `There are ${this.inventory.red} Red balls out of ${total} total balls. P(Red) = ${probRed.rawFraction}${simpRed}.`,
      targetColor: 'red'
    });

    // Template 3: Disjunction (Red OR Blue)
    const probRedBlue = this.calculateProbability(['red', 'blue']);
    const simpRB = probRedBlue.rawFraction !== probRedBlue.fraction ? ` = ${probRedBlue.fraction}` : '';
    questions.push({
      id: 'q-red-or-blue',
      category: 'Compound Event (OR)',
      prompt: 'What is the probability of drawing a <span class="badge-red">Red</span> OR <span class="badge-blue">Blue</span> ball?',
      correctAnswer: probRedBlue.fraction,
      options: this.generateOptions(probRedBlue.fraction),
      explanation: `Favorable outcomes = ${this.inventory.red} Red + ${this.inventory.blue} Blue = ${probRedBlue.favorable} balls. P(Red or Blue) = ${probRedBlue.rawFraction}${simpRB}.`,
      targetColor: 'purple'
    });

    // Template 4: Complement Event (NOT Green)
    const probNotGreen = this.calculateProbability({ not: 'green' });
    const simpNG = probNotGreen.rawFraction !== probNotGreen.fraction ? ` = ${probNotGreen.fraction}` : '';
    questions.push({
      id: 'q-not-green',
      category: 'Complement Event (NOT)',
      prompt: 'What is the probability of drawing <span class="badge-not">NOT a Green ball</span>?',
      correctAnswer: probNotGreen.fraction,
      options: this.generateOptions(probNotGreen.fraction),
      explanation: `Non-Green balls = ${total} total - ${this.inventory.green} Green = ${probNotGreen.favorable} balls. P(Not Green) = ${probNotGreen.rawFraction}${simpNG}.`,
      targetColor: 'green'
    });

    return questions;
  }

  // =========================================================================
  // LEVEL 2 METHODS: PREDICT AND REVEAL (FAIR DRAW & PROBABILITY TRACKING)
  // =========================================================================

  /**
   * Fair Random Selection based strictly on the number of balls of each colour remaining.
   * If inventory has Red: 3, Blue: 2, Green: 1 (Total: 6),
   * P(Red) = 3/6 = 50%, P(Blue) = 2/6 = 33.3%, P(Green) = 1/6 = 16.7%.
   * Updates inventory by removing the drawn ball.
   */
  drawBallFromInventory(inventory = this.inventory) {
    const total = Object.values(inventory).reduce((sum, count) => sum + count, 0);
    if (total <= 0) return null;

    // Generate random float between 0 and total
    let rand = Math.random() * total;
    let selectedColor = null;

    for (const [color, count] of Object.entries(inventory)) {
      if (count > 0) {
        if (rand < count) {
          selectedColor = color;
          break;
        }
        rand -= count;
      }
    }

    // Safety fallback
    if (!selectedColor) {
      for (const [color, count] of Object.entries(inventory)) {
        if (count > 0) {
          selectedColor = color;
          break;
        }
      }
    }

    if (selectedColor && inventory[selectedColor] > 0) {
      inventory[selectedColor]--;
    }

    return selectedColor;
  }

  // Calculate theoretical probability for each color given an inventory snapshot
  getTheoreticalProbabilities(inventorySnapshot) {
    const total = Object.values(inventorySnapshot).reduce((a, b) => a + b, 0);
    const result = {};

    ['red', 'blue', 'green'].forEach(col => {
      const count = inventorySnapshot[col] || 0;
      if (total === 0) {
        result[col] = { count, total: 0, fraction: '0', pct: '0%' };
      } else {
        const frac = ProbabilityEngine.formatFraction(count, total);
        const pct = ((count / total) * 100).toFixed(1) + '%';
        result[col] = { count, total, fraction: frac, rawFraction: `${count}/${total}`, pct };
      }
    });

    return result;
  }

  // Calculate experimental frequencies from actual draw history
  getExperimentalFrequencies(drawHistory) {
    const totalDraws = drawHistory.length;
    const counts = { red: 0, blue: 0, green: 0 };

    drawHistory.forEach(color => {
      if (counts[color] !== undefined) {
        counts[color]++;
      }
    });

    const result = {
      totalDraws,
      counts,
      frequencies: {}
    };

    ['red', 'blue', 'green'].forEach(col => {
      const count = counts[col];
      if (totalDraws === 0) {
        result.frequencies[col] = { count: 0, fraction: '0', pct: '0.0%' };
      } else {
        const frac = ProbabilityEngine.formatFraction(count, totalDraws);
        const pct = ((count / totalDraws) * 100).toFixed(1) + '%';
        result.frequencies[col] = {
          count,
          total: totalDraws,
          fraction: frac,
          rawFraction: `${count}/${totalDraws}`,
          pct
        };
      }
    });

    return result;
  }

  // =========================================================================
  // LEVEL 3 METHODS: CONDITIONAL PROBABILITY (WITHOUT REPLACEMENT)
  // Formula: P(B | A) = favorable in updated inventory / total remaining
  // =========================================================================

  /**
   * Generates progressive Level 3 conditional probability challenges.
   * Every challenge explicitly updates the inventory following the removal of first ball(s)
   * and calculates remaining counts and exact fractions dynamically.
   */
  generateLevel3Challenges(baseInventory = { red: 3, blue: 2, green: 1 }) {
    const challenges = [];

    // Challenge 1: Red drawn first -> Probability of drawing another Red
    // Initial: R:3, B:2, G:1 (Total: 6) -> After 1 Red removed: R:2, B:2, G:1 (Total: 5)
    // P(Red | Red) = 2/5
    {
      const removed = ['red'];
      const updatedInv = { ...baseInventory };
      removed.forEach(col => { if (updatedInv[col] > 0) updatedInv[col]--; });
      const newTotal = Object.values(updatedInv).reduce((a, b) => a + b, 0);
      const favorable = updatedInv.red;
      const frac = ProbabilityEngine.formatFraction(favorable, newTotal);
      challenges.push({
        id: 'l3-c1',
        title: 'Challenge 1: Same Color Second',
        difficulty: 'Standard',
        removedBalls: removed,
        updatedInventory: updatedInv,
        targetColor: 'red',
        targetLabel: 'another Red ball',
        prompt: 'A <span class="badge-red">Red ball</span> is drawn first and set aside without replacement. What is the probability of drawing <strong>another Red ball</strong>?',
        correctAnswer: frac,
        rawFraction: `${favorable}/${newTotal}`,
        newTotal,
        favorable,
        options: this.generateOptions(frac),
        formula: 'P(Red₂ | Red₁) = Remaining Red / New Total = 2 / 5',
        explanation: `Initial inventory had 3 Red out of 6 balls. After removing 1 Red ball without replacement, 2 Red balls remain out of 5 total balls. Thus, P(Red₂ | Red₁) = 2/5 (40%).`
      });
    }

    // Challenge 2: Red drawn first -> Probability of drawing a Blue ball
    // Initial: R:3, B:2, G:1 (Total: 6) -> After 1 Red removed: R:2, B:2, G:1 (Total: 5)
    // P(Blue | Red) = 2/5
    {
      const removed = ['red'];
      const updatedInv = { ...baseInventory };
      removed.forEach(col => { if (updatedInv[col] > 0) updatedInv[col]--; });
      const newTotal = Object.values(updatedInv).reduce((a, b) => a + b, 0);
      const favorable = updatedInv.blue;
      const frac = ProbabilityEngine.formatFraction(favorable, newTotal);
      challenges.push({
        id: 'l3-c2',
        title: 'Challenge 2: Different Color Second',
        difficulty: 'Standard',
        removedBalls: removed,
        updatedInventory: updatedInv,
        targetColor: 'blue',
        targetLabel: 'a Blue ball',
        prompt: 'A <span class="badge-red">Red ball</span> is drawn first and set aside. What is the probability that the next ball drawn is <span class="badge-blue">Blue</span>?',
        correctAnswer: frac,
        rawFraction: `${favorable}/${newTotal}`,
        newTotal,
        favorable,
        options: this.generateOptions(frac),
        formula: 'P(Blue₂ | Red₁) = Remaining Blue / New Total = 2 / 5',
        explanation: `Removing 1 Red ball decreases the total balls from 6 to 5, but leaves all 2 Blue balls in the chest. Therefore, P(Blue₂ | Red₁) = 2/5 (40%).`
      });
    }

    // Challenge 3: Blue drawn first -> Probability of drawing the lone Green ball
    // Initial: R:3, B:2, G:1 (Total: 6) -> After 1 Blue removed: R:3, B:1, G:1 (Total: 5)
    // P(Green | Blue) = 1/5
    {
      const removed = ['blue'];
      const updatedInv = { ...baseInventory };
      removed.forEach(col => { if (updatedInv[col] > 0) updatedInv[col]--; });
      const newTotal = Object.values(updatedInv).reduce((a, b) => a + b, 0);
      const favorable = updatedInv.green;
      const frac = ProbabilityEngine.formatFraction(favorable, newTotal);
      challenges.push({
        id: 'l3-c3',
        title: 'Challenge 3: Rare Item Draw',
        difficulty: 'Intermediate',
        removedBalls: removed,
        updatedInventory: updatedInv,
        targetColor: 'green',
        targetLabel: 'the Green ball',
        prompt: 'A <span class="badge-blue">Blue ball</span> is drawn first and removed. What is the probability of drawing the lone <span class="badge-green">Green ball</span> next?',
        correctAnswer: frac,
        rawFraction: `${favorable}/${newTotal}`,
        newTotal,
        favorable,
        options: this.generateOptions(frac),
        formula: 'P(Green₂ | Blue₁) = Remaining Green / New Total = 1 / 5',
        explanation: `With 1 Blue ball removed, only 5 total balls remain (3 Red, 1 Blue, 1 Green). Exactly 1 Green ball remains. So P(Green₂ | Blue₁) = 1/5 (20%).`
      });
    }

    // Challenge 4: Sequential Multi-Draw (Red AND Blue removed -> Red next)
    // Initial: R:3, B:2, G:1 (Total: 6) -> After 1 Red and 1 Blue removed: R:2, B:1, G:1 (Total: 4)
    // P(Red3 | Red1 and Blue2) = 2/4 = 1/2
    {
      const removed = ['red', 'blue'];
      const updatedInv = { ...baseInventory };
      removed.forEach(col => { if (updatedInv[col] > 0) updatedInv[col]--; });
      const newTotal = Object.values(updatedInv).reduce((a, b) => a + b, 0);
      const favorable = updatedInv.red;
      const frac = ProbabilityEngine.formatFraction(favorable, newTotal);
      challenges.push({
        id: 'l3-c4',
        title: 'Challenge 4: Two Consecutive Removals',
        difficulty: 'Advanced',
        removedBalls: removed,
        updatedInventory: updatedInv,
        targetColor: 'red',
        targetLabel: 'a Red ball',
        prompt: 'Two balls were drawn and set aside: 1 <span class="badge-red">Red</span> and 1 <span class="badge-blue">Blue</span>. What is the probability of drawing a <span class="badge-red">Red ball</span> on the third draw?',
        correctAnswer: frac,
        rawFraction: `${favorable}/${newTotal}`,
        newTotal,
        favorable,
        options: this.generateOptions(frac),
        formula: 'P(Red₃ | Red₁ ∩ Blue₂) = Remaining Red / New Total = 2 / 4 = 1 / 2',
        explanation: `Two balls were removed without replacement, leaving 4 total balls (2 Red, 1 Blue, 1 Green). There are 2 Red balls remaining. P(Red) = 2/4 = 1/2 (50%).`
      });
    }

    // Challenge 5: Mastery Challenge - Impossible Conditional Event
    // Green drawn first -> Probability of drawing another Green ball
    // Initial: R:3, B:2, G:1 (Total: 6) -> After 1 Green removed: R:3, B:2, G:0 (Total: 5)
    // P(Green2 | Green1) = 0/5 = 0
    {
      const removed = ['green'];
      const updatedInv = { ...baseInventory };
      removed.forEach(col => { if (updatedInv[col] > 0) updatedInv[col]--; });
      const newTotal = Object.values(updatedInv).reduce((a, b) => a + b, 0);
      const favorable = updatedInv.green;
      const frac = ProbabilityEngine.formatFraction(favorable, newTotal);
      challenges.push({
        id: 'l3-c5',
        title: 'Challenge 5: Impossible Event',
        difficulty: 'Mastery',
        removedBalls: removed,
        updatedInventory: updatedInv,
        targetColor: 'green',
        targetLabel: 'another Green ball',
        prompt: 'The only <span class="badge-green">Green ball</span> was drawn first and set aside without replacement. What is the probability of drawing <strong>another Green ball</strong> next?',
        correctAnswer: frac,
        rawFraction: `${favorable}/${newTotal}`,
        newTotal,
        favorable,
        options: this.generateOptions(frac),
        formula: 'P(Green₂ | Green₁) = Remaining Green / New Total = 0 / 5 = 0',
        explanation: `Initially there was only 1 Green ball! Once removed without replacement, 0 Green balls remain in the chest. P(Green₂ | Green₁) = 0/5 = 0 (an impossible event)!`
      });
    }

    return challenges;
  }

  // Educational explanation comparing theoretical probability vs experimental frequency
  generateComparisonExplanation(drawHistory, initialInventory = { red: 3, blue: 2, green: 1 }) {
    const exp = this.getExperimentalFrequencies(drawHistory);
    const theo = this.getTheoreticalProbabilities(initialInventory);
    const n = drawHistory.length;

    if (n === 0) {
      return "Make your prediction and press DRAW to begin the experiment!";
    }

    return `Across ${n} draw${n > 1 ? 's' : ''}, Experimental Frequency reflects real observed draws (Red: ${exp.frequencies.red.pct}, Blue: ${exp.frequencies.blue.pct}, Green: ${exp.frequencies.green.pct}), while Theoretical Probability predicts long-run odds (Red: ${theo.red.pct}, Blue: ${theo.blue.pct}, Green: ${theo.green.pct}). Small sample sizes naturally show variance!`;
  }
}

// Export to window
window.ProbabilityEngine = ProbabilityEngine;
