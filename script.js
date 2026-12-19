// Game State
let maxNumber = 50;
let currentMode = 'easy';
let secretNumber = 0;
let attempts = 0;
let timerInterval = null;
let startTime = null;
let elapsedTime = 0;
let gameOver = false;

// DOM Elements
const guessInput = document.getElementById('guessInput');
const guessBtn = document.getElementById('guessBtn');
const resetBtn = document.getElementById('resetBtn');
const feedbackBox = document.getElementById('feedbackBox');
const attemptsDisplay = document.getElementById('attemptsDisplay');
const timerDisplay = document.getElementById('timerDisplay');
const rangeDisplay = document.getElementById('rangeDisplay');
const historyChips = document.getElementById('historyChips');
const difficultyTabs = document.querySelectorAll('.tab');
const inputGroup = document.getElementById('inputGroup');
const winForm = document.getElementById('winForm');
const playerNameInput = document.getElementById('playerName');
const saveScoreBtn = document.getElementById('saveScoreBtn');
const leaderboardBody = document.getElementById('leaderboardBody');
const lbModeBadge = document.getElementById('lbModeBadge');
const clearLbBtn = document.getElementById('clearLbBtn');

// Sound Effects (Web Audio API - no external files required)
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
function playTone(freq, type = 'sine', duration = 0.12) {
  if (audioCtx.state === 'suspended') audioCtx.resume();
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime + duration);
}

// Initialize Game
function initGame() {
  secretNumber = Math.floor(Math.random() * maxNumber) + 1;
  attempts = 0;
  elapsedTime = 0;
  gameOver = false;
  clearInterval(timerInterval);
  timerInterval = null;

  attemptsDisplay.textContent = '0';
  timerDisplay.textContent = '00.0s';
  rangeDisplay.textContent = `1 - ${maxNumber}`;
  guessInput.max = maxNumber;
  guessInput.value = '';
  historyChips.innerHTML = '';

  feedbackBox.className = 'feedback-box';
  feedbackBox.textContent = 'Enter a number below to start the clock!';

  inputGroup.classList.remove('hidden');
  winForm.classList.add('hidden');
  guessInput.focus();
  renderLeaderboard();
}

// Start Stopwatch on First Guess
function startTimer() {
  if (timerInterval) return;
  startTime = Date.now();
  timerInterval = setInterval(() => {
    elapsedTime = (Date.now() - startTime) / 1000;
    timerDisplay.textContent = `${elapsedTime.toFixed(1)}s`;
  }, 100);
}

// Handle Guess
function handleGuess() {
  if (gameOver) return;

  const guess = parseInt(guessInput.value, 10);
  if (isNaN(guess) || guess < 1 || guess > maxNumber) {
    feedbackBox.className = 'feedback-box feedback-error';
    feedbackBox.textContent = `Please enter a valid number between 1 and ${maxNumber}.`;
    playTone(180, 'sawtooth', 0.2);
    return;
  }

  startTimer();
  attempts++;
  attemptsDisplay.textContent = attempts;
  guessInput.value = '';
  guessInput.focus();

  const diff = Math.abs(secretNumber - guess);
  const direction = guess > secretNumber ? 'Too High ↓' : 'Too Low ↑';

  // Add History Chip
  const chip = document.createElement('span');
  chip.className = 'chip';
  chip.textContent = `${guess} (${guess > secretNumber ? '↓' : '↑'})`;
  historyChips.prepend(chip);

  if (guess === secretNumber) {
    handleWin();
  } else if (diff <= Math.ceil(maxNumber * 0.06)) {
    feedbackBox.className = 'feedback-box feedback-hot';
    feedbackBox.textContent = `🔥 SCORCHING HOT! ${direction}`;
    playTone(520, 'triangle', 0.12);
  } else if (diff <= Math.ceil(maxNumber * 0.18)) {
    feedbackBox.className = 'feedback-box feedback-hot';
    feedbackBox.textContent = `♨️ Getting Warm! ${direction}`;
    playTone(400, 'sine', 0.12);
  } else {
    feedbackBox.className = 'feedback-box feedback-cold';
    feedbackBox.textContent = `❄️ Cold! ${direction}`;
    playTone(260, 'sine', 0.12);
  }
}

// Handle Win
function handleWin() {
  gameOver = true;
  clearInterval(timerInterval);
  feedbackBox.className = 'feedback-box feedback-win';
  feedbackBox.textContent = `🎉 Correct! The number was ${secretNumber}. Solved in ${attempts} tries (${elapsedTime.toFixed(1)}s)!`;

  // Victory Arpeggio
  playTone(523.25, 'triangle', 0.15);
  setTimeout(() => playTone(659.25, 'triangle', 0.15), 120);
  setTimeout(() => playTone(783.99, 'triangle', 0.3), 240);

  inputGroup.classList.add('hidden');
  winForm.classList.remove('hidden');
  playerNameInput.focus();
}

// Leaderboard Storage & Rendering
function getScores() {
  const data = localStorage.getItem('numberArenaScores');
  return data ? JSON.parse(data) : { easy: [], medium: [], hard: [] };
}

function saveScore() {
  const name = playerNameInput.value.trim() || 'Anonymous';
  const scores = getScores();

  scores[currentMode].push({
    name,
    attempts,
    time: parseFloat(elapsedTime.toFixed(1))
  });

  // Sort by fewest attempts first, then fastest time
  scores[currentMode].sort((a, b) => {
    if (a.attempts !== b.attempts) return a.attempts - b.attempts;
    return a.time - b.time;
  });

  // Keep Top 5
  scores[currentMode] = scores[currentMode].slice(0, 5);
  localStorage.setItem('numberArenaScores', JSON.stringify(scores));

  winForm.classList.add('hidden');
  playerNameInput.value = '';
  renderLeaderboard();
}

function renderLeaderboard() {
  const scores = getScores()[currentMode];
  lbModeBadge.textContent = currentMode.toUpperCase();
  leaderboardBody.innerHTML = '';

  if (scores.length === 0) {
    leaderboardBody.innerHTML = `<tr><td colspan="4" style="color: var(--text-muted); text-align:center; padding: 20px 0;">No records yet. Be the first!</td></tr>`;
    return;
  }

  scores.forEach((entry, index) => {
    const tr = document.createElement('tr');
    const rankClass = index < 3 ? `rank-${index + 1}` : '';
    const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `#${index + 1}`;
    tr.innerHTML = `
      <td class="${rankClass}">${medal}</td>
      <td>${escapeHTML(entry.name)}</td>
      <td><strong>${entry.attempts}</strong></td>
      <td>${entry.time.toFixed(1)}s</td>
    `;
    leaderboardBody.appendChild(tr);
  });
}

function escapeHTML(str) {
  return str.replace(/[&<>'"]/g, tag => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
  }[tag]));
}

// Event Listeners
guessBtn.addEventListener('click', handleGuess);
guessInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') handleGuess();
});

saveScoreBtn.addEventListener('click', saveScore);
playerNameInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') saveScore();
});

resetBtn.addEventListener('click', initGame);

difficultyTabs.forEach(tab => {
  tab.addEventListener('click', () => {
    difficultyTabs.forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    maxNumber = parseInt(tab.dataset.max, 10);
    currentMode = tab.dataset.mode;
    initGame();
  });
});

clearLbBtn.addEventListener('click', () => {
  const scores = getScores();
  scores[currentMode] = [];
  localStorage.setItem('numberArenaScores', JSON.stringify(scores));
  renderLeaderboard();
});

// Start on Load
initGame();