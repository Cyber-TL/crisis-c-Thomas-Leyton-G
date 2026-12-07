// Motor de reglas de la partida. No utiliza bibliotecas externas.
const MAX_LIVES = 5;

function createInitialState() {
  return {
    phase: 'ready', levelIndex: 0, questionIndex: 0,
    score: 0, lives: MAX_LIVES, elapsed: 0,
    history: [], lastResult: null,
    streak: 0, recoveryUsed: false, surpriseCompleted: false,
  };
}

function startGame(previous) {
  return { ...createInitialState(), phase: 'playing' };
}

function tick(state) {
  if (state.phase !== 'playing') return state;
  return { ...state, elapsed: state.elapsed + 1 };
}

function currentQuestion(state, levels) {
  if (state.phase !== 'playing') return null;
  return levels[state.levelIndex]?.questions[state.questionIndex] ?? null;
}

function chooseAnswer(state, selectedIndex, levels) {
  if (state.phase !== 'playing') return state;
  const q = currentQuestion(state, levels);
  if (!q) return state;

  let nextLevelIndex = state.levelIndex;
  let nextQuestionIndex = state.questionIndex + 1;
  if (nextQuestionIndex >= levels[state.levelIndex].questions.length) {
    nextLevelIndex = state.levelIndex + 1;
    nextQuestionIndex = 0;
  }

  const wonNow = nextLevelIndex >= levels.length;
  const correct = selectedIndex === q.correct;
  const streak = correct ? state.streak + 1 : 0;

  // 1. Combo: +5 pts extra desde el 2.º acierto seguido
  const comboBonus = correct && streak >= 2 ? 5 : 0;

  // 2. Recuperación de vida: +1 vida una sola vez al llegar a 3 seguidos
  const canRecover = correct && streak === 3 && !state.recoveryUsed && state.lives < MAX_LIVES;
  const recoveryUsed = state.recoveryUsed || canRecover;
  const lives = Math.max(0, state.lives - (correct ? 0 : 1) + (canRecover ? 1 : 0));

  if (lives === 0) {
    const scoreLost = state.score + (correct ? 10 : 0) + comboBonus;
    const historyLost = [
      ...state.history,
      { questionId: q.id, level: state.levelIndex + 1, choice: selectedIndex, correct, scoreAfter: scoreLost },
    ];
    return {
      ...state, score: scoreLost, lives: 0, history: historyLost, streak, recoveryUsed,
      lastResult: 'incorrect', phase: 'lost',
    };
  }
  
  const surpriseCompleted = state.surpriseCompleted || wonNow;
  const surpriseBonus = !state.surpriseCompleted && wonNow ? 25 : 0;

  const score = state.score + (correct ? 10 : 0) + comboBonus + surpriseBonus;
  const history = [
    ...state.history,
    { questionId: q.id, level: state.levelIndex + 1, choice: selectedIndex, correct, scoreAfter: score },
  ];

  return { ...state, score, lives, history, streak, recoveryUsed, surpriseCompleted, lastResult: correct ? 'correct' : 'incorrect', levelIndex: nextLevelIndex, questionIndex: nextQuestionIndex,phase: wonNow ? 'won' : 'playing', };
}

module.exports = {
  MAX_LIVES, createInitialState, startGame, tick,
  currentQuestion, chooseAnswer,
};