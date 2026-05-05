const choices = {
  s: { label: "Stone", emoji: "🪨" },
  p: { label: "Paper", emoji: "📄" },
  c: { label: "Scissor", emoji: "✂️" },
};

const winCases = new Set(["s,c", "p,s", "c,p"]);
const maxRounds = 7;
const neededToWin = 4;

const audioContext = new (window.AudioContext || window.webkitAudioContext)();

function playTone(freq, duration = 0.08, type = "sine") {
  if (!audioContext) return;
  const oscillator = audioContext.createOscillator();
  const gainNode = audioContext.createGain();

  oscillator.type = type;
  oscillator.frequency.value = freq;
  gainNode.gain.setValueAtTime(0.001, audioContext.currentTime);
  gainNode.gain.exponentialRampToValueAtTime(
    0.18,
    audioContext.currentTime + 0.01,
  );
  gainNode.gain.exponentialRampToValueAtTime(
    0.001,
    audioContext.currentTime + duration,
  );

  oscillator.connect(gainNode);
  gainNode.connect(audioContext.destination);
  oscillator.start(audioContext.currentTime);
  oscillator.stop(audioContext.currentTime + duration);
}

function playSfx(type) {
  if (audioContext.state === "suspended") {
    audioContext.resume();
  }

  if (type === "click") {
    playTone(520, 0.06, "triangle");
  } else if (type === "win") {
    playTone(760, 0.12, "sine");
    setTimeout(() => playTone(980, 0.08, "triangle"), 100);
  } else if (type === "lose") {
    playTone(280, 0.12, "sawtooth");
    setTimeout(() => playTone(220, 0.08, "square"), 90);
  } else if (type === "tie") {
    playTone(440, 0.1, "triangle");
    setTimeout(() => playTone(520, 0.08, "triangle"), 90);
  }
}

const statusEl = document.getElementById("status");
const statusPlayerEl = document.getElementById("status-player");
const statusComputerEl = document.getElementById("status-computer");
const resultEl = document.getElementById("result");
const userScoreEl = document.getElementById("user-score");
const computerScoreEl = document.getElementById("computer-score");
const tiesEl = document.getElementById("ties");
const userProgressEl = document.getElementById("user-progress");
const computerProgressEl = document.getElementById("computer-progress");
const historyEl = document.getElementById("history");
const roundCountEl = document.getElementById("round-count");
const playerIconEl = document.getElementById("player-icon");
const playerChoiceEl = document.getElementById("player-choice");
const computerIconEl = document.getElementById("computer-icon");
const computerChoiceEl = document.getElementById("computer-choice");
const buttons = document.querySelectorAll("[data-choice]");
const resetButton = document.getElementById("reset");

let userScore = 0;
let computerScore = 0;
let ties = 0;
let roundNumber = 0;
let isMatchOver = false;

function getComputerChoice() {
  const options = Object.keys(choices);
  return options[Math.floor(Math.random() * options.length)];
}

function formatChoice(key) {
  const item = choices[key];
  return `${item.emoji} ${item.label}`;
}

function updatePickDisplay(user, cpu) {
  const userChoice = choices[user];
  const cpuChoice = choices[cpu];
  playerIconEl.textContent = userChoice.emoji;
  playerChoiceEl.textContent = userChoice.label;
  computerIconEl.textContent = cpuChoice.emoji;
  computerChoiceEl.textContent = cpuChoice.label;
}

function updateScoreboard() {
  userScoreEl.textContent = userScore;
  computerScoreEl.textContent = computerScore;
  tiesEl.textContent = ties;
  roundCountEl.textContent = `${roundNumber} / ${maxRounds}`;
  userProgressEl.style.width = `${Math.min(100, (userScore / neededToWin) * 100)}%`;
  computerProgressEl.style.width = `${Math.min(100, (computerScore / neededToWin) * 100)}%`;
}

function animateBanner(type) {
  resultEl.classList.remove("win", "lose", "tie");
  void resultEl.offsetWidth;
  resultEl.classList.add(type);
}

function addHistory(round, user, cpu, result) {
  const li = document.createElement("li");
  li.className = `history-item ${result}`;
  li.innerHTML = `
    <div>
      <span class="round-title">Round ${round}</span>
      <span class="history-text">${formatChoice(user)} vs ${formatChoice(cpu)}</span>
    </div>
    <span>${result === "tie" ? "Draw" : result === "win" ? "Player" : "CPU"}</span>
  `;
  historyEl.prepend(li);
}

function endMatch() {
  isMatchOver = true;
  buttons.forEach((button) => (button.disabled = true));
  if (userScore === neededToWin) {
    statusEl.textContent = "Champion mode: You wrote the final move.";
    resultEl.textContent = "🏆 You win the neon clash!";
    animateBanner("win");
  } else {
    statusEl.textContent = "Hard luck, the computer won this round.";
    resultEl.textContent = "💥 Computer wins the neon clash.";
    animateBanner("lose");
  }
}

function playRound(choice) {
  if (isMatchOver) return;
  const computerChoice = getComputerChoice();
  roundNumber += 1;
  updatePickDisplay(choice, computerChoice);

  const match = `${choice},${computerChoice}`;
  let result;

  if (choice === computerChoice) {
    result = "tie";
    ties += 1;
    statusEl.textContent = `Draw! Both picked ${formatChoice(choice)}.`;
    resultEl.textContent = `🤝 Same choice for both.`;
  } else if (winCases.has(match)) {
    result = "win";
    userScore += 1;
    statusEl.textContent = `You win this round with ${formatChoice(choice)}!`;
    resultEl.textContent = `✨ ${formatChoice(choice)} beats ${formatChoice(computerChoice)}.`;
  } else {
    result = "lose";
    computerScore += 1;
    statusEl.textContent = `Computer wins this round with ${formatChoice(computerChoice)}.`;
    resultEl.textContent = `💥 ${formatChoice(computerChoice)} beats ${formatChoice(choice)}.`;
  }

  statusPlayerEl.textContent = `You: ${formatChoice(choice)}`;
  statusComputerEl.textContent = `Computer: ${formatChoice(computerChoice)}`;
  animateBanner(result);
  addHistory(roundNumber, choice, computerChoice, result);
  updateScoreboard();
  playSfx(result);

  buttons.forEach((button) => button.classList.remove("active", "win", "lose"));
  const selected = document.querySelector(`[data-choice="${choice}"]`);
  if (selected) {
    selected.classList.add("active");
    if (result === "win") selected.classList.add("win");
    if (result === "lose") selected.classList.add("lose");
    setTimeout(() => selected.classList.remove("win", "lose"), 700);
  }

  if (
    roundNumber === maxRounds ||
    userScore === neededToWin ||
    computerScore === neededToWin
  ) {
    endMatch();
  }
}

function resetGame() {
  userScore = 0;
  computerScore = 0;
  ties = 0;
  roundNumber = 0;
  isMatchOver = false;
  historyEl.innerHTML = "";
  playerIconEl.textContent = "🧑";
  playerChoiceEl.textContent = "Ready";
  computerIconEl.textContent = "🤖";
  computerChoiceEl.textContent = "Ready";
  statusEl.textContent = "Choose your move and start the neon clash.";
  statusPlayerEl.textContent = "—";
  statusComputerEl.textContent = "—";
  resultEl.textContent = "Battle results appear here.";
  resultEl.classList.remove("win", "lose", "tie");
  buttons.forEach((button) => {
    button.disabled = false;
    button.classList.remove("active", "win", "lose");
  });
  updateScoreboard();
}

buttons.forEach((button) => {
  button.addEventListener("click", () => {
    playSfx("click");
    playRound(button.dataset.choice);
  });
});

resetButton.addEventListener("click", resetGame);
resetGame();
