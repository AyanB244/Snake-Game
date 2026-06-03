// Define HTML elements
const board = document.getElementById('game-board');
const instructionText = document.getElementById('instruction-text');
const logo = document.getElementById('logo');
const score = document.getElementById('score');
const highScoreText = document.getElementById('highScore');
 
// Define game variables
const gridSize = 20;
let snake = [{ x: 10, y: 10 }]; // this is where the snake starts on the grid
let food = generateFood();
let highScore = 0;
let direction = 'right';
let gameInterval;
let gameSpeedDelay = 200;
let gameStarted = false;

// Special food state
let specialFood = null; // { x, y, value }
let specialExpireTimeout = null;
let specialTimerInterval = null;
let growthRemaining = 0; // for extra growth when eating special food
 
// Draw game map, snake, food
function draw() {
  board.innerHTML = '';
  drawSnake();
  drawFood();
  updateScore();
}
 
// Draw snake
function drawSnake() {
  snake.forEach((segment, index) => {
    const className = index === 0 ? 'snake head' : 'snake';
    const snakeElement = createGameElement('div', className);
    setPosition(snakeElement, segment);
    board.appendChild(snakeElement);
  });
}
 
// Create a snake or food cube/div
function createGameElement(tag, className) //tag :div, className: snake
{
  const element = document.createElement(tag);
  element.className = className;
  return element;
}
 
// Set the position of snake or food
function setPosition(element, position) {
  element.style.gridColumn = position.x;
  element.style.gridRow = position.y;
}
 
// Testing draw function
// draw();
// also test grid position here
 
// Draw food function
function drawFood() {
  if (gameStarted) {
    const foodElement = createGameElement('div', 'food');
    setPosition(foodElement, food);
    board.appendChild(foodElement);
  }
  // draw special food when present
  if (specialFood && gameStarted) {
    const sf = createGameElement('div', 'food special-food');
    setPosition(sf, specialFood);
    board.appendChild(sf);
  }
}
 
// Generate food
function generateFood() {
  let x, y;
  // Make sure food does not spawn on the snake
  do {
    x = Math.floor(Math.random() * gridSize) + 1; // random gives a number between 0 and 1
    y = Math.floor(Math.random() * gridSize) + 1;
  } while (snake.some((segment) => segment.x === x && segment.y === y));
  return { x, y };
}
 
function increaseSpeed() {
  if (gameSpeedDelay > 150) {
    gameSpeedDelay -= 5;
  } else if (gameSpeedDelay > 100) {
    gameSpeedDelay -= 3;
  } else if (gameSpeedDelay > 50) {
    gameSpeedDelay -= 2;
  } else if (gameSpeedDelay > 25) {
    gameSpeedDelay -= 1;
  }
  // clamp minimum delay
  if (gameSpeedDelay < 20) gameSpeedDelay = 20;
}

function move(){
  const head = { ...snake[0] };
  switch (direction) {
    case 'up':
      head.y--;
      break;
    case 'down':
      head.y++;
      break;
    case 'left':
      head.x--;
      break;
    case 'right':
      head.x++;
      break;
  }

  snake.unshift(head);

  // Check if we ate normal food
  if (head.x === food.x && head.y === food.y) {
    // place new food (generateFood already avoids snake)
    food = generateFood();
    increaseSpeed();
    growthRemaining += 1; // grow by 1
    // restart interval with new speed if game is running
    if (gameStarted) restartGameInterval();
  }

  // Check if we ate special food
  else if (specialFood && head.x === specialFood.x && head.y === specialFood.y) {
    // absorb special value
    growthRemaining += specialFood.value;
    // clear special food and its timers
    clearSpecialFood();
  }

  // If no food eaten this move, handle growthRemaining or remove tail
  else {
    if (growthRemaining > 0) {
      growthRemaining--;
      // keep the extra segments by not popping
    } else {
      snake.pop();
    }
  }
}

function clearSpecialFood() {
  specialFood = null;
  if (specialExpireTimeout) {
    clearTimeout(specialExpireTimeout);
    specialExpireTimeout = null;
  }
  if (specialTimerInterval) {
    clearInterval(specialTimerInterval);
    specialTimerInterval = null;
  }
  // remove timer bar if present
  const wrapper = document.getElementById('special-timer-wrapper');
  if (wrapper) wrapper.remove();
}

// Spawn a special food occasionally
function attemptSpawnSpecialFood() {
  if (!gameStarted || specialFood) return;
  // 100% chance each attempt
  const chance = 0.5; // 50% chance
  if (Math.random() > chance) return;
  spawnSpecialFood();
}

function spawnSpecialFood() {
  // pick random x,y not on snake and not on normal food
  let x, y;
  do {
    x = Math.floor(Math.random() * gridSize) + 1;
    y = Math.floor(Math.random() * gridSize) + 1;
  } while (
    snake.some((s) => s.x === x && s.y === y) || (food.x === x && food.y === y)
  );
  const value = Math.floor(Math.random() * 3) + 3; // 3..5
  specialFood = { x, y, value };

  // create and show timer bar under the board
  createSpecialTimerBar(6000);
  // remove after 6 seconds
  specialExpireTimeout = setTimeout(() => {
    clearSpecialFood();
  }, 6000);
}

function createSpecialTimerBar(durationMs) {
  // wrapper positioned relative to board
  let wrapper = document.getElementById('special-timer-wrapper');
  if (!wrapper) {
    wrapper = document.createElement('div');
    wrapper.id = 'special-timer-wrapper';
    wrapper.style.position = 'absolute';
    wrapper.style.left = board.offsetLeft + 'px';
    wrapper.style.top = board.offsetTop + board.offsetHeight + 6 + 'px';
    wrapper.style.width = board.offsetWidth + 'px';
    wrapper.style.height = '8px';
    wrapper.style.background = 'rgba(0,0,0,0.15)';
    wrapper.style.borderRadius = '4px';
    wrapper.style.overflow = 'hidden';
    wrapper.style.zIndex = 50;
    document.body.appendChild(wrapper);
  }

  // inner bar
  let bar = document.getElementById('special-timer-bar');
  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'special-timer-bar';
    bar.style.height = '100%';
    bar.style.background = 'linear-gradient(90deg,#7CFC00,#32CD32)';
    bar.style.width = '100%';
    bar.style.transition = 'width 0.1s linear';
    wrapper.appendChild(bar);
  }

  const start = Date.now();
  specialTimerInterval = setInterval(() => {
    const elapsed = Date.now() - start;
    const pct = Math.max(0, 1 - elapsed / durationMs);
    bar.style.width = Math.max(0, pct * 100) + '%';
    if (pct <= 0) {
      clearInterval(specialTimerInterval);
      specialTimerInterval = null;
    }
  }, 80);
}

function restartGameInterval() {
  if (gameInterval) clearInterval(gameInterval);
  gameInterval = setInterval(() => {
    move();
    checkCollision();
    draw();
  }, gameSpeedDelay);
}
function StartGame() {
  gameStarted = true;
  instructionText.style.display = 'none';
  logo.style.display = 'none';
  restartGameInterval();
}

function handleKeyPress(event) {
  // Start the game with spacebar
  if (!gameStarted && (event.code === 'Space' || event.key === ' ')) {
    StartGame();
    return;
  }

  // Direction controls — prevent immediate 180° turns
  switch (event.key) {
    case 'ArrowUp':
      if (direction !== 'down') direction = 'up';
      break;
    case 'ArrowDown':
      if (direction !== 'up') direction = 'down';
      break;
    case 'ArrowLeft':
      if (direction !== 'right') direction = 'left';
      break;
    case 'ArrowRight':
      if (direction !== 'left') direction = 'right';
      break;
  }

}

  document.addEventListener('keydown', handleKeyPress);

  // draw initial board so user sees snake/food before starting 
  draw();

  // periodically attempt to spawn special food every 5 seconds
  setInterval(attemptSpawnSpecialFood, 5000);

function checkCollision() {
  const head = snake[0];
 
  if (head.x < 1 || head.x > gridSize || head.y < 1 || head.y > gridSize) {
    resetGame();
  }
 
  for (let i = 1; i < snake.length; i++) {
    if (head.x === snake[i].x && head.y === snake[i].y) {
      resetGame();
    }
  }
}
 
function resetGame() {
  updateHighScore();
  stopGame();
  snake = [{ x: 10, y: 10 }];
  food = generateFood();
  direction = 'right';
  gameSpeedDelay = 200;
  updateScore();
}
 
function updateScore() {
  const currentScore = snake.length - 1;
  score.textContent = currentScore.toString().padStart(3, '0');
}
 
function stopGame() {
  clearInterval(gameInterval);
  gameStarted = false;
  instructionText.style.display = 'block';
  logo.style.display = 'block';
}
 
function updateHighScore() {
  const currentScore = snake.length - 1;
  if (currentScore > highScore) {
    highScore = currentScore;
    highScoreText.textContent = highScore.toString().padStart(3, '0');
  }
  highScoreText.style.display = 'block';
}