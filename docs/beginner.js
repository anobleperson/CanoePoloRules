/* beginner.js — Beginner quiz logic */

(function () {
  'use strict';

  const SESSION_SIZE = 10;
  const LETTERS = ['A', 'B', 'C', 'D'];

  let allQuestions = [];
  let session = [];       // {question, displayOrder, displayCorrectIndex}
  let current = 0;
  let score = 0;

  // ── Bootstrap ──────────────────────────────────────────────────────────────

  fetch('beginner.json')
    .then(r => {
      if (!r.ok) throw new Error('Failed to load beginner.json');
      return r.json();
    })
    .then(data => {
      allQuestions = data;
      document.getElementById('btnStart').disabled = false;
      initStart();
    })
    .catch(err => {
      document.getElementById('screenStart').querySelector('.card').innerHTML =
        '<p style="color:var(--color-incorrect)">Could not load questions: ' + err.message + '</p>';
    });

  // ── Start screen ───────────────────────────────────────────────────────────

  function initStart() {
    showScreen('screenStart');
    document.getElementById('btnStart').addEventListener('click', startQuiz);
    document.getElementById('btnRestart').addEventListener('click', startQuiz);
  }

  function startQuiz() {
    score = 0;
    current = 0;
    session = buildSession(allQuestions, SESSION_SIZE);
    showQuestion(0);
  }

  // ── Session building ───────────────────────────────────────────────────────

  function buildSession(questions, n) {
    const pool = shuffle(questions.slice());
    const picked = pool.slice(0, Math.min(n, pool.length));
    return picked.map(q => {
      const order = shuffledOrder(q.options.length);
      const displayCorrectIndex = order.indexOf(q.correctIndex);
      return { question: q, displayOrder: order, displayCorrectIndex };
    });
  }

  // Fisher-Yates shuffle, returns new array
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // Returns array of option indices in a shuffled display order
  // e.g. [2, 0, 3, 1] means display-slot 0 shows option[2], etc.
  function shuffledOrder(n) {
    const indices = Array.from({ length: n }, (_, i) => i);
    return shuffle(indices);
  }

  // ── Question display ───────────────────────────────────────────────────────

  function showQuestion(index) {
    const { question, displayOrder, displayCorrectIndex } = session[index];
    const total = session.length;

    // Progress
    updateProgress('qNum', 'qTotal', 'progressFill', index + 1, total);

    // Meta (chapter / rule)
    const meta = document.getElementById('questionMeta');
    meta.textContent = question.topic;

    // Question text
    const questionText = document.getElementById('questionText');
    questionText.innerHTML =
      '<span class="visually-hidden">Question ' + (index + 1) + ' of ' + total + '. </span>' +
      escHtml(question.question);

    // Options
    const list = document.getElementById('optionsList');
    list.innerHTML = '';
    displayOrder.forEach((originalIndex, displayIndex) => {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.className = 'option-btn';
      btn.dataset.displayIndex = displayIndex;
      btn.innerHTML =
        '<span class="option-letter">' + LETTERS[displayIndex] + '</span>' +
        '<span class="option-text">' + escHtml(question.options[originalIndex]) + '</span>';
      btn.addEventListener('click', () => handleAnswer(displayIndex, displayCorrectIndex, index));
      li.appendChild(btn);
      list.appendChild(li);
    });

    showScreen('screenQuestion');
    // Move focus to the question, so keyboard and screen reader users keep their
    // place and no focus ring is carried onto the new option buttons.
    window.scrollTo(0, 0);
    questionText.focus({ preventScroll: true });
  }

  // ── Answer handling ────────────────────────────────────────────────────────

  function handleAnswer(chosen, correct, index) {
    const isCorrect = chosen === correct;
    if (isCorrect) score++;

    // Disable all options and mark correct/incorrect
    const btns = document.querySelectorAll('.option-btn');
    btns.forEach((btn, i) => {
      btn.disabled = true;
      // The tick or cross means the marking doesn't rely on colour alone
      if (i === correct) {
        btn.classList.add('correct');
        btn.querySelector('.option-letter').textContent = '\u2713';
      } else if (i === chosen) {
        btn.classList.add('incorrect');
        btn.querySelector('.option-letter').textContent = '\u2717';
      }
    });

    // Show feedback after a pause — longer when wrong so the correct answer registers
    setTimeout(() => showFeedback(index, chosen, isCorrect), isCorrect ? 300 : 1200);
  }

  // ── Feedback display ───────────────────────────────────────────────────────

  function showFeedback(index, chosen, isCorrect) {
    const { question, displayOrder } = session[index];
    const total = session.length;

    updateProgress('fbQNum', 'fbQTotal', 'fbProgressFill', index + 1, total);

    const card = document.getElementById('feedbackCard');
    card.className = 'card feedback-card ' + (isCorrect ? 'correct' : 'incorrect');

    const result = document.getElementById('feedbackResult');
    result.className = 'feedback-result ' + (isCorrect ? 'correct' : 'incorrect');
    result.textContent = isCorrect ? 'Correct! Well done!' : 'Not quite!';

    // Repeat the question and answers, so the reason can be read beside them
    document.getElementById('feedbackQuestion').textContent = question.question;
    document.getElementById('feedbackYours').hidden = isCorrect;
    document.getElementById('feedbackYoursText').textContent = question.options[displayOrder[chosen]];
    document.getElementById('feedbackCorrectText').textContent = question.options[question.correctIndex];

    document.getElementById('feedbackExplanation').textContent = question.explanation;

    // Optional rule link
    const ruleLink = document.getElementById('feedbackRuleLink');
    if (question.rule) {
      ruleLink.hidden = false;
      ruleLink.href = 'rules.html#' + question.rule;
    } else {
      ruleLink.hidden = true;
    }

    // Next button label
    const btnNext = document.getElementById('btnNext');
    const isLast = index >= total - 1;
    btnNext.textContent = isLast ? 'See Results' : 'Next Question';

    btnNext.onclick = () => {
      if (isLast) {
        showEnd();
      } else {
        current++;
        showQuestion(current);
      }
    };

    showScreen('screenFeedback');
    window.scrollTo(0, 0);
    result.focus({ preventScroll: true });
  }

  // ── End screen ─────────────────────────────────────────────────────────────

  function showEnd() {
    const total = session.length;
    const pct = Math.round((score / total) * 100);

    document.getElementById('scoreFraction').textContent = score + ' / ' + total;
    document.getElementById('scorePercent').textContent = pct + '%';
    document.getElementById('scoreMessage').textContent = scoreMessage(pct);

    showScreen('screenEnd');
    window.scrollTo(0, 0);
    document.getElementById('endHeading').focus({ preventScroll: true });
  }

  function scoreMessage(pct) {
    if (pct >= 90) return 'Amazing! You really know your canoe polo rules!';
    if (pct >= 70) return 'Great job! You know lots about canoe polo.';
    if (pct >= 50) return 'Good try! Have another go to learn even more.';
    return 'Nice effort! Every game you play makes you better. Try again!';
  }

  // ── Helpers ────────────────────────────────────────────────────────────────

  function showScreen(id) {
    ['screenStart', 'screenQuestion', 'screenFeedback', 'screenEnd'].forEach(s => {
      const el = document.getElementById(s);
      el.hidden = s !== id;
    });
  }

  function updateProgress(numId, totalId, fillId, current, total) {
    document.getElementById(numId).textContent = current;
    document.getElementById(totalId).textContent = total;
    const fill = document.getElementById(fillId);
    const pct = (current / total) * 100;
    fill.style.width = pct + '%';
    fill.closest('.progress-bar').setAttribute('aria-valuenow', current);
  }

  function escHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

}());
