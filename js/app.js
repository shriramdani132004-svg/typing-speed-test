// Main Typing Speed Test Application Logic
class TypingTestApp {
  constructor() {
    // Config & State
    this.timeOptions = [30, 60, 120];
    this.selectedTime = parseInt(localStorage.getItem('typing_time_mode')) || 60;
    if (!this.timeOptions.includes(this.selectedTime)) this.selectedTime = 60;

    this.wordsList = [];
    this.wordIndex = 0;
    this.letterIndex = 0;
    this.isTestRunning = false;
    this.isTestFinished = false;
    this.timerInterval = null;
    this.timeRemaining = this.selectedTime;
    this.timeElapsed = 0;

    // Metrics tracking
    this.correctChars = 0;
    this.incorrectChars = 0;
    this.extraChars = 0;
    this.missedChars = 0;
    this.totalKeystrokes = 0;
    this.timelineData = [];
    this.secondKeystrokes = 0;
    this.secondErrors = 0;

    // DOM Elements
    this.wordsContainer = document.getElementById('words-container');
    this.wordsWrapper = document.getElementById('words-wrapper');
    this.caret = document.getElementById('caret');
    this.timerDisplay = document.getElementById('live-timer');
    this.liveWpmDisplay = document.getElementById('live-wpm');
    this.liveAccDisplay = document.getElementById('live-acc');
    this.progressBar = document.getElementById('progress-bar');
    this.focusOverlay = document.getElementById('focus-overlay');
    this.capsLockWarning = document.getElementById('caps-warning');

    // Modals
    this.resultsModal = document.getElementById('results-modal');
    this.historyModal = document.getElementById('history-modal');
    this.settingsModal = document.getElementById('settings-modal');

    // Helpers
    this.chart = new PerformanceChart('results-chart');
    this.confetti = new ConfettiCannon('confetti-canvas');
    this.sound = soundEngine;

    this.init();
  }

  init() {
    this.applyTheme(localStorage.getItem('typing_theme') || 'default-dark');
    this.setupEventListeners();
    this.setupModeButtons();
    this.setupSoundControls();
    this.resetTest();
  }

  setupEventListeners() {
    // Global Keyboard Listeners
    window.addEventListener('keydown', (e) => this.handleKeyDown(e));
    window.addEventListener('keyup', (e) => this.checkCapsLock(e));

    // Focus handling
    this.wordsWrapper.addEventListener('click', () => {
      this.wordsWrapper.focus();
      this.hideFocusOverlay();
    });

    this.focusOverlay.addEventListener('click', () => {
      this.wordsWrapper.focus();
      this.hideFocusOverlay();
    });

    window.addEventListener('blur', () => {
      if (this.isTestRunning) {
        this.showFocusOverlay();
      }
    });

    window.addEventListener('focus', () => {
      this.hideFocusOverlay();
    });

    // Reset Button in typing area
    document.getElementById('btn-reset').addEventListener('click', () => this.resetTest());

    // Results Modal Buttons
    document.getElementById('btn-restart-test').addEventListener('click', () => {
      this.closeModal(this.resultsModal);
      this.resetTest();
    });

    document.getElementById('btn-next-test').addEventListener('click', () => {
      this.closeModal(this.resultsModal);
      this.resetTest();
    });

    document.getElementById('btn-share-result').addEventListener('click', () => this.shareResults());

    // Navigation & Modal triggers
    document.getElementById('btn-history').addEventListener('click', () => this.showHistory());
    document.getElementById('btn-settings').addEventListener('click', () => this.openModal(this.settingsModal));

    // Modal Close Buttons
    document.querySelectorAll('.btn-close-modal').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const modal = e.target.closest('.modal-backdrop');
        if (modal) this.closeModal(modal);
      });
    });

    // Click outside modal to close
    document.querySelectorAll('.modal-backdrop').forEach(modal => {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) this.closeModal(modal);
      });
    });

    // Clear History Button
    document.getElementById('btn-clear-history').addEventListener('click', () => {
      if (confirm('Are you sure you want to clear your test history?')) {
        localStorage.removeItem('typing_test_history');
        this.renderHistoryList();
        this.showToast('History cleared.');
      }
    });

    // Theme Picker in Header and Settings
    const themeSelect = document.getElementById('theme-select');
    if (themeSelect) {
      themeSelect.value = localStorage.getItem('typing_theme') || 'default-dark';
      themeSelect.addEventListener('change', (e) => this.applyTheme(e.target.value));
    }

    // Window Resize -> Recalculate Caret & Chart
    window.addEventListener('resize', () => {
      this.updateCaretPosition();
      if (!this.resultsModal.classList.contains('hidden')) {
        this.chart.render(this.timelineData);
      }
    });
  }

  setupModeButtons() {
    const modeButtons = document.querySelectorAll('.mode-btn');
    modeButtons.forEach(btn => {
      const time = parseInt(btn.dataset.time);
      if (time === this.selectedTime) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }

      btn.addEventListener('click', () => {
        modeButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.selectedTime = time;
        localStorage.setItem('typing_time_mode', time);
        this.resetTest();
      });
    });
  }

  setupSoundControls() {
    const soundSelect = document.getElementById('sound-type-select');
    const volumeSlider = document.getElementById('sound-volume-slider');
    const soundToggle = document.getElementById('btn-sound-toggle');

    if (soundSelect) {
      soundSelect.value = this.sound.soundType;
      soundSelect.addEventListener('change', (e) => {
        this.sound.setSoundType(e.target.value);
        this.updateSoundToggleIcon();
        this.sound.playKeySound();
      });
    }

    if (volumeSlider) {
      volumeSlider.value = this.sound.volume * 100;
      volumeSlider.addEventListener('input', (e) => {
        this.sound.setVolume(e.target.value / 100);
      });
    }

    if (soundToggle) {
      this.updateSoundToggleIcon();
      soundToggle.addEventListener('click', () => {
        if (this.sound.soundType === 'off') {
          this.sound.setSoundType('mechanical');
          if (soundSelect) soundSelect.value = 'mechanical';
          this.showToast('Sound enabled: Mechanical Click');
        } else {
          this.sound.setSoundType('off');
          if (soundSelect) soundSelect.value = 'off';
          this.showToast('Sound muted');
        }
        this.updateSoundToggleIcon();
      });
    }
  }

  updateSoundToggleIcon() {
    const icon = document.getElementById('sound-icon');
    if (!icon) return;
    if (this.sound.soundType === 'off') {
      icon.innerHTML = '<path d="M11 5L6 9H2v6h4l5 4V5z"></path><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line>';
    } else {
      icon.innerHTML = '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path>';
    }
  }

  applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('typing_theme', theme);
    const themeSelect = document.getElementById('theme-select');
    if (themeSelect && themeSelect.value !== theme) {
      themeSelect.value = theme;
    }
  }

  resetTest() {
    clearInterval(this.timerInterval);
    this.isTestRunning = false;
    this.isTestFinished = false;
    this.timeRemaining = this.selectedTime;
    this.timeElapsed = 0;
    this.wordIndex = 0;
    this.letterIndex = 0;

    this.correctChars = 0;
    this.incorrectChars = 0;
    this.extraChars = 0;
    this.missedChars = 0;
    this.totalKeystrokes = 0;
    this.timelineData = [];
    this.secondKeystrokes = 0;
    this.secondErrors = 0;

    // Reset Displays
    this.timerDisplay.textContent = this.selectedTime;
    this.liveWpmDisplay.textContent = '0';
    this.liveAccDisplay.textContent = '100%';
    this.progressBar.style.width = '0%';

    // Generate word list (around 120 lowercase words for smooth continuous typing)
    this.wordsList = generateWordList(150);
    this.renderWords();
    this.wordsWrapper.style.transform = 'translateY(0px)';
    
    // Position Caret
    setTimeout(() => this.updateCaretPosition(), 20);
    this.hideFocusOverlay();
  }

  renderWords() {
    this.wordsContainer.innerHTML = '';
    const fragment = document.createDocumentFragment();

    this.wordsList.forEach((wordText, wIdx) => {
      const wordDiv = document.createElement('div');
      wordDiv.className = 'word';
      if (wIdx === 0) wordDiv.classList.add('active');

      for (let lIdx = 0; lIdx < wordText.length; lIdx++) {
        const letterSpan = document.createElement('span');
        letterSpan.className = 'letter';
        letterSpan.textContent = wordText[lIdx];
        wordDiv.appendChild(letterSpan);
      }

      fragment.appendChild(wordDiv);
    });

    this.wordsContainer.appendChild(fragment);
  }

  handleKeyDown(e) {
    // If modal is open, let user press Tab/Enter to restart or Escape to close
    if (!this.resultsModal.classList.contains('hidden') || !this.historyModal.classList.contains('hidden') || !this.settingsModal.classList.contains('hidden')) {
      if (e.key === 'Escape') {
        this.closeModal(this.resultsModal);
        this.closeModal(this.historyModal);
        this.closeModal(this.settingsModal);
      }
      if (e.key === 'Tab' || e.key === 'Enter') {
        if (!this.resultsModal.classList.contains('hidden')) {
          e.preventDefault();
          this.closeModal(this.resultsModal);
          this.resetTest();
        }
      }
      return;
    }

    // Quick restart on Tab + Enter or pure Tab
    if (e.key === 'Tab') {
      e.preventDefault();
      this.resetTest();
      return;
    }

    // Escape resets test
    if (e.key === 'Escape') {
      e.preventDefault();
      this.resetTest();
      return;
    }

    // Ignore non-printable functional keys (except Backspace and Space)
    if (e.key === 'Shift' || e.key === 'Control' || e.key === 'Alt' || e.key === 'Meta' || e.key === 'CapsLock') {
      return;
    }

    // If test is finished, ignore typing
    if (this.isTestFinished) return;

    // Start test on first valid keypress
    if (!this.isTestRunning) {
      if (e.key.length === 1 || e.key === 'Backspace' || e.key === ' ') {
        this.startTest();
      }
    }

    const currentWordEl = this.wordsContainer.children[this.wordIndex];
    if (!currentWordEl) return;
    const currentTargetWord = this.wordsList[this.wordIndex];

    // Handle Ctrl+Backspace (Delete entire current word typed)
    if (e.key === 'Backspace' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      this.sound.playKeySound();
      this.handleWordBackspace(currentWordEl, currentTargetWord);
      return;
    }

    // Handle Backspace
    if (e.key === 'Backspace') {
      e.preventDefault();
      this.sound.playKeySound();
      this.handleBackspace(currentWordEl, currentTargetWord);
      return;
    }

    // Handle Space (Jump to next word)
    if (e.key === ' ') {
      e.preventDefault();
      this.sound.playKeySound(true);
      this.handleSpace(currentWordEl, currentTargetWord);
      return;
    }

    // Handle single character input (letters only or punctuation)
    if (e.key.length === 1) {
      e.preventDefault();
      const inputChar = e.key.toLowerCase(); // keep small letters words
      this.handleCharacter(inputChar, currentWordEl, currentTargetWord);
    }
  }

  handleCharacter(char, wordEl, targetWord) {
    this.totalKeystrokes++;
    this.secondKeystrokes++;

    const letterElements = wordEl.querySelectorAll('.letter:not(.extra)');
    const allLetterEls = wordEl.querySelectorAll('.letter');

    if (this.letterIndex < targetWord.length) {
      const targetChar = targetWord[this.letterIndex];
      const letterEl = letterElements[this.letterIndex];

      if (char === targetChar) {
        letterEl.className = 'letter correct';
        this.correctChars++;
        this.sound.playKeySound();
      } else {
        letterEl.className = 'letter incorrect';
        this.incorrectChars++;
        this.secondErrors++;
        this.sound.playErrorSound();
      }
      this.letterIndex++;
    } else {
      // Extra characters beyond target word length (max 12 extra chars)
      if (allLetterEls.length < targetWord.length + 12) {
        const extraSpan = document.createElement('span');
        extraSpan.className = 'letter extra incorrect';
        extraSpan.textContent = char;
        wordEl.appendChild(extraSpan);
        this.extraChars++;
        this.incorrectChars++;
        this.secondErrors++;
        this.letterIndex++;
        this.sound.playErrorSound();
      }
    }

    this.updateLiveStats();
    this.updateCaretPosition();
  }

  handleBackspace(wordEl, targetWord) {
    const allLetterEls = wordEl.querySelectorAll('.letter');

    if (this.letterIndex > 0) {
      this.letterIndex--;
      const targetEl = allLetterEls[this.letterIndex];

      if (targetEl.classList.contains('extra')) {
        targetEl.remove();
        this.extraChars--;
        this.incorrectChars--;
      } else {
        if (targetEl.classList.contains('correct')) {
          this.correctChars--;
        } else if (targetEl.classList.contains('incorrect')) {
          this.incorrectChars--;
        }
        targetEl.className = 'letter';
      }
    } else if (this.wordIndex > 0) {
      // Allow jumping back to previous word if user made a mistake
      const prevWordEl = this.wordsContainer.children[this.wordIndex - 1];
      if (prevWordEl && prevWordEl.classList.contains('has-error')) {
        wordEl.classList.remove('active');
        prevWordEl.classList.remove('has-error');
        prevWordEl.classList.add('active');
        this.wordIndex--;

        const prevLetters = prevWordEl.querySelectorAll('.letter');
        this.letterIndex = prevLetters.length;
        this.handleAutoScroll();
      }
    }

    this.updateLiveStats();
    this.updateCaretPosition();
  }

  handleWordBackspace(wordEl, targetWord) {
    const allLetterEls = Array.from(wordEl.querySelectorAll('.letter'));
    allLetterEls.forEach(el => {
      if (el.classList.contains('extra')) {
        el.remove();
        this.extraChars--;
        this.incorrectChars--;
      } else {
        if (el.classList.contains('correct')) this.correctChars--;
        if (el.classList.contains('incorrect')) this.incorrectChars--;
        el.className = 'letter';
      }
    });
    this.letterIndex = 0;
    this.updateLiveStats();
    this.updateCaretPosition();
  }

  handleSpace(wordEl, targetWord) {
    if (this.letterIndex === 0) return; // don't skip empty words

    const letterElements = wordEl.querySelectorAll('.letter:not(.extra)');
    let hasError = false;

    // Check if word was left incomplete (missed characters)
    if (this.letterIndex < targetWord.length) {
      hasError = true;
      for (let i = this.letterIndex; i < targetWord.length; i++) {
        letterElements[i].classList.add('missed');
        this.missedChars++;
      }
    }

    // Check for any incorrect letters in current word
    const incorrectLetters = wordEl.querySelectorAll('.letter.incorrect, .letter.missed, .letter.extra');
    if (incorrectLetters.length > 0) {
      hasError = true;
      wordEl.classList.add('has-error');
    }

    // Move to next word
    wordEl.classList.remove('active');
    this.wordIndex++;

    // If running out of words, append more seamlessly
    if (this.wordIndex >= this.wordsList.length - 20) {
      const newWords = generateWordList(50);
      this.wordsList = this.wordsList.concat(newWords);
      newWords.forEach(w => {
        const wDiv = document.createElement('div');
        wDiv.className = 'word';
        for (let c of w) {
          const lSpan = document.createElement('span');
          lSpan.className = 'letter';
          lSpan.textContent = c;
          wDiv.appendChild(lSpan);
        }
        this.wordsContainer.appendChild(wDiv);
      });
    }

    const nextWordEl = this.wordsContainer.children[this.wordIndex];
    if (nextWordEl) {
      nextWordEl.classList.add('active');
      this.letterIndex = 0;
      this.handleAutoScroll();
    }

    this.updateLiveStats();
    this.updateCaretPosition();
  }

  handleAutoScroll() {
    const activeWord = this.wordsContainer.children[this.wordIndex];
    if (!activeWord) return;

    const firstWord = this.wordsContainer.children[0];
    const lineHeight = 48; // estimated word line height
    const currentTop = activeWord.offsetTop - firstWord.offsetTop;

    if (currentTop > lineHeight) {
      const scrollOffset = currentTop - lineHeight;
      this.wordsContainer.style.transform = `translateY(-${scrollOffset}px)`;
    } else {
      this.wordsContainer.style.transform = `translateY(0px)`;
    }
  }

  updateCaretPosition() {
    if (!this.caret || this.isTestFinished) return;

    const activeWord = this.wordsContainer.children[this.wordIndex];
    if (!activeWord) return;

    const letters = activeWord.querySelectorAll('.letter');
    let targetX = 0;
    let targetY = 0;

    const containerRect = this.wordsWrapper.getBoundingClientRect();

    if (this.letterIndex < letters.length) {
      const letter = letters[this.letterIndex];
      const letterRect = letter.getBoundingClientRect();
      targetX = letterRect.left - containerRect.left;
      targetY = letterRect.top - containerRect.top;
    } else if (letters.length > 0) {
      const lastLetter = letters[letters.length - 1];
      const lastRect = lastLetter.getBoundingClientRect();
      targetX = lastRect.right - containerRect.left;
      targetY = lastRect.top - containerRect.top;
    } else {
      const wordRect = activeWord.getBoundingClientRect();
      targetX = wordRect.left - containerRect.left;
      targetY = wordRect.top - containerRect.top;
    }

    this.caret.style.transform = `translate(${targetX}px, ${targetY}px)`;
  }

  startTest() {
    this.isTestRunning = true;
    this.timeRemaining = this.selectedTime;
    this.timeElapsed = 0;

    this.timerInterval = setInterval(() => {
      this.timeElapsed++;
      this.timeRemaining--;

      this.timerDisplay.textContent = this.timeRemaining;

      // Update progress bar
      const progressPercent = ((this.selectedTime - this.timeRemaining) / this.selectedTime) * 100;
      this.progressBar.style.width = `${progressPercent}%`;

      // Calculate second-by-second WPM and record timeline
      const currentMinutes = this.timeElapsed / 60;
      const curWpm = Math.round((this.correctChars / 5) / currentMinutes) || 0;
      const curRawWpm = Math.round((this.totalKeystrokes / 5) / currentMinutes) || 0;

      this.timelineData.push({
        second: this.timeElapsed,
        wpm: curWpm,
        rawWpm: curRawWpm,
        errors: this.secondErrors
      });

      this.secondErrors = 0;
      this.secondKeystrokes = 0;

      this.updateLiveStats();

      if (this.timeRemaining <= 0) {
        this.finishTest();
      }
    }, 1000);
  }

  updateLiveStats() {
    const minutes = Math.max(this.timeElapsed, 1) / 60;
    const currentWpm = Math.round((this.correctChars / 5) / minutes) || 0;
    const totalTyped = this.correctChars + this.incorrectChars;
    const currentAcc = totalTyped > 0 ? Math.round((this.correctChars / totalTyped) * 100) : 100;

    this.liveWpmDisplay.textContent = currentWpm;
    this.liveAccDisplay.textContent = `${currentAcc}%`;
  }

  finishTest() {
    clearInterval(this.timerInterval);
    this.isTestRunning = false;
    this.isTestFinished = true;

    // Final calculations
    const minutes = this.selectedTime / 60;
    const finalWpm = Math.round((this.correctChars / 5) / minutes) || 0;
    const finalRawWpm = Math.round((this.totalKeystrokes / 5) / minutes) || 0;
    const totalTyped = this.correctChars + this.incorrectChars + this.extraChars;
    const finalAcc = totalTyped > 0 ? Math.round((this.correctChars / totalTyped) * 100) : 100;

    // Consistency % calculation using standard deviation of timeline WPMs
    let consistency = 100;
    if (this.timelineData.length > 2) {
      const wpms = this.timelineData.map(d => d.wpm);
      const mean = wpms.reduce((a, b) => a + b, 0) / wpms.length;
      const variance = wpms.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / wpms.length;
      const stdDev = Math.sqrt(variance);
      consistency = Math.max(0, Math.min(100, Math.round(100 - (stdDev / (mean || 1)) * 100)));
    }

    const speedCategory = this.getSpeedCategory(finalWpm);
    const isNewBest = this.saveResultToHistory({
      date: new Date().toISOString(),
      wpm: finalWpm,
      rawWpm: finalRawWpm,
      accuracy: finalAcc,
      consistency: consistency,
      time: this.selectedTime,
      correctChars: this.correctChars,
      incorrectChars: this.incorrectChars,
      extraChars: this.extraChars,
      missedChars: this.missedChars
    });

    // Populate Results Modal
    document.getElementById('result-wpm-hero').textContent = finalWpm;
    document.getElementById('result-badge').textContent = speedCategory.label;
    document.getElementById('result-badge').className = `rating-badge ${speedCategory.className}`;
    document.getElementById('result-acc').textContent = `${finalAcc}%`;
    document.getElementById('result-raw').textContent = finalRawWpm;
    document.getElementById('result-consistency').textContent = `${consistency}%`;
    document.getElementById('result-time').textContent = `${this.selectedTime}s`;
    document.getElementById('result-chars').textContent = `${this.correctChars}/${this.incorrectChars}/${this.extraChars}/${this.missedChars}`;

    const pbBadge = document.getElementById('result-pb-badge');
    if (isNewBest) {
      pbBadge.classList.remove('hidden');
      this.confetti.fire(3000);
    } else {
      pbBadge.classList.add('hidden');
      if (finalAcc >= 95 && finalWpm >= 50) {
        this.confetti.fire(1800);
      }
    }

    // Open Modal and render chart
    this.openModal(this.resultsModal);
    setTimeout(() => {
      this.chart.render(this.timelineData);
    }, 150);
  }

  getSpeedCategory(wpm) {
    if (wpm >= 120) return { label: '⚡ Godspeed', className: 'rank-god' };
    if (wpm >= 100) return { label: '🔥 Master', className: 'rank-master' };
    if (wpm >= 80) return { label: '🚀 Professional', className: 'rank-pro' };
    if (wpm >= 60) return { label: '⭐ Fast', className: 'rank-fast' };
    if (wpm >= 40) return { label: '👍 Intermediate', className: 'rank-intermediate' };
    return { label: '🌱 Beginner', className: 'rank-beginner' };
  }

  saveResultToHistory(result) {
    let history = [];
    try {
      history = JSON.parse(localStorage.getItem('typing_test_history') || '[]');
    } catch (e) {
      history = [];
    }

    // Check personal best for this mode
    const modeHistory = history.filter(h => h.time === result.time);
    const prevBest = modeHistory.reduce((max, h) => (h.wpm > max ? h.wpm : max), 0);
    const isNewBest = result.wpm > prevBest && result.wpm > 0;

    history.unshift(result);
    // Keep max 50 items
    if (history.length > 50) history = history.slice(0, 50);

    localStorage.setItem('typing_test_history', JSON.stringify(history));
    return isNewBest;
  }

  showHistory() {
    this.renderHistoryList();
    this.openModal(this.historyModal);
  }

  renderHistoryList() {
    const listEl = document.getElementById('history-list');
    let history = [];
    try {
      history = JSON.parse(localStorage.getItem('typing_test_history') || '[]');
    } catch (e) {
      history = [];
    }

    if (history.length === 0) {
      listEl.innerHTML = `
        <div class="empty-state">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <circle cx="12" cy="12" r="10"></circle>
            <polyline points="12 6 12 12 16 14"></polyline>
          </svg>
          <p>No test history yet. Complete a typing test to see your progress!</p>
        </div>`;
      document.getElementById('stat-total-tests').textContent = '0';
      document.getElementById('stat-avg-wpm').textContent = '0';
      document.getElementById('stat-best-wpm').textContent = '0';
      return;
    }

    // Stats calculations
    const totalTests = history.length;
    const avgWpm = Math.round(history.reduce((acc, h) => acc + h.wpm, 0) / totalTests);
    const bestWpm = Math.max(...history.map(h => h.wpm));

    document.getElementById('stat-total-tests').textContent = totalTests;
    document.getElementById('stat-avg-wpm').textContent = avgWpm;
    document.getElementById('stat-best-wpm').textContent = bestWpm;

    let html = `
      <table class="history-table">
        <thead>
          <tr>
            <th>WPM</th>
            <th>Accuracy</th>
            <th>Mode</th>
            <th>Raw</th>
            <th>Consistency</th>
            <th>Date</th>
          </tr>
        </thead>
        <tbody>
    `;

    history.forEach(item => {
      const d = new Date(item.date);
      const formattedDate = `${d.toLocaleDateString()} ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
      html += `
        <tr>
          <td><span class="history-wpm">${item.wpm}</span></td>
          <td>${item.accuracy}%</td>
          <td><span class="badge-mode">${item.time}s</span></td>
          <td>${item.rawWpm}</td>
          <td>${item.consistency}%</td>
          <td class="history-date">${formattedDate}</td>
        </tr>
      `;
    });

    html += `</tbody></table>`;
    listEl.innerHTML = html;
  }

  shareResults() {
    const wpm = document.getElementById('result-wpm-hero').textContent;
    const acc = document.getElementById('result-acc').textContent;
    const time = document.getElementById('result-time').textContent;
    const rank = document.getElementById('result-badge').textContent;

    const shareText = `⚡ TypeVelocity Speed Test\n🚀 Speed: ${wpm} WPM (${rank})\n🎯 Accuracy: ${acc}\n⏱️ Mode: ${time}\n🔥 Test your speed now!`;

    if (navigator.clipboard) {
      navigator.clipboard.writeText(shareText).then(() => {
        this.showToast('Results copied to clipboard!');
      }).catch(() => {
        this.fallbackCopy(shareText);
      });
    } else {
      this.fallbackCopy(shareText);
    }
  }

  fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    this.showToast('Results copied to clipboard!');
  }

  showToast(message) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('show');
    setTimeout(() => {
      toast.classList.remove('show');
    }, 2800);
  }

  checkCapsLock(e) {
    if (e.getModifierState && e.getModifierState('CapsLock')) {
      this.capsLockWarning.classList.remove('hidden');
    } else {
      this.capsLockWarning.classList.add('hidden');
    }
  }

  showFocusOverlay() {
    this.focusOverlay.classList.remove('hidden');
  }

  hideFocusOverlay() {
    this.focusOverlay.classList.add('hidden');
  }

  openModal(modal) {
    modal.classList.remove('hidden');
  }

  closeModal(modal) {
    modal.classList.add('hidden');
  }
}

// Initialize on DOMContentLoaded
document.addEventListener('DOMContentLoaded', () => {
  window.app = new TypingTestApp();
});
