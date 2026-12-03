/**
 * THE MYSTERY BOX CHALLENGE - Main Game Entry Point
 * Initializes the 2D Canvas Game World, UI Manager, and starts the render loop.
 */

window.addEventListener('DOMContentLoaded', () => {
  // 1. Initialize the 2D Cartoon Game World on the canvas
  const gameWorld = new GameWorld('gameCanvas');

  // 2. Initialize the Game UI and Scene Manager
  const gameUI = new GameUI(gameWorld);

  // 3. Attach references to window for seamless interaction
  window.gameWorld = gameWorld;
  window.gameUI = gameUI;

  // 4. Start the game loop (runs background scene while on Start Screen)
  gameWorld.start();

  console.log('[The Mystery Box Challenge] - 2D Adventure Game Foundation Ready!');
});
