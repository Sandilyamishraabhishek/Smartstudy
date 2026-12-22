/* ============================================================================
   SmartStudy — Live Interactive Learning Platform (Classes 6 to 12+)
   Includes: AI Question Generation (API + fallback), Timed Tests with Auto-Eval,
   Subject-wise & Topic-wise Analytics, Ollie AI Assistant & Admin Student Insights
   ============================================================================ */

(function () {
  const DATA = window.SMARTSTUDY_DATA;
  const STORE = window.SMARTSTUDY_STORE;
  const AI = window.SMARTSTUDY_AI;
  const UI = window.SMARTSTUDY_UI;
  const { ICONS, esc, showToast, launchConfetti, openModal, closeModal, mascotSVG } = UI;

  const appEl = document.getElementById('app');

  // Lightweight markdown bold renderer for safe escaped text
  function renderAiText(text) {
    return esc(text || '')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>');
  }

  // View navigation state
  const view = {
    page: 'dashboard', // 'dashboard' | 'class' | 'subject' | 'chapter' | 'tests' | 'analytics'
    authRole: 'student',
    authMode: 'login',
    showPassword: false,
    authError: '',
    classId: null,
    subjectId: null,
    chapterId: null,
    chapterFilter: 'all',
    chapterSearch: '',
    readerTab: 'notes',
    flashIndex: 0,
    flashFlipped: false,
    quizAnswers: {},
    quizSubmitted: false,
    quizAiExplains: {}, // qi -> { loading, text, source }
    chapterAiExplain: null, // { loading, text, source }
    adminTab: 'overview',
    adminClassFilter: 'all',
    adminSubjectFilter: 'all',
    adminChapterSearch: '',
    adminStudentSearch: '',
    globalSearch: '',
    // Timed Test Arena State
    testPhase: 'setup', // 'setup' | 'running' | 'result'
    testConfig: {
      classId: '8',
      subjectId: 'science',
      topic: '',
      difficulty: 'Medium',
      count: 5,
      minutes: 5
    },
    testGenerating: false,
    testSource: 'smart-fallback',
    testQuestions: [],
    testAnswers: {},
    testCurrentIdx: 0,
    testRemainingSec: 300,
    testTotalSec: 300,
    testIntervalId: null,
    testResult: null,
    testAiExplains: {}, // qi -> { loading, text, source }
    // Floating AI Chat State
    chatOpen: false,
    chatLoading: false,
    chatMessages: [
      { role: 'bot', text: 'Hi Explorer! I’m **Ollie AI** 🦉\nAsk me to explain any topic, simplify a tough formula, or help you prepare for a quiz!' }
    ]
  };

  // Focus Timer (Pomodoro)
  const timer = {
    seconds: 25 * 60,
    running: false,
    intervalId: null
  };

  // Check backend AI env status once
  AI.checkServerStatus().then(() => {
    // Only re-render status pill silently if needed
    const badge = document.getElementById('top-ai-status');
    if (badge) {
      const live = AI.hasLiveKey();
      badge.className = `ai-status-badge ${live ? 'live' : 'fallback'}`;
      badge.textContent = live ? '🟢 Live AI API' : '✨ Built-in AI Ready';
    }
  });

  function getClassMeta(classId) {
    return DATA.CLASSES_DATA.find((c) => c.id === classId) || DATA.CLASSES_DATA[0];
  }

  function getSubjectMeta(subjectId) {
    return DATA.SUBJECT_META[subjectId] || DATA.SUBJECT_META.science;
  }

  function getVisibleChapters(classId, subjectId) {
    const user = STORE.getCurrentUser();
    const isAdmin = user && user.role === 'admin';
    return STORE.getState().chapters
      .filter((c) => {
        if (classId && c.classId !== classId) return false;
        if (subjectId && c.subjectId !== subjectId) return false;
        if (!isAdmin && c.published === false) return false;
        return true;
      })
      .sort((a, b) => a.number - b.number);
  }

  function getClassProgress(user, classId) {
    const chapters = getVisibleChapters(classId);
    const done = chapters.filter((c) => (user.completed || []).includes(c.id)).length;
    const total = chapters.length || 1;
    return { done, total: chapters.length, pct: Math.round((done / total) * 100) };
  }

  function getSubjectProgress(user, classId, subjectId) {
    const chapters = getVisibleChapters(classId, subjectId);
    const done = chapters.filter((c) => (user.completed || []).includes(c.id)).length;
    const total = chapters.length || 1;
    return { done, total: chapters.length, pct: Math.round((done / total) * 100), chapters };
  }

  function getQuizAccuracy(user) {
    const analytics = STORE.getStudentAnalytics(user);
    return analytics.avgPct;
  }

  function formatTimer(sec) {
    const s = Math.max(0, sec);
    const m = String(Math.floor(s / 60)).padStart(2, '0');
    const r = String(s % 60).padStart(2, '0');
    return `${m}:${r}`;
  }

  function toggleTimer() {
    if (timer.running) {
      clearInterval(timer.intervalId);
      timer.running = false;
    } else {
      timer.running = true;
      timer.intervalId = setInterval(() => {
        if (timer.seconds > 0) {
          timer.seconds--;
          const el = document.getElementById('live-timer-val');
          if (el) el.textContent = formatTimer(timer.seconds);
        } else {
          clearInterval(timer.intervalId);
          timer.running = false;
          launchConfetti();
          showToast('Awesome focus session! Take a quick 5-minute stretch!', 'success');
          render();
        }
      }, 1000);
    }
    render();
  }

  function resetTimer(minutes) {
    clearInterval(timer.intervalId);
    timer.running = false;
    timer.seconds = (minutes || 25) * 60;
    render();
  }

  function stopTestTimer() {
    if (view.testIntervalId) {
      clearInterval(view.testIntervalId);
      view.testIntervalId = null;
    }
  }

  // Global navigation helpers
  function goDashboard() {
    stopTestTimer();
    view.page = 'dashboard';
    view.globalSearch = '';
    window.scrollTo({ top: 0, behavior: 'smooth' });
    render();
  }

  function goClass(classId) {
    stopTestTimer();
    view.page = 'class';
    view.classId = classId;
    view.subjectId = null;
    view.chapterId = null;
    view.globalSearch = '';
    window.scrollTo({ top: 0, behavior: 'smooth' });
    render();
  }

  function goSubject(classId, subjectId) {
    stopTestTimer();
    view.page = 'subject';
    view.classId = classId;
    view.subjectId = subjectId;
    view.chapterId = null;
    view.chapterFilter = 'all';
    view.chapterSearch = '';
    view.globalSearch = '';
    window.scrollTo({ top: 0, behavior: 'smooth' });
    render();
  }

  function goChapter(chapterId) {
    stopTestTimer();
    const ch = STORE.getState().chapters.find((c) => c.id === chapterId);
    if (!ch) return;
    view.page = 'chapter';
    view.classId = ch.classId;
    view.subjectId = ch.subjectId;
    view.chapterId = ch.id;
    view.readerTab = 'notes';
    view.flashIndex = 0;
    view.flashFlipped = false;
    view.quizAnswers = {};
    view.quizSubmitted = false;
    view.quizAiExplains = {};
    view.chapterAiExplain = null;
    view.globalSearch = '';
    STORE.setLastChapter(ch.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    render();
  }

  function goTests(preset) {
    stopTestTimer();
    const user = STORE.getCurrentUser();
    view.page = 'tests';
    view.testPhase = 'setup';
    view.testResult = null;
    view.testAiExplains = {};
    if (preset) {
      view.testConfig = { ...view.testConfig, ...preset };
    } else if (user && user.role === 'student') {
      view.testConfig.classId = user.classId || '8';
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
    render();
  }

  function goAnalytics() {
    stopTestTimer();
    view.page = 'analytics';
    window.scrollTo({ top: 0, behavior: 'smooth' });
    render();
  }

  // ==========================================================================
  // AI Actions (Live API + Smart Fallback)
  // ==========================================================================

  async function startTimedTest() {
    const cfg = view.testConfig;
    const cls = getClassMeta(cfg.classId);
    const subj = getSubjectMeta(cfg.subjectId);
    const topicName = (cfg.topic || '').trim() || `${subj.name} Mixed Practice`;

    view.testGenerating = true;
    render();

    const res = await AI.generateQuestions({
      classLabel: cls.label,
      subjectId: subj.id,
      subjectName: subj.name,
      topic: topicName,
      difficulty: cfg.difficulty,
      count: Number(cfg.count) || 5
    });

    view.testGenerating = false;
    view.testQuestions = res.questions || [];
    view.testSource = res.source;
    view.testConfig.topic = topicName;
    view.testAnswers = {};
    view.testCurrentIdx = 0;
    view.testTotalSec = (Number(cfg.minutes) || 5) * 60;
    view.testRemainingSec = view.testTotalSec;
    view.testPhase = 'running';
    view.testResult = null;
    view.testAiExplains = {};

    showToast(
      res.source === 'live-api'
        ? `🤖 Live AI generated ${view.testQuestions.length} fresh questions!`
        : `✨ SmartStudy AI generated ${view.testQuestions.length} questions!`,
      'success'
    );

    stopTestTimer();
    view.testIntervalId = setInterval(() => {
      if (view.testRemainingSec > 0) {
        view.testRemainingSec--;
        const pill = document.getElementById('test-countdown-val');
        const wrap = document.getElementById('test-countdown-wrap');
        if (pill) pill.textContent = formatTimer(view.testRemainingSec);
        if (wrap && view.testRemainingSec <= 60) wrap.classList.add('urgent');
      } else {
        stopTestTimer();
        showToast('⏰ Time is up! Auto-evaluating your test...', 'warn');
        evaluateTimedTest(true);
      }
    }, 1000);

    render();
  }

  async function evaluateTimedTest(autoSubmitted) {
    stopTestTimer();
    const qs = view.testQuestions;
    let score = 0;
    const wrongItems = [];
    const wrongIndices = [];

    qs.forEach((q, qi) => {
      const picked = view.testAnswers[qi];
      if (picked === q.answer) {
        score++;
      } else {
        wrongIndices.push(qi);
        wrongItems.push({
          q: q.q,
          chosen: picked !== undefined ? q.options[picked] : 'Not Answered',
          correct: q.options[q.answer],
          explain: q.explain
        });
      }
    });

    const total = qs.length || 1;
    const pct = Math.round((score / total) * 100);
    const timeTaken = Math.max(1, view.testTotalSec - view.testRemainingSec);
    const grade = pct >= 90 ? 'A+' : pct >= 80 ? 'A' : pct >= 65 ? 'B' : pct >= 50 ? 'C' : 'Try Again';

    const { xpEarned } = STORE.recordTestAttempt({
      classId: view.testConfig.classId,
      subjectId: view.testConfig.subjectId,
      topic: view.testConfig.topic,
      score,
      total,
      timeTaken,
      mode: view.testSource === 'live-api' ? 'AI Timed Test' : 'Timed Test',
      aiGenerated: view.testSource === 'live-api',
      wrongItems
    });

    view.testResult = { score, total, pct, timeTaken, grade, xpEarned, autoSubmitted };
    view.testPhase = 'result';
    view.testAiExplains = {};

    if (pct >= 60) launchConfetti();
    showToast(`Evaluated! Score: ${score}/${total} (${pct}%) • +${xpEarned} XP`, pct >= 60 ? 'success' : 'info');
    render();

    // Auto-explain every incorrect response with AI Assistant!
    const cls = getClassMeta(view.testConfig.classId);
    const subj = getSubjectMeta(view.testConfig.subjectId);
    wrongIndices.forEach(async (qi) => {
      const q = qs[qi];
      const picked = view.testAnswers[qi];
      const chosenOption = picked !== undefined ? q.options[picked] : 'Skipped / No answer';
      view.testAiExplains[qi] = { loading: true, text: '' };
      render();
      const res = await AI.explainWrongAnswer({
        classLabel: cls.label,
        subjectName: subj.name,
        topic: view.testConfig.topic,
        question: q.q,
        chosenOption,
        correctOption: q.options[q.answer],
        defaultExplain: q.explain
      });
      view.testAiExplains[qi] = { loading: false, text: res.text, source: res.source };
      if (view.page === 'tests' && view.testPhase === 'result') render();
    });
  }

  async function askChapterAiExplain(ch) {
    const cls = getClassMeta(ch.classId);
    const subj = getSubjectMeta(ch.subjectId);
    view.chapterAiExplain = { loading: true, text: '' };
    render();
    const res = await AI.explainTopic({
      classLabel: cls.label,
      subjectName: subj.name,
      topic: ch.title,
      summary: ch.summary
    });
    view.chapterAiExplain = { loading: false, text: res.text, source: res.source };
    if (view.page === 'chapter' && view.chapterId === ch.id) render();
  }

  async function openTopicExplainModal(classId, subjectId, topic) {
    const cls = getClassMeta(classId);
    const subj = getSubjectMeta(subjectId);
    openModal(`
      <div class="modal-head">
        <h3>🤖 Ollie AI — Explaining Topic</h3>
        <button type="button" class="icon-btn" id="modal-close">${ICONS.close}</button>
      </div>
      <div style="margin-bottom:10px;">
        <span class="pill-badge" style="background:${cls.soft};color:${cls.dark};">${esc(cls.label)}</span>
        <span class="pill-badge" style="background:${subj.soft};color:${subj.dark};">${esc(subj.name)}</span>
      </div>
      <h4 style="font-size:1.25rem;margin-bottom:10px;">${esc(topic)}</h4>
      <div id="modal-ai-explain-body" class="ai-explain-box">
        <div class="ai-loading"><span class="ai-spin"></span> Ollie AI is thinking of the simplest explanation...</div>
      </div>
      <div style="display:flex;gap:10px;margin-top:16px;">
        <button type="button" class="btn btn-primary" id="modal-practice-topic">⚡ Practice This Topic with AI Test</button>
        <button type="button" class="btn btn-soft" id="modal-close-2">Close</button>
      </div>
    `);
    document.getElementById('modal-close').onclick = closeModal;
    document.getElementById('modal-close-2').onclick = closeModal;
    document.getElementById('modal-practice-topic').onclick = () => {
      closeModal();
      goTests({ classId, subjectId, topic });
    };

    const res = await AI.explainTopic({ classLabel: cls.label, subjectName: subj.name, topic });
    const box = document.getElementById('modal-ai-explain-body');
    if (box) {
      box.innerHTML = `
        <div class="ai-explain-head">
          <span>🦉 Ollie AI Tutor</span>
          <span class="ai-status-badge ${res.source === 'live-api' ? 'live' : 'fallback'}">${res.source === 'live-api' ? 'Live API' : 'Smart AI'}</span>
        </div>
        <p>${renderAiText(res.text)}</p>
      `;
    }
  }

  function openAiSettingsModal() {
    const cfg = AI.getConfig();
    openModal(`
      <div class="modal-head">
        <h3>⚙️ AI API Settings</h3>
        <button type="button" class="icon-btn" id="modal-close">${ICONS.close}</button>
      </div>
      <p style="font-size:0.9rem;color:var(--ink-soft);font-weight:600;margin-bottom:14px;">
        Connect your own <strong>Google Gemini API</strong> or <strong>OpenAI API</strong> key to generate unlimited live questions, explanations, and tutoring answers. Without a key, SmartStudy’s built-in AI tutor keeps everything working automatically!
      </p>
      <form id="ai-settings-form">
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">AI Provider</label>
            <select class="form-select" id="ai-provider">
              <option value="gemini" ${cfg.provider === 'gemini' ? 'selected' : ''}>Google Gemini API</option>
              <option value="openai" ${cfg.provider === 'openai' ? 'selected' : ''}>OpenAI-Compatible API</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Model Name</label>
            <input class="form-input" id="ai-model" value="${esc(cfg.model)}" placeholder="gemini-2.5-flash" />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">API Key (stored locally in your browser)</label>
          <input class="form-input" id="ai-key" type="password" value="${esc(cfg.apiKey)}" placeholder="Paste your Gemini or OpenAI API key..." />
        </div>
        <div class="form-group" id="ai-baseurl-group" style="display:${cfg.provider === 'openai' ? 'block' : 'none'};">
          <label class="form-label">Custom Endpoint URL (OpenAI-compatible)</label>
          <input class="form-input" id="ai-baseurl" value="${esc(cfg.baseUrl)}" placeholder="https://api.openai.com/v1/chat/completions" />
        </div>
        <div style="display:flex;gap:10px;margin-top:8px;">
          <button type="submit" class="btn btn-primary" style="flex:1;">Save AI Settings</button>
          <button type="button" class="btn btn-danger-soft" id="ai-clear-key">Clear Key</button>
        </div>
      </form>
    `);

    document.getElementById('modal-close').onclick = closeModal;
    document.getElementById('ai-provider').onchange = (e) => {
      const p = e.target.value;
      document.getElementById('ai-baseurl-group').style.display = p === 'openai' ? 'block' : 'none';
      document.getElementById('ai-model').value = p === 'openai' ? 'gpt-4o-mini' : 'gemini-2.5-flash';
    };
    document.getElementById('ai-clear-key').onclick = () => {
      AI.saveConfig({ apiKey: '' });
      showToast('API key cleared. Using Built-in Smart AI.', 'info');
      closeModal();
      render();
    };
    document.getElementById('ai-settings-form').onsubmit = (e) => {
      e.preventDefault();
      AI.saveConfig({
        provider: document.getElementById('ai-provider').value,
        model: document.getElementById('ai-model').value.trim(),
        apiKey: document.getElementById('ai-key').value.trim(),
        baseUrl: document.getElementById('ai-baseurl').value.trim()
      });
      showToast(AI.hasLiveKey() ? '🟢 Live AI API Connected!' : 'Saved! Built-in AI active.', 'success');
      closeModal();
      render();
    };
  }

  // ==========================================================================
  // Render Entry
  // ==========================================================================

  function render() {
    const user = STORE.getCurrentUser();
    if (!user) {
      renderAuthPage();
      return;
    }

    let bodyHTML = '';
    if (view.page === 'class') bodyHTML = renderClassSubjectsView(user);
    else if (view.page === 'subject') bodyHTML = renderChaptersView(user);
    else if (view.page === 'chapter') bodyHTML = renderChapterReaderView(user);
    else if (view.page === 'tests') bodyHTML = renderTestsArenaView(user);
    else if (view.page === 'analytics') bodyHTML = renderAnalyticsView(user, true);
    else bodyHTML = user.role === 'admin' ? renderAdminDashboard(user) : renderStudentDashboard(user);

    appEl.innerHTML = `
      <div class="app-shell">
        ${renderTopbar(user)}
        <main class="main-container view-enter">
          ${renderQuickNavStrip(user)}
          ${bodyHTML}
        </main>
        <footer class="footer">
          <strong>SmartStudy</strong> — AI-Powered Learning Platform for Classes 6 to 12 &amp; Onwards 🌈 • Learn • Test • Grow
        </footer>
        ${renderFloatingAiWidget()}
      </div>
    `;

    bindAppEvents(user);
  }

  function renderQuickNavStrip(user) {
    const live = AI.hasLiveKey();
    return `
      <div class="quick-nav-strip">
        <button type="button" class="quick-nav-pill ${view.page === 'dashboard' ? 'active' : ''}" id="qn-dashboard">
          🏠 ${user.role === 'admin' ? 'Admin Dashboard' : 'Dashboard'}
        </button>
        <button type="button" class="quick-nav-pill ai-pill ${view.page === 'tests' ? 'active' : ''}" id="qn-tests">
          ⚡ AI Quizzes &amp; Timed Tests
        </button>
        ${user.role === 'student' ? `
          <button type="button" class="quick-nav-pill ${view.page === 'analytics' ? 'active' : ''}" id="qn-analytics">
            📊 My Performance Analysis
          </button>
        ` : ''}
        <button type="button" class="quick-nav-pill" id="qn-ai-settings" style="margin-left:auto;">
          ⚙️ AI API Settings
        </button>
        <span id="top-ai-status" class="ai-status-badge ${live ? 'live' : 'fallback'}" style="align-self:center;">
          ${live ? '🟢 Live AI API' : '✨ Built-in AI Ready'}
        </span>
      </div>
    `;
  }

  // ==========================================================================
  // 1. Login / Create Student Account Portal
  // ==========================================================================

  function renderAuthPage() {
    const totalChapters = STORE.getState().chapters.length;
    const isAdmin = view.authRole === 'admin';
    const isSignup = !isAdmin && view.authMode === 'signup';

    appEl.innerHTML = `
      <div class="auth-page view-enter">
        <header class="auth-topbar">
          <div class="brand">
            <span class="brand-mark">${ICONS.logo}</span>
            <span>Smart<span class="brand-accent">Study</span></span>
          </div>
          <div class="auth-tagline-pills">
            <span class="pill-badge" style="background:var(--sun-soft);color:#92400e;">⭐ Classes 6 to 12+</span>
            <span class="pill-badge" style="background:var(--purple-soft);color:var(--purple-dark);">🤖 AI Tutor &amp; Tests</span>
            <span class="pill-badge" style="background:var(--green-soft);color:#065f46;">📊 Performance Analytics</span>
          </div>
        </header>

        <section class="auth-grid">
          <div class="hero-panel">
            <div class="hero-eyebrow">🚀 AI-Powered Learning Made Bright &amp; Playful</div>
            <h1 class="hero-title">
              Every Class from <span class="hero-highlight">6 to 12+</span><br/>
              with Your Own <span class="hero-highlight-warm">AI Study Buddy!</span>
            </h1>
            <p class="hero-desc">
              Explore Hindi, English, Maths, Science &amp; Social Science, take AI-generated timed tests with automatic evaluation, get instant Ollie AI explanations for tricky answers, and track every subject &amp; topic!
            </p>

            <div class="hero-mascot-row">
              <div class="hero-mascot">${mascotSVG()}</div>
              <div>
                <h3 style="font-size:1.18rem;margin-bottom:4px;">Meet Ollie, your AI Tutor Owl! 🦉</h3>
                <p style="font-size:0.92rem;color:var(--ink-soft);font-weight:600;">
                  Got a question wrong? Ollie explains <strong>why</strong> in simple kid-friendly words! Generate fresh timed tests anytime using your Gemini or OpenAI API key (or our built-in smart AI).
                </p>
              </div>
            </div>

            <div class="hero-stats-grid">
              <div class="hero-stat" style="border-color:#bbf7d0;">
                <strong style="color:var(--green-dark);">8</strong>
                <span>Class Tracks</span>
              </div>
              <div class="hero-stat" style="border-color:#bae6fd;">
                <strong style="color:var(--sky);">6</strong>
                <span>Core Subjects</span>
              </div>
              <div class="hero-stat" style="border-color:#ddd6fe;">
                <strong style="color:var(--purple-dark);">${totalChapters}+</strong>
                <span>Live Chapters</span>
              </div>
              <div class="hero-stat" style="border-color:#fde68a;">
                <strong style="color:var(--orange-dark);">AI</strong>
                <span>Tests &amp; Tutor</span>
              </div>
            </div>

            <div class="subject-preview-row">
              <span class="subject-chip" style="border-color:#fdba74;color:#c2410c;">अ Hindi</span>
              <span class="subject-chip" style="border-color:#7dd3fc;color:#0369a1;">Aa English</span>
              <span class="subject-chip" style="border-color:#c4b5fd;color:#6d28d9;">∑ Maths</span>
              <span class="subject-chip" style="border-color:#6ee7b7;color:#047857;">⚗ Science</span>
              <span class="subject-chip" style="border-color:#fda4af;color:#be123c;">🌍 Social Science</span>
              <span class="subject-chip" style="border-color:#67e8f9;color:#0e7490;">&lt;/&gt; Coding (11–12+)</span>
            </div>
          </div>

          <div class="auth-card">
            <div class="auth-card-header">
              <h2>${isAdmin ? 'Admin Login Portal' : isSignup ? 'Create Student Account' : 'Welcome Back, Explorer!'}</h2>
              <p>${isAdmin ? 'Sign in as Admin to manage classes, chapters, AI settings & student performance.' : isSignup ? 'Fill in your details below to join SmartStudy instantly!' : 'Enter your email and password to open your dashboard.'}</p>
            </div>

            <div class="role-tabs" role="tablist">
              <button type="button" class="role-tab student ${view.authRole === 'student' ? 'active' : ''}" data-role="student">
                ${ICONS.user} Student Login
              </button>
              <button type="button" class="role-tab admin ${view.authRole === 'admin' ? 'active' : ''}" data-role="admin">
                ${ICONS.shield} Admin Login
              </button>
            </div>

            ${view.authError ? `<div class="auth-error">⚠️ ${esc(view.authError)}</div>` : ''}

            <form id="auth-form" autocomplete="off">
              ${isSignup ? `
                <div class="form-row">
                  <div class="form-group">
                    <label class="form-label" for="auth-name">Full Name</label>
                    <input class="form-input" id="auth-name" type="text" placeholder="e.g. Riya Verma" required />
                  </div>
                  <div class="form-group">
                    <label class="form-label" for="auth-class">Select Class</label>
                    <select class="form-select" id="auth-class">
                      ${DATA.CLASSES_DATA.map((c) => `<option value="${c.id}">${esc(c.label)}</option>`).join('')}
                    </select>
                  </div>
                </div>
              ` : ''}

              <div class="form-group">
                <label class="form-label" for="auth-email">Email Address</label>
                <div class="input-wrap">
                  <span class="input-icon">${ICONS.mail}</span>
                  <input class="form-input" id="auth-email" type="email" placeholder="${isAdmin ? 'admin@gmail.com' : 'student@smartstudy.edu'}" required />
                </div>
              </div>

              <div class="form-group">
                <label class="form-label" for="auth-password">Password</label>
                <div class="input-wrap">
                  <span class="input-icon">${ICONS.lock}</span>
                  <input class="form-input" id="auth-password" type="${view.showPassword ? 'text' : 'password'}" placeholder="Enter your password" required />
                  <button type="button" class="input-toggle" id="toggle-pw-btn" title="Show/Hide Password">
                    ${view.showPassword ? ICONS.eyeOff : ICONS.eye}
                  </button>
                </div>
              </div>

              <button type="submit" class="btn ${isAdmin ? 'btn-purple' : 'btn-primary'} btn-lg btn-block" style="margin-top:6px;">
                ${isSignup ? '🎉 Create Account & Start Learning' : isAdmin ? 'Open Admin Dashboard' : 'Login to Dashboard'}
                ${ICONS.arrowRight}
              </button>
            </form>

            ${!isAdmin ? `
              <button type="button" class="btn btn-block auth-cta-create" id="toggle-auth-mode">
                ${isSignup ? '← Back to Student Sign In' : '✨ New Student? Create Account Free'}
              </button>
            ` : ''}

            <div class="demo-box">
              <div class="demo-box-title">
                <span>⚡ Quick Demo Accounts (Click to Fill)</span>
              </div>
              <div class="demo-chips">
                <button type="button" class="demo-chip" id="fill-student-demo">
                  <strong>🎒 Student Demo (Class 8)</strong>
                  <span>student@smartstudy.edu</span>
                  <span>Password: <b>study123</b></span>
                </button>
                <button type="button" class="demo-chip" id="fill-admin-demo">
                  <strong>🛡️ Admin Login</strong>
                  <span>admin@gmail.com</span>
                  <span>Password: <b>admin</b></span>
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>
    `;

    appEl.querySelectorAll('.role-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        view.authRole = btn.dataset.role;
        view.authMode = 'login';
        view.authError = '';
        renderAuthPage();
      });
    });

    const toggleMode = document.getElementById('toggle-auth-mode');
    if (toggleMode) {
      toggleMode.addEventListener('click', () => {
        view.authMode = view.authMode === 'login' ? 'signup' : 'login';
        view.authError = '';
        renderAuthPage();
      });
    }

    const pwToggle = document.getElementById('toggle-pw-btn');
    if (pwToggle) {
      pwToggle.addEventListener('click', () => {
        const emailVal = document.getElementById('auth-email').value;
        const pwVal = document.getElementById('auth-password').value;
        const nameEl = document.getElementById('auth-name');
        const classEl = document.getElementById('auth-class');
        const nameVal = nameEl ? nameEl.value : '';
        const classVal = classEl ? classEl.value : '6';
        view.showPassword = !view.showPassword;
        renderAuthPage();
        document.getElementById('auth-email').value = emailVal;
        document.getElementById('auth-password').value = pwVal;
        if (document.getElementById('auth-name')) document.getElementById('auth-name').value = nameVal;
        if (document.getElementById('auth-class')) document.getElementById('auth-class').value = classVal;
      });
    }

    document.getElementById('fill-student-demo').addEventListener('click', () => {
      view.authRole = 'student';
      view.authMode = 'login';
      view.authError = '';
      renderAuthPage();
      document.getElementById('auth-email').value = 'student@smartstudy.edu';
      document.getElementById('auth-password').value = 'study123';
      showToast('Student demo filled! Click Login to Dashboard.', 'info');
    });

    document.getElementById('fill-admin-demo').addEventListener('click', () => {
      view.authRole = 'admin';
      view.authMode = 'login';
      view.authError = '';
      renderAuthPage();
      document.getElementById('auth-email').value = 'admin@gmail.com';
      document.getElementById('auth-password').value = 'admin';
      showToast('Admin credentials filled! Click Open Admin Dashboard.', 'info');
    });

    document.getElementById('auth-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const email = document.getElementById('auth-email').value;
      const password = document.getElementById('auth-password').value;
      if (!isAdmin && view.authMode === 'signup') {
        const name = document.getElementById('auth-name').value;
        const classId = document.getElementById('auth-class').value;
        const res = STORE.signup({ name, email, password, classId });
        if (!res.ok) {
          view.authError = res.error;
          renderAuthPage();
          return;
        }
        view.page = 'dashboard';
        view.authError = '';
        launchConfetti();
        showToast(`Welcome to SmartStudy, ${res.user.name}! +50 Welcome XP 🎉`, 'success');
        render();
      } else {
        const res = STORE.login(email, password, view.authRole);
        if (!res.ok) {
          view.authError = res.error;
          renderAuthPage();
          return;
        }
        view.page = 'dashboard';
        view.adminTab = 'overview';
        view.authError = '';
        showToast(`Welcome back, ${res.user.name}!`, 'success');
        render();
      }
    });
  }

  // ==========================================================================
  // 2. Shared Topbar
  // ==========================================================================

  function renderTopbar(user) {
    const isAdmin = user.role === 'admin';
    const annCount = STORE.getState().announcements.length;
    const initials = user.name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();
    const roleLabel = isAdmin ? 'Admin Portal' : (getClassMeta(user.classId).label);

    return `
      <header class="topbar">
        <div class="topbar-inner">
          <div class="brand" id="nav-home" title="Go to Dashboard">
            <span class="brand-mark">${ICONS.logo}</span>
            <span>Smart<span class="brand-accent">Study</span></span>
          </div>

          <div class="search-box">
            <span class="search-ico">${ICONS.search}</span>
            <input type="text" id="global-search-input" placeholder="Search class, subject, or chapter..." value="${esc(view.globalSearch)}" autocomplete="off" />
            <div id="global-search-results"></div>
          </div>

          <div class="topbar-actions">
            ${isAdmin
              ? `<span class="stat-pill admin-pill">🛡️ Admin Live Mode</span>`
              : `
                <span class="stat-pill xp">⭐ ${user.xp || 0} XP</span>
                <span class="stat-pill streak">🔥 ${user.streak || 1}d</span>
              `
            }
            <button type="button" class="icon-btn" id="btn-notifications" title="Announcements">
              ${ICONS.bell}
              ${annCount ? `<span class="notif-dot"></span>` : ''}
            </button>
            <div class="user-pill">
              <span class="user-avatar" style="background:${user.avatarColor || '#3b82f6'};">${esc(initials)}</span>
              <div class="user-meta">
                <strong>${esc(user.name)}</strong>
                <span>${esc(roleLabel)}</span>
              </div>
            </div>
            <button type="button" class="btn btn-soft btn-sm" id="btn-logout" title="Sign Out">
              ${ICONS.logout} <span>Logout</span>
            </button>
          </div>
        </div>
      </header>
    `;
  }

  // ==========================================================================
  // 3. Student Dashboard
  // ==========================================================================

  function renderStudentDashboard(user) {
    const firstName = user.name.split(' ')[0];
    const myClass = getClassMeta(user.classId);
    const totalDone = (user.completed || []).length;
    const goalTarget = 10;
    const goalPct = Math.min(100, Math.round((totalDone / goalTarget) * 100));
    const dashOffset = 226 - (226 * goalPct) / 100;
    const analytics = STORE.getStudentAnalytics(user);
    const lastCh = user.lastChapterId ? STORE.getState().chapters.find((c) => c.id === user.lastChapterId) : null;
    const announcements = STORE.getState().announcements.slice(0, 3);

    const badges = [
      { emoji: '🌟', name: 'First Steps', earned: totalDone >= 1 },
      { emoji: '🔥', name: 'Streak Hero', earned: (user.streak || 0) >= 3 },
      { emoji: '🎯', name: 'Test Taker', earned: analytics.totalAttempts >= 1 },
      { emoji: '🚀', name: 'XP Rocket', earned: (user.xp || 0) >= 200 },
      { emoji: '📚', name: 'Bookworm', earned: totalDone >= 5 },
      { emoji: '🏆', name: 'Champion', earned: analytics.avgPct >= 80 && analytics.totalAttempts >= 2 }
    ];

    return `
      <section class="welcome-banner">
        <div class="welcome-content">
          <span class="welcome-pill">🌈 ${esc(myClass.label)} • Live Student Dashboard</span>
          <h1>Hi ${esc(firstName)}! Ready to learn &amp; shine?</h1>
          <p>Explore Classes <strong>6 to 12 &amp; onwards</strong>, generate <strong>AI Timed Tests</strong>, track your subject &amp; topic performance, and ask <strong>Ollie AI</strong> anytime!</p>
          <div class="welcome-actions">
            <button type="button" class="btn btn-sun" data-open-class="${myClass.id}">
              Open My ${esc(myClass.label)} ${ICONS.arrowRight}
            </button>
            <button type="button" class="btn btn-pink" id="dash-go-tests">
              ⚡ Start AI Timed Test
            </button>
            ${lastCh ? `
              <button type="button" class="btn btn-soft" data-open-chapter="${lastCh.id}">
                Resume Ch ${lastCh.number}
              </button>
            ` : ''}
          </div>
        </div>
        <div class="banner-side">
          <svg class="goal-ring" viewBox="0 0 90 90">
            <circle cx="45" cy="45" r="36" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="9"/>
            <circle cx="45" cy="45" r="36" fill="none" stroke="#fde047" stroke-width="9"
              stroke-linecap="round" stroke-dasharray="226" stroke-dashoffset="${dashOffset}"
              transform="rotate(-90 45 45)"/>
            <text x="45" y="49" text-anchor="middle" fill="#fff" font-family="Fredoka, sans-serif" font-size="18" font-weight="700">${goalPct}%</text>
          </svg>
          <div>
            <strong style="display:block;font-family:var(--font-display);font-size:1.15rem;">Weekly Goal</strong>
            <span style="font-size:0.88rem;opacity:0.92;font-weight:700;">${totalDone} / ${goalTarget} chapters done!</span>
            <p style="font-size:0.78rem;opacity:0.85;margin-top:4px;">Avg Test Score: <b>${analytics.avgPct}%</b></p>
          </div>
        </div>
      </section>

      <section class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-icon" style="background:var(--green-soft);color:var(--green-dark);">${ICONS.check}</div>
          <div class="kpi-info"><strong>${totalDone}</strong><span>Chapters Completed</span></div>
        </div>
        <div class="kpi-card">
          <div class="kpi-icon" style="background:var(--sun-soft);color:var(--sun-dark);">${ICONS.star}</div>
          <div class="kpi-info"><strong>${user.xp || 0} XP</strong><span>Total Star Points</span></div>
        </div>
        <div class="kpi-card" style="cursor:pointer;" id="kpi-open-analytics">
          <div class="kpi-icon" style="background:var(--purple-soft);color:var(--purple-dark);">${ICONS.trophy}</div>
          <div class="kpi-info"><strong>${analytics.avgPct}%</strong><span>Test &amp; Quiz Score</span></div>
        </div>
        <div class="kpi-card">
          <div class="kpi-icon" style="background:var(--pink-soft);color:var(--pink-dark);">${ICONS.spark}</div>
          <div class="kpi-info"><strong>${analytics.totalAttempts}</strong><span>Tests Attempted</span></div>
        </div>
      </section>

      <section>
        <div class="section-header">
          <div>
            <h2>🎓 Explore Classes 6 to 12 &amp; Onwards</h2>
            <p>Click any class card to open all its colorful subjects and chapters!</p>
          </div>
          <span class="pill-badge" style="background:var(--blue-soft);color:var(--blue-dark);">8 Live Sections</span>
        </div>
        <div class="classes-grid">
          ${DATA.CLASSES_DATA.map((cls) => renderClassCard(user, cls)).join('')}
        </div>
      </section>

      <section class="widgets-grid">
        <div class="widget-card">
          <div class="widget-head">
            <h3>📢 Class Announcements</h3>
            <span class="pill-badge" style="background:var(--orange-soft);color:var(--orange-dark);">Live Feed</span>
          </div>
          ${announcements.length
            ? announcements.map((a) => `
                <div class="announce-item">
                  <strong>${esc(a.title)}</strong>
                  <p>${esc(a.body)}</p>
                  <span>${esc(a.audience)} • ${esc(a.time)}</span>
                </div>
              `).join('')
            : `<p style="color:var(--ink-muted);font-weight:700;">No announcements right now!</p>`
          }
        </div>

        <div class="widget-card">
          <div class="widget-head">
            <h3>⏱️ Study Focus Timer</h3>
            <span class="pill-badge" style="background:var(--teal-soft);color:var(--teal-dark);">Pomodoro</span>
          </div>
          <div class="timer-display" id="live-timer-val">${formatTimer(timer.seconds)}</div>
          <div class="timer-controls">
            <button type="button" class="btn ${timer.running ? 'btn-pink' : 'btn-green'} btn-sm" id="timer-toggle">
              ${timer.running ? 'Pause' : 'Start Focus'}
            </button>
            <button type="button" class="btn btn-soft btn-sm" id="timer-reset-15">15m</button>
            <button type="button" class="btn btn-soft btn-sm" id="timer-reset-25">25m</button>
          </div>
          <p style="font-size:0.8rem;color:var(--ink-muted);text-align:center;font-weight:700;">Stay focused &amp; earn a confetti celebration!</p>
        </div>

        <div class="widget-card">
          <div class="widget-head">
            <h3>🏅 My Badges</h3>
            <span class="pill-badge" style="background:var(--sun-soft);color:var(--sun-dark);">${badges.filter((b) => b.earned).length}/${badges.length}</span>
          </div>
          <div class="badges-row">
            ${badges.map((b) => `
              <div class="badge-tile ${b.earned ? 'earned' : 'locked'}">
                <span class="emoji">${b.emoji}</span>
                <strong>${esc(b.name)}</strong>
              </div>
            `).join('')}
          </div>
        </div>
      </section>
    `;
  }

  function renderClassCard(user, cls) {
    const prog = getClassProgress(user, cls.id);
    const subjNames = cls.subjects.map((sid) => getSubjectMeta(sid).name);
    const isMyClass = user.role === 'student' && user.classId === cls.id;

    return `
      <button type="button" class="class-card" data-open-class="${cls.id}"
        style="--c-main:${cls.main};--c-dark:${cls.dark};--c-soft:${cls.soft};--c-shadow:${cls.shadow};">
        <div class="class-card-top">
          <div class="class-num-badge">${esc(cls.short)}</div>
          <span class="class-tag">${isMyClass ? '⭐ My Class' : esc(cls.tag)}</span>
        </div>
        <div class="class-card-body">
          <h3>${esc(cls.label)}</h3>
          <p>${cls.subjects.length} Subjects • ${prog.total} Chapters</p>
        </div>
        <div class="class-mini-subjects">
          ${subjNames.slice(0, 5).map((n) => `<span class="mini-dot-pill">${esc(n === 'Social Science' ? 'Social Sci' : n)}</span>`).join('')}
          ${subjNames.length > 5 ? `<span class="mini-dot-pill">+${subjNames.length - 5}</span>` : ''}
        </div>
        <div>
          <div class="progress-track">
            <div class="progress-fill" style="width:${user.role === 'admin' ? 100 : prog.pct}%;"></div>
          </div>
          <div class="class-progress-meta">
            <span>${user.role === 'admin' ? 'Click to preview & manage' : `${prog.done}/${prog.total} completed`}</span>
            <span>${user.role === 'admin' ? '→' : `${prog.pct}%`}</span>
          </div>
        </div>
      </button>
    `;
  }

  // ==========================================================================
  // 4. Class -> Subjects
  // ==========================================================================

  function renderClassSubjectsView(user) {
    const cls = getClassMeta(view.classId);
    const prog = getClassProgress(user, cls.id);

    return `
      <nav class="breadcrumb">
        <button type="button" id="bc-dashboard">Dashboard</button>
        <span>›</span>
        <span class="current">${esc(cls.label)}</span>
      </nav>

      <div class="class-jumper">
        <span style="font-size:0.84rem;font-weight:900;color:var(--ink-muted);margin-right:4px;">Jump Class:</span>
        ${DATA.CLASSES_DATA.map((c) => `
          <button type="button" class="class-jump-btn ${c.id === cls.id ? 'active' : ''}" data-open-class="${c.id}"
            style="${c.id === cls.id ? `background:linear-gradient(135deg,${c.main},${c.dark});` : ''}">
            ${esc(c.short)}
          </button>
        `).join('')}
      </div>

      <section class="class-hero" style="--c-main:${cls.main};--c-dark:${cls.dark};--c-shadow:${cls.shadow};">
        <div>
          <span class="welcome-pill">${esc(cls.tag)}</span>
          <h1>${esc(cls.label)} Subjects</h1>
          <p>${esc(cls.tagline)} Pick a subject below to explore all chapters, AI explanations, and timed tests!</p>
        </div>
        <div style="background:rgba(255,255,255,0.2);padding:16px 22px;border-radius:20px;border:2px solid rgba(255,255,255,0.3);min-width:190px;text-align:center;">
          <strong style="display:block;font-family:var(--font-display);font-size:2rem;line-height:1;">${user.role === 'admin' ? prog.total : `${prog.pct}%`}</strong>
          <span style="font-size:0.84rem;font-weight:800;opacity:0.92;">${user.role === 'admin' ? 'Total Live Chapters' : `${prog.done} of ${prog.total} Chapters Done`}</span>
        </div>
      </section>

      <div class="subjects-grid">
        ${cls.subjects.map((subjectId) => {
          const subj = getSubjectMeta(subjectId);
          const sp = getSubjectProgress(user, cls.id, subjectId);
          const nextCh = sp.chapters.find((c) => !(user.completed || []).includes(c.id)) || sp.chapters[0];
          return `
            <button type="button" class="subject-card" data-open-subject="${subjectId}" data-class-id="${cls.id}"
              style="--s-main:${subj.main};--s-dark:${subj.dark};--s-soft:${subj.soft};">
              <div class="subject-card-accent"></div>
              <div class="subject-card-head">
                <div class="subject-icon-box">${ICONS[subj.icon] || ICONS.book}</div>
                <span class="pill-badge" style="background:${subj.soft};color:${subj.dark};">${esc(subj.native)}</span>
              </div>
              <div>
                <h3>${esc(subj.name)}</h3>
                <p class="sub-desc">${esc(subj.desc)}</p>
              </div>
              <div>
                <div class="progress-track">
                  <div class="progress-fill" style="width:${user.role === 'admin' ? 100 : sp.pct}%;background:linear-gradient(90deg,${subj.main},${subj.dark});"></div>
                </div>
                <div class="class-progress-meta">
                  <span>${sp.total} Chapters</span>
                  <span>${user.role === 'admin' ? 'Ready' : `${sp.done}/${sp.total} Done`}</span>
                </div>
              </div>
              ${nextCh ? `<div class="subject-next">Up next: Ch ${nextCh.number} — ${esc(nextCh.title)}</div>` : ''}
              <div class="subject-cta">
                <span>Open All Chapters</span>
                ${ICONS.arrowRight}
              </div>
            </button>
          `;
        }).join('')}
      </div>
    `;
  }

  // ==========================================================================
  // 5. Subject -> All Chapters
  // ==========================================================================

  function renderChaptersView(user) {
    const cls = getClassMeta(view.classId);
    const subj = getSubjectMeta(view.subjectId);
    const sp = getSubjectProgress(user, cls.id, subj.id);
    const completed = user.completed || [];
    const bookmarks = user.bookmarks || [];

    const filtered = sp.chapters.filter((ch) => {
      if (view.chapterFilter === 'done' && !completed.includes(ch.id)) return false;
      if (view.chapterFilter === 'todo' && completed.includes(ch.id)) return false;
      if (view.chapterFilter === 'saved' && !bookmarks.includes(ch.id)) return false;
      if (view.chapterSearch.trim()) {
        const q = view.chapterSearch.trim().toLowerCase();
        return ch.title.toLowerCase().includes(q) || ch.summary.toLowerCase().includes(q);
      }
      return true;
    });

    return `
      <nav class="breadcrumb">
        <button type="button" id="bc-dashboard">Dashboard</button>
        <span>›</span>
        <button type="button" data-open-class="${cls.id}">${esc(cls.label)}</button>
        <span>›</span>
        <span class="current">${esc(subj.name)}</span>
      </nav>

      <section class="class-hero" style="--c-main:${subj.main};--c-dark:${subj.dark};--c-shadow:rgba(30,41,59,0.16);">
        <div>
          <span class="welcome-pill">${esc(cls.label)} • ${esc(subj.native)}</span>
          <h1>${esc(subj.name)} — All Chapters</h1>
          <p>${esc(subj.desc)}. Open any chapter or launch an AI-powered timed test!</p>
        </div>
        <button type="button" class="btn btn-sun" data-quick-test-class="${cls.id}" data-quick-test-subj="${subj.id}">
          ⚡ AI Timed Test (${esc(subj.name)})
        </button>
      </section>

      <div class="filter-bar">
        <div class="filter-pills">
          <button type="button" class="filter-pill ${view.chapterFilter === 'all' ? 'active' : ''}" data-ch-filter="all">All (${sp.chapters.length})</button>
          <button type="button" class="filter-pill ${view.chapterFilter === 'todo' ? 'active' : ''}" data-ch-filter="todo">To Study</button>
          <button type="button" class="filter-pill ${view.chapterFilter === 'done' ? 'active' : ''}" data-ch-filter="done">Completed</button>
          <button type="button" class="filter-pill ${view.chapterFilter === 'saved' ? 'active' : ''}" data-ch-filter="saved">Bookmarked</button>
        </div>
        <div style="min-width:240px;">
          <input type="text" class="form-input" id="chapter-search-input" placeholder="Filter chapters..." value="${esc(view.chapterSearch)}" style="padding:9px 14px;border-radius:999px;" />
        </div>
      </div>

      <div class="chapters-grid" style="--s-main:${subj.main};--s-dark:${subj.dark};--s-soft:${subj.soft};">
        ${filtered.length
          ? filtered.map((ch) => {
              const isDone = completed.includes(ch.id);
              const isSaved = bookmarks.includes(ch.id);
              const diffCls = ch.difficulty.toLowerCase();
              const quizRec = (user.quizScores || {})[ch.id];
              return `
                <article class="chapter-card ${isDone ? 'completed' : ''}">
                  <div class="chapter-card-top">
                    <div class="chapter-num">${isDone ? ICONS.check : `Ch ${ch.number}`}</div>
                    <div class="chapter-title-block">
                      <h3>${esc(ch.title)}</h3>
                      <p>${esc(ch.summary)}</p>
                    </div>
                    <button type="button" class="bookmark-btn ${isSaved ? 'active' : ''}" data-bookmark="${ch.id}">
                      ${isSaved ? ICONS.heartFill : ICONS.heart}
                    </button>
                  </div>
                  <div class="chapter-meta">
                    <span class="meta-chip ${diffCls}">${esc(ch.difficulty)}</span>
                    <span class="meta-chip">⏱ ${ch.duration} min</span>
                    <span class="meta-chip xp">⭐ +${ch.xp} XP</span>
                    ${quizRec ? `<span class="meta-chip" style="background:var(--sky-soft);color:#0369a1;">Quiz ${quizRec.score}/${quizRec.total}</span>` : ''}
                    ${isDone ? `<span class="meta-chip done">Completed</span>` : ''}
                  </div>
                  <div class="chapter-footer">
                    <button type="button" class="btn btn-soft btn-sm" data-explain-topic="${esc(ch.title)}" data-et-class="${cls.id}" data-et-subj="${subj.id}">
                      🤖 AI Explain
                    </button>
                    <button type="button" class="btn btn-primary btn-sm" data-open-chapter="${ch.id}"
                      style="background:linear-gradient(135deg,${subj.main},${subj.dark});box-shadow:0 3px 0 rgba(0,0,0,0.14);">
                      Open Chapter ${ICONS.arrowRight}
                    </button>
                  </div>
                </article>
              `;
            }).join('')
          : `<div class="empty-state"><h3>No chapters match your filter yet!</h3></div>`
        }
      </div>
    `;
  }

  // ==========================================================================
  // 6. Interactive Chapter Reader (with AI Explain & AI Wrong-Answer Coach)
  // ==========================================================================

  function renderChapterReaderView(user) {
    const cls = getClassMeta(view.classId);
    const subj = getSubjectMeta(view.subjectId);
    const siblings = getVisibleChapters(cls.id, subj.id);
    const ch = siblings.find((c) => c.id === view.chapterId) || siblings[0];
    if (!ch) return `<div class="empty-state">Chapter not found.</div>`;

    const isDone = (user.completed || []).includes(ch.id);
    const isSaved = (user.bookmarks || []).includes(ch.id);
    const idx = siblings.findIndex((c) => c.id === ch.id);
    const prevCh = idx > 0 ? siblings[idx - 1] : null;
    const nextCh = idx < siblings.length - 1 ? siblings[idx + 1] : null;

    let tabBody = '';
    if (view.readerTab === 'notes') {
      tabBody = `
        <h2 style="font-size:1.45rem;margin-bottom:8px;">Chapter ${ch.number}: ${esc(ch.title)}</h2>
        <p style="color:var(--ink-soft);font-weight:600;font-size:1.02rem;margin-bottom:16px;">${esc(ch.summary)}</p>
        <div class="concept-grid">
          ${(ch.concepts || []).map((cp) => `
            <div class="concept-box">
              <strong>✨ ${esc(cp.heading)}</strong>
              <p>${esc(cp.text)}</p>
            </div>
          `).join('')}
        </div>
        <div class="fun-fact-box">
          <span style="font-size:1.6rem;">💡</span>
          <div>
            <strong style="display:block;color:#92400e;margin-bottom:2px;">Fun Fact Corner!</strong>
            <p style="font-size:0.92rem;color:#78350f;font-weight:700;">${esc(ch.funFact)}</p>
          </div>
        </div>
        ${view.chapterAiExplain ? `
          <div class="ai-explain-box">
            <div class="ai-explain-head">
              <span>🦉 Ollie AI Explanation</span>
              ${!view.chapterAiExplain.loading ? `<span class="ai-status-badge ${view.chapterAiExplain.source === 'live-api' ? 'live' : 'fallback'}">${view.chapterAiExplain.source === 'live-api' ? 'Live API' : 'Smart AI'}</span>` : ''}
            </div>
            ${view.chapterAiExplain.loading
              ? `<div class="ai-loading"><span class="ai-spin"></span> Thinking of a super-simple explanation...</div>`
              : `<p>${renderAiText(view.chapterAiExplain.text)}</p>`
            }
          </div>
        ` : ''}
        <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:18px;">
          <button type="button" class="btn btn-purple" id="btn-chapter-ai-explain">🤖 Explain Simply with AI</button>
          <button type="button" class="btn btn-sun" data-reader-tab="flashcards">Flip Flashcards →</button>
          <button type="button" class="btn btn-green" data-reader-tab="quiz">Take Quick Quiz →</button>
        </div>
      `;
    } else if (view.readerTab === 'flashcards') {
      const cards = ch.flashcards || [];
      const card = cards[view.flashIndex % cards.length] || { front: ch.title, back: ch.summary };
      tabBody = `
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
          <h2 style="font-size:1.35rem;">Interactive Flashcards</h2>
          <span class="pill-badge" style="background:${subj.soft};color:${subj.dark};">Card ${(view.flashIndex % cards.length) + 1} of ${cards.length}</span>
        </div>
        <div class="flashcard-stage">
          <div class="flashcard ${view.flashFlipped ? 'flipped' : ''}" id="flashcard-flip">
            <div class="flashcard-face flashcard-front">
              <small>Question • Tap to Flip</small>
              <h3>${esc(card.front)}</h3>
            </div>
            <div class="flashcard-face flashcard-back">
              <small>Answer</small>
              <h3 style="font-size:1.25rem;line-height:1.4;">${esc(card.back)}</h3>
            </div>
          </div>
        </div>
        <div style="display:flex;justify-content:center;gap:10px;margin-top:10px;">
          <button type="button" class="btn btn-soft btn-sm" id="flash-prev">${ICONS.arrowLeft} Prev</button>
          <button type="button" class="btn btn-primary btn-sm" id="flash-flip-btn">Flip Card</button>
          <button type="button" class="btn btn-soft btn-sm" id="flash-next">Next ${ICONS.arrowRight}</button>
        </div>
      `;
    } else {
      const questions = ch.quiz || [];
      let score = 0;
      if (view.quizSubmitted) {
        questions.forEach((q, qi) => { if (view.quizAnswers[qi] === q.answer) score++; });
      }
      tabBody = `
        <h2 style="font-size:1.4rem;margin-bottom:6px;">🎯 Quick Interactive Quiz</h2>
        <p style="color:var(--ink-muted);font-weight:700;margin-bottom:16px;">If you miss any question, <strong>Ollie AI</strong> automatically explains it warmly!</p>
        ${questions.map((q, qi) => {
          const picked = view.quizAnswers[qi];
          const isWrong = view.quizSubmitted && picked !== q.answer;
          const aiState = view.quizAiExplains[qi];
          return `
            <div class="quiz-question-card">
              <h4>Q${qi + 1}. ${esc(q.q)}</h4>
              <div class="quiz-options">
                ${q.options.map((opt, oi) => {
                  let clsName = '';
                  if (view.quizSubmitted) {
                    if (oi === q.answer) clsName = 'correct';
                    else if (picked === oi) clsName = 'wrong';
                  } else if (picked === oi) clsName = 'selected';
                  return `
                    <button type="button" class="quiz-option ${clsName}" data-qi="${qi}" data-oi="${oi}" ${view.quizSubmitted ? 'disabled' : ''}>
                      <span class="opt-letter">${String.fromCharCode(65 + oi)}</span>
                      <span>${esc(opt)}</span>
                    </button>
                  `;
                }).join('')}
              </div>
              ${view.quizSubmitted && !isWrong ? `<p style="margin-top:10px;font-size:0.86rem;font-weight:700;color:#047857;">✅ Spot on! ${esc(q.explain)}</p>` : ''}
              ${isWrong ? `
                <div class="ai-explain-box wrong-coach">
                  <div class="ai-explain-head"><span>🤖 Ollie AI Wrong-Answer Coach</span></div>
                  ${aiState && aiState.loading
                    ? `<div class="ai-loading"><span class="ai-spin"></span> Preparing your personalized explanation...</div>`
                    : `<p>${renderAiText((aiState && aiState.text) || q.explain)}</p>`
                  }
                </div>
              ` : ''}
            </div>
          `;
        }).join('')}

        ${!view.quizSubmitted
          ? `<button type="button" class="btn btn-green btn-lg" id="submit-quiz-btn">Submit Quiz &amp; Auto-Evaluate</button>`
          : `
            <div class="quiz-result-box">
              <h3 style="font-size:1.5rem;margin-bottom:4px;">${score >= Math.ceil(questions.length * 0.67) ? '🎉 Awesome Job!' : '💪 Keep Going!'} You scored ${score} / ${questions.length}</h3>
              <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:12px;">
                <button type="button" class="btn btn-primary btn-sm" id="retry-quiz-btn">Try Again</button>
                <button type="button" class="btn btn-purple btn-sm" data-quick-test-class="${cls.id}" data-quick-test-subj="${subj.id}" data-quick-test-topic="${esc(ch.title)}">⚡ Take AI Timed Test</button>
              </div>
            </div>
          `
        }
      `;
    }

    return `
      <nav class="breadcrumb">
        <button type="button" id="bc-dashboard">Dashboard</button>
        <span>›</span>
        <button type="button" data-open-class="${cls.id}">${esc(cls.label)}</button>
        <span>›</span>
        <button type="button" data-open-subject="${subj.id}" data-class-id="${cls.id}">${esc(subj.name)}</button>
        <span>›</span>
        <span class="current">Chapter ${ch.number}</span>
      </nav>

      <div class="reader-layout" style="--s-main:${subj.main};--s-dark:${subj.dark};--s-soft:${subj.soft};">
        <section class="reader-card">
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;margin-bottom:14px;">
            <div class="reader-tabs" style="margin:0;">
              <button type="button" class="reader-tab ${view.readerTab === 'notes' ? 'active' : ''}" data-reader-tab="notes">📖 Notes</button>
              <button type="button" class="reader-tab ${view.readerTab === 'flashcards' ? 'active' : ''}" data-reader-tab="flashcards">🃏 Flashcards</button>
              <button type="button" class="reader-tab ${view.readerTab === 'quiz' ? 'active' : ''}" data-reader-tab="quiz">🎯 Quick Quiz</button>
            </div>
            <div style="display:flex;gap:8px;align-items:center;">
              <span class="meta-chip xp">⭐ +${ch.xp} XP</span>
              <span class="meta-chip">⏱ ${ch.duration} min</span>
            </div>
          </div>

          ${tabBody}

          <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-top:26px;padding-top:18px;border-top:2px dashed #e2e8f0;">
            ${prevCh ? `<button type="button" class="btn btn-soft btn-sm" data-open-chapter="${prevCh.id}">${ICONS.arrowLeft} Ch ${prevCh.number}</button>` : `<span></span>`}
            ${nextCh ? `<button type="button" class="btn btn-primary btn-sm" data-open-chapter="${nextCh.id}">Next: Ch ${nextCh.number} ${ICONS.arrowRight}</button>` : `<button type="button" class="btn btn-green btn-sm" data-open-subject="${subj.id}" data-class-id="${cls.id}">Back to All Chapters</button>`}
          </div>
        </section>

        <aside class="reader-sidebar">
          <div class="panel-card" style="margin:0;">
            <h3 style="font-size:1.12rem;margin-bottom:12px;">Chapter Actions</h3>
            <button type="button" class="btn btn-purple btn-block" data-quick-test-class="${cls.id}" data-quick-test-subj="${subj.id}" data-quick-test-topic="${esc(ch.title)}" style="margin-bottom:10px;">
              ⚡ AI Timed Test on This
            </button>
            <button type="button" class="btn ${isDone ? 'btn-soft' : 'btn-green'} btn-block" data-toggle-done="${ch.id}" style="margin-bottom:10px;">
              ${isDone ? '✅ Completed (Undo)' : 'Mark Chapter Complete'}
            </button>
            <button type="button" class="btn ${isSaved ? 'btn-pink' : 'btn-soft'} btn-block" data-bookmark="${ch.id}">
              ${isSaved ? '❤️ Bookmarked' : '🤍 Save Bookmark'}
            </button>
          </div>

          <div class="panel-card" style="margin:0;">
            <h3 style="font-size:1.08rem;margin-bottom:10px;">All ${esc(subj.name)} Chapters</h3>
            <div class="chapter-list-mini">
              ${siblings.map((item) => {
                const done = (user.completed || []).includes(item.id);
                return `
                  <button type="button" class="chapter-list-btn ${item.id === ch.id ? 'active' : ''}" data-open-chapter="${item.id}">
                    <span style="min-width:24px;font-weight:900;">${done ? '✅' : item.number + '.'}</span>
                    <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(item.title)}</span>
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        </aside>
      </div>
    `;
  }

  // ==========================================================================
  // 7. AI Quizzes & Timed Test Arena (Automatic Evaluation + AI Explanations)
  // ==========================================================================

  function renderTestsArenaView(user) {
    if (view.testPhase === 'running') {
      const q = view.testQuestions[view.testCurrentIdx];
      const answeredCount = Object.keys(view.testAnswers).length;
      const cls = getClassMeta(view.testConfig.classId);
      const subj = getSubjectMeta(view.testConfig.subjectId);

      return `
        <div class="test-running-bar">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <span class="pill-badge" style="background:${cls.soft};color:${cls.dark};">${esc(cls.label)}</span>
            <span class="pill-badge" style="background:${subj.soft};color:${subj.dark};">${esc(subj.name)}</span>
            <strong>${esc(view.testConfig.topic)}</strong>
          </div>
          <div style="display:flex;align-items:center;gap:12px;">
            <span style="font-weight:800;font-size:0.86rem;color:var(--ink-muted);">${answeredCount}/${view.testQuestions.length} answered</span>
            <div class="countdown-pill ${view.testRemainingSec <= 60 ? 'urgent' : ''}" id="test-countdown-wrap">
              ⏱ <span id="test-countdown-val">${formatTimer(view.testRemainingSec)}</span>
            </div>
          </div>
        </div>

        <div class="test-play-layout">
          <section class="panel-card" style="margin:0;">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;">
              <span class="pill-badge" style="background:var(--purple-soft);color:var(--purple-dark);">Question ${view.testCurrentIdx + 1} of ${view.testQuestions.length}</span>
              <span class="ai-status-badge ${view.testSource === 'live-api' ? 'live' : 'fallback'}">${view.testSource === 'live-api' ? '🤖 Live AI' : '✨ Smart AI'}</span>
            </div>
            <h2 style="font-size:1.32rem;margin-bottom:18px;line-height:1.35;">${esc(q.q)}</h2>
            <div class="quiz-options">
              ${q.options.map((opt, oi) => `
                <button type="button" class="quiz-option ${view.testAnswers[view.testCurrentIdx] === oi ? 'selected' : ''}" data-test-pick="${oi}">
                  <span class="opt-letter">${String.fromCharCode(65 + oi)}</span>
                  <span>${esc(opt)}</span>
                </button>
              `).join('')}
            </div>

            <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-top:22px;padding-top:16px;border-top:2px dashed #e2e8f0;">
              <button type="button" class="btn btn-soft btn-sm" id="test-prev-q" ${view.testCurrentIdx === 0 ? 'disabled' : ''}>${ICONS.arrowLeft} Previous</button>
              <div style="display:flex;gap:8px;">
                ${view.testCurrentIdx < view.testQuestions.length - 1
                  ? `<button type="button" class="btn btn-primary btn-sm" id="test-next-q">Next Question ${ICONS.arrowRight}</button>`
                  : `<button type="button" class="btn btn-green btn-sm" id="test-submit-now">✅ Submit &amp; Evaluate</button>`
                }
              </div>
            </div>
          </section>

          <aside class="panel-card" style="margin:0;">
            <h3 style="font-size:1.1rem;margin-bottom:12px;">Question Navigator</h3>
            <div class="q-palette">
              ${view.testQuestions.map((_, i) => `
                <button type="button" class="q-pal-btn ${i === view.testCurrentIdx ? 'current' : view.testAnswers[i] !== undefined ? 'answered' : ''}" data-test-jump="${i}">
                  ${i + 1}
                </button>
              `).join('')}
            </div>
            <button type="button" class="btn btn-green btn-block" id="test-submit-side" style="margin-bottom:8px;">✅ Submit Test Now</button>
            <button type="button" class="btn btn-danger-soft btn-block btn-sm" id="test-cancel-btn">Cancel Test</button>
          </aside>
        </div>
      `;
    }

    if (view.testPhase === 'result' && view.testResult) {
      const r = view.testResult;
      const cls = getClassMeta(view.testConfig.classId);
      const subj = getSubjectMeta(view.testConfig.subjectId);

      return `
        <section class="result-hero ${r.pct < 60 ? 'needs-work' : ''}">
          <div>
            <span class="welcome-pill">${r.autoSubmitted ? '⏰ Auto-Evaluated (Time Up)' : '✅ Automatically Evaluated'}</span>
            <h1 style="font-size:2.1rem;margin-bottom:6px;">${r.pct >= 80 ? 'Superstar Performance! 🎉' : r.pct >= 60 ? 'Great Effort! Keep Shining! ⭐' : 'Good Try — Let’s Learn Together! 💪'}</h1>
            <p style="font-weight:700;opacity:0.95;margin-bottom:14px;">
              ${esc(cls.label)} • ${esc(subj.name)} • ${esc(view.testConfig.topic)}
            </p>
            <div style="display:flex;flex-wrap:wrap;gap:10px;">
              <span class="welcome-pill">Score: ${r.score} / ${r.total} (${r.pct}%)</span>
              <span class="welcome-pill">Time: ${formatTimer(r.timeTaken)}</span>
              <span class="welcome-pill">Earned: +${r.xpEarned} XP</span>
            </div>
          </div>
          <div style="display:flex;flex-direction:column;align-items:center;gap:10px;">
            <div class="grade-bubble">${esc(r.grade)}</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;">
              <button type="button" class="btn btn-soft btn-sm" id="result-new-test">⚡ Another AI Test</button>
              ${user.role === 'student' ? `<button type="button" class="btn btn-sun btn-sm" id="result-view-analytics">📊 View Full Analysis</button>` : ''}
            </div>
          </div>
        </section>

        <div class="section-header">
          <div>
            <h2>🔍 Detailed Review &amp; AI Explanations</h2>
            <p>Every incorrect response is automatically explained by Ollie AI so you master the topic fast!</p>
          </div>
        </div>

        ${view.testQuestions.map((q, qi) => {
          const picked = view.testAnswers[qi];
          const isCorrect = picked === q.answer;
          const aiState = view.testAiExplains[qi];
          return `
            <div class="quiz-question-card" style="border-color:${isCorrect ? '#86efac' : '#fda4af'};background:${isCorrect ? '#f0fdf4' : '#fff'};">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px;">
                <h4 style="margin:0;">Q${qi + 1}. ${esc(q.q)}</h4>
                <span class="pill-badge" style="background:${isCorrect ? 'var(--green-soft)' : 'var(--pink-soft)'};color:${isCorrect ? '#065f46' : '#9f1239'};">
                  ${isCorrect ? '✅ Correct' : picked === undefined ? '⏰ Skipped' : '❌ Incorrect'}
                </span>
              </div>
              <p style="font-size:0.88rem;font-weight:700;color:var(--ink-soft);">
                Your answer: <strong style="color:${isCorrect ? '#065f46' : '#be123c'};">${esc(picked !== undefined ? q.options[picked] : 'None')}</strong>
                ${!isCorrect ? ` • Correct answer: <strong style="color:#065f46;">${esc(q.options[q.answer])}</strong>` : ''}
              </p>
              ${isCorrect
                ? `<p style="margin-top:6px;font-size:0.86rem;font-weight:700;color:#047857;">💡 ${esc(q.explain)}</p>`
                : `
                  <div class="ai-explain-box wrong-coach">
                    <div class="ai-explain-head">
                      <span>🤖 Ollie AI Assistant — Why &amp; How to Remember</span>
                      ${aiState && !aiState.loading ? `<span class="ai-status-badge ${aiState.source === 'live-api' ? 'live' : 'fallback'}">${aiState.source === 'live-api' ? 'Live API' : 'Smart AI'}</span>` : ''}
                    </div>
                    ${aiState && aiState.loading
                      ? `<div class="ai-loading"><span class="ai-spin"></span> Ollie AI is writing a friendly explanation...</div>`
                      : `<p>${renderAiText((aiState && aiState.text) || q.explain)}</p>`
                    }
                  </div>
                `
              }
            </div>
          `;
        }).join('')}
      `;
    }

    // Setup View
    const cls = getClassMeta(view.testConfig.classId);
    const topicSuggestions = getVisibleChapters(view.testConfig.classId, view.testConfig.subjectId);

    return `
      <section class="test-hero">
        <div>
          <span class="welcome-pill">🤖 Powered by AI API + Auto-Evaluation</span>
          <h1 style="font-size:clamp(1.7rem,3vw,2.3rem);margin-bottom:6px;">AI Quizzes &amp; Timed Test Arena</h1>
          <p style="font-weight:600;opacity:0.94;max-width:600px;">Generate fresh custom questions for any Class (6 to 12+), Subject &amp; Topic. Race the timer, get instant grades, subject-wise charts &amp; Ollie AI explanations!</p>
        </div>
        <button type="button" class="btn btn-soft" id="arena-ai-settings">⚙️ Configure API Key</button>
      </section>

      <div class="test-setup-grid">
        <section class="panel-card" style="margin:0;">
          <h2 style="font-size:1.35rem;margin-bottom:16px;">⚡ Build Your Custom AI Test</h2>
          <form id="test-setup-form">
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Class (6 to 12+)</label>
                <select class="form-select" id="tc-class">
                  ${DATA.CLASSES_DATA.map((c) => `<option value="${c.id}" ${view.testConfig.classId === c.id ? 'selected' : ''}>${esc(c.label)}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Subject</label>
                <select class="form-select" id="tc-subj">
                  ${cls.subjects.map((sid) => {
                    const s = getSubjectMeta(sid);
                    return `<option value="${sid}" ${view.testConfig.subjectId === sid ? 'selected' : ''}>${esc(s.name)}</option>`;
                  }).join('')}
                </select>
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">Topic / Chapter (pick a chapter or type any custom topic!)</label>
              <input class="form-input" list="topic-datalist" id="tc-topic" value="${esc(view.testConfig.topic)}" placeholder="e.g. Fractions, Photosynthesis, Electricity..." />
              <datalist id="topic-datalist">
                ${topicSuggestions.map((ch) => `<option value="${esc(ch.title)}"></option>`).join('')}
              </datalist>
            </div>

            <div class="form-row" style="grid-template-columns:repeat(3,1fr);">
              <div class="form-group">
                <label class="form-label">Difficulty</label>
                <select class="form-select" id="tc-diff">
                  ${['Easy', 'Medium', 'Challenge'].map((d) => `<option ${view.testConfig.difficulty === d ? 'selected' : ''}>${d}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Questions</label>
                <select class="form-select" id="tc-count">
                  ${[5, 8, 10].map((n) => `<option value="${n}" ${Number(view.testConfig.count) === n ? 'selected' : ''}>${n} Qs</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Timer</label>
                <select class="form-select" id="tc-mins">
                  ${[3, 5, 10, 15].map((m) => `<option value="${m}" ${Number(view.testConfig.minutes) === m ? 'selected' : ''}>${m} min</option>`).join('')}
                </select>
              </div>
            </div>

            <button type="submit" class="btn btn-purple btn-lg btn-block" ${view.testGenerating ? 'disabled' : ''}>
              ${view.testGenerating ? `<span class="ai-spin" style="border-top-color:#fff;"></span> Generating AI Questions...` : '🤖 Generate AI Timed Test & Start'}
            </button>
          </form>
        </section>

        <aside class="panel-card" style="margin:0;">
          <h3 style="font-size:1.15rem;margin-bottom:10px;">How It Works</h3>
          <div style="display:flex;flex-direction:column;gap:10px;font-size:0.9rem;font-weight:700;color:var(--ink-soft);">
            <div>1️⃣ <strong>AI Question Generator:</strong> Uses your live Gemini/OpenAI API key (or built-in smart AI fallback).</div>
            <div>2️⃣ <strong>Live Countdown Timer:</strong> Warns you under 1 minute and auto-submits when time runs out.</div>
            <div>3️⃣ <strong>Automatic Evaluation:</strong> Instant score, grade badge, time taken, and XP reward.</div>
            <div>4️⃣ <strong>AI Wrong-Answer Coach:</strong> Automatically explains every wrong answer simply!</div>
            <div>5️⃣ <strong>Analytics Saved:</strong> Updates both Student &amp; Admin subject/topic charts live.</div>
          </div>
          <div class="ai-explain-box" style="margin-top:16px;">
            <div class="ai-explain-head"><span>🤖 Current Engine</span></div>
            <p>${AI.hasLiveKey() ? 'Live AI API is connected! Questions & explanations are generated in real time.' : 'Using SmartStudy Built-in AI mode. Click "Configure API Key" to plug in Gemini or OpenAI anytime!'}</p>
          </div>
        </aside>
      </div>
    `;
  }

  // ==========================================================================
  // 8. Subject-wise & Topic-wise Performance Analysis (Student & Admin Reuse!)
  // ==========================================================================

  function renderAnalyticsView(targetUser, isStandalonePage) {
    const a = STORE.getStudentAnalytics(targetUser);
    const cls = getClassMeta(targetUser.classId);

    const subjectHtml = a.subjectStats.length
      ? a.subjectStats.map((s) => {
          const meta = getSubjectMeta(s.subjectId);
          return `
            <div class="subject-meter-row">
              <label style="width:128px;">${esc(meta.name)}</label>
              <div class="progress-track" style="flex:1;height:14px;">
                <div class="progress-fill" style="width:${s.pct}%;background:linear-gradient(90deg,${meta.main},${meta.dark});"></div>
              </div>
              <span style="min-width:74px;text-align:right;font-weight:900;font-size:0.86rem;color:${meta.dark};">${s.pct}% (${s.score}/${s.total})</span>
            </div>
          `;
        }).join('')
      : `<p style="color:var(--ink-muted);font-weight:700;">No tests taken yet. Take your first AI Timed Test to see subject bars!</p>`;

    const topicHtml = a.topicStats.length
      ? a.topicStats.map((t) => {
          const meta = getSubjectMeta(t.subjectId);
          const rowCls = t.status === 'Needs Practice' ? 'weak' : t.status === 'Mastered' ? 'strong' : '';
          const chipCls = t.status === 'Needs Practice' ? 'needs' : t.status === 'Mastered' ? 'mastered' : 'good';
          return `
            <div class="topic-row ${rowCls}">
              <div>
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:3px;">
                  <strong>${esc(t.topic)}</strong>
                  <span class="pill-badge" style="background:${meta.soft};color:${meta.dark};font-size:0.7rem;">${esc(meta.name)}</span>
                  <span class="mastery-chip ${chipCls}">${esc(t.status)}</span>
                </div>
                <span style="font-size:0.8rem;color:var(--ink-muted);font-weight:800;">Accuracy: ${t.pct}% (${t.score}/${t.total}) • ${t.attempts} attempt(s)</span>
              </div>
              ${isStandalonePage ? `
                <div style="display:flex;gap:6px;">
                  <button type="button" class="btn btn-soft btn-sm" data-explain-topic="${esc(t.topic)}" data-et-class="${t.classId}" data-et-subj="${t.subjectId}">🤖 Explain</button>
                  <button type="button" class="btn btn-primary btn-sm" data-quick-test-class="${t.classId}" data-quick-test-subj="${t.subjectId}" data-quick-test-topic="${esc(t.topic)}">⚡ Practice</button>
                </div>
              ` : ''}
            </div>
          `;
        }).join('')
      : `<p style="color:var(--ink-muted);font-weight:700;">No topic data yet.</p>`;

    const historyHtml = a.attempts.length
      ? `
        <div class="data-table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Subject</th>
                <th>Topic</th>
                <th>Mode</th>
                <th>Score</th>
                <th>Time</th>
                <th>When</th>
              </tr>
            </thead>
            <tbody>
              ${a.attempts.slice(0, 10).map((at) => {
                const s = getSubjectMeta(at.subjectId);
                return `
                  <tr>
                    <td><span class="pill-badge" style="background:${s.soft};color:${s.dark};">${esc(s.name)}</span></td>
                    <td>${esc(at.topic)}</td>
                    <td>${esc(at.mode)}</td>
                    <td><strong style="color:${at.pct >= 80 ? '#059669' : at.pct >= 60 ? '#d97706' : '#e11d48'};">${at.score}/${at.total} (${at.pct}%)</strong></td>
                    <td>${formatTimer(at.timeTaken || 0)}</td>
                    <td style="color:var(--ink-muted);">${esc(at.date)}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      `
      : `<p style="color:var(--ink-muted);font-weight:700;">No test history recorded yet.</p>`;

    const body = `
      <section class="kpi-grid" style="${isStandalonePage ? '' : 'margin-bottom:18px;'}">
        <div class="kpi-card">
          <div class="kpi-icon" style="background:var(--blue-soft);color:var(--blue-dark);">${ICONS.trophy}</div>
          <div class="kpi-info"><strong>${a.avgPct}%</strong><span>Overall Accuracy</span></div>
        </div>
        <div class="kpi-card">
          <div class="kpi-icon" style="background:var(--purple-soft);color:var(--purple-dark);">${ICONS.spark}</div>
          <div class="kpi-info"><strong>${a.totalAttempts}</strong><span>Tests &amp; Quizzes</span></div>
        </div>
        <div class="kpi-card">
          <div class="kpi-icon" style="background:var(--green-soft);color:var(--green-dark);">${ICONS.star}</div>
          <div class="kpi-info"><strong style="font-size:1.2rem;">${a.bestSubject ? esc(getSubjectMeta(a.bestSubject.subjectId).name) : '—'}</strong><span>Strongest Subject</span></div>
        </div>
        <div class="kpi-card">
          <div class="kpi-icon" style="background:var(--pink-soft);color:var(--pink-dark);">${ICONS.layers}</div>
          <div class="kpi-info"><strong style="font-size:1.05rem;">${a.weakestTopic ? esc(a.weakestTopic.topic.slice(0, 18)) : '—'}</strong><span>Focus Topic</span></div>
        </div>
      </section>

      <div class="analytics-grid">
        <div class="panel-card" style="margin:0;">
          <h3 style="font-size:1.22rem;margin-bottom:14px;">📊 Subject-wise Performance</h3>
          ${subjectHtml}
        </div>
        <div class="panel-card" style="margin:0;">
          <h3 style="font-size:1.22rem;margin-bottom:14px;">🎯 Learning Snapshot</h3>
          <div style="display:flex;flex-direction:column;gap:10px;font-weight:700;font-size:0.9rem;color:var(--ink-soft);">
            <div>Student: <strong style="color:var(--ink);">${esc(targetUser.name)}</strong> (${esc(cls.label)})</div>
            <div>XP Earned: <strong style="color:#d97706;">⭐ ${targetUser.xp || 0} XP</strong></div>
            <div>Chapters Completed: <strong style="color:#059669;">${(targetUser.completed || []).length}</strong></div>
            <div>Questions Answered: <strong>${a.totalScore} / ${a.totalQuestions}</strong> correct</div>
            <div>Study Streak: <strong style="color:#ea580c;">🔥 ${targetUser.streak || 1} days</strong></div>
          </div>
          ${isStandalonePage && a.weakestTopic ? `
            <button type="button" class="btn btn-purple btn-sm btn-block" style="margin-top:14px;"
              data-explain-topic="${esc(a.weakestTopic.topic)}" data-et-class="${a.weakestTopic.classId}" data-et-subj="${a.weakestTopic.subjectId}">
              🤖 Ask Ollie to Explain Focus Topic
            </button>
          ` : ''}
        </div>
      </div>

      <div class="panel-card">
        <h3 style="font-size:1.22rem;margin-bottom:12px;">🧩 Topic-wise Analysis (Weakest → Strongest)</h3>
        ${topicHtml}
      </div>

      <div class="panel-card" style="margin:0;">
        <h3 style="font-size:1.22rem;margin-bottom:12px;">🕒 Recent Test &amp; Quiz History</h3>
        ${historyHtml}
      </div>
    `;

    if (!isStandalonePage) return body;

    return `
      <section class="test-hero" style="background:linear-gradient(125deg,#10b981,#3b82f6,#8b5cf6);">
        <div>
          <span class="welcome-pill">📊 Personal Learning Analytics</span>
          <h1 style="font-size:clamp(1.7rem,3vw,2.3rem);margin-bottom:6px;">My Performance Analysis</h1>
          <p style="font-weight:600;opacity:0.94;">See exactly which subjects you’re rocking and which topics to practice next with Ollie AI!</p>
        </div>
        <button type="button" class="btn btn-sun" id="analytics-take-test">⚡ Take AI Timed Test</button>
      </section>
      ${body}
    `;
  }

  function openAdminStudentPerformanceModal(studentId) {
    const stu = STORE.getState().users.find((u) => u.id === studentId);
    if (!stu) return;
    openModal(`
      <div class="modal-head">
        <h3>📊 Performance Report — ${esc(stu.name)}</h3>
        <button type="button" class="icon-btn" id="modal-close">${ICONS.close}</button>
      </div>
      ${renderAnalyticsView(stu, false)}
    `, true);
    document.getElementById('modal-close').onclick = closeModal;
    const card = document.querySelector('#modal-root .modal-card');
    if (card) card.classList.add('wide');
  }

  // ==========================================================================
  // 9. Admin Dashboard
  // ==========================================================================

  function renderAdminDashboard(user) {
    const state = STORE.getState();
    const students = state.users.filter((u) => u.role === 'student');
    const chapters = state.chapters;
    const totalTests = students.reduce((s, st) => s + ((st.testAttempts || []).length), 0);
    const avgQuiz = students.length
      ? Math.round(students.reduce((s, st) => s + getQuizAccuracy(st), 0) / students.length)
      : 0;

    return `
      <section class="welcome-banner admin-banner">
        <div class="welcome-content">
          <span class="welcome-pill">🛡️ SmartStudy Admin Command Center (admin@gmail.com)</span>
          <h1>Welcome, Admin!</h1>
          <p>Manage Classes <strong>6 to 12+</strong>, publish chapters live, inspect every student’s <strong>subject-wise &amp; topic-wise performance</strong>, and configure the AI API!</p>
          <div class="welcome-actions">
            <button type="button" class="btn btn-sun" id="admin-quick-add-chapter">${ICONS.plus} Add New Chapter</button>
            <button type="button" class="btn btn-soft" id="admin-quick-students">📊 View Student Performance</button>
            <button type="button" class="btn btn-soft" id="admin-quick-announce">📢 Post Announcement</button>
          </div>
        </div>
        <div class="banner-side" style="flex-direction:column;align-items:flex-start;gap:6px;">
          <strong style="font-family:var(--font-display);font-size:1.3rem;">Live Analytics Active</strong>
          <span style="font-size:0.86rem;opacity:0.92;font-weight:700;">Click “Performance” next to any student to see their subject &amp; topic mastery!</span>
        </div>
      </section>

      <section class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-icon" style="background:var(--blue-soft);color:var(--blue-dark);">${ICONS.users}</div>
          <div class="kpi-info"><strong>${students.length}</strong><span>Enrolled Students</span></div>
        </div>
        <div class="kpi-card">
          <div class="kpi-icon" style="background:var(--purple-soft);color:var(--purple-dark);">${ICONS.layers}</div>
          <div class="kpi-info"><strong>${chapters.length}</strong><span>Total Chapters</span></div>
        </div>
        <div class="kpi-card">
          <div class="kpi-icon" style="background:var(--pink-soft);color:var(--pink-dark);">${ICONS.spark}</div>
          <div class="kpi-info"><strong>${totalTests}</strong><span>Tests Attempted</span></div>
        </div>
        <div class="kpi-card">
          <div class="kpi-icon" style="background:var(--sun-soft);color:var(--sun-dark);">${ICONS.trophy}</div>
          <div class="kpi-info"><strong>${avgQuiz}%</strong><span>Avg Student Score</span></div>
        </div>
      </section>

      <div class="admin-tabs">
        <button type="button" class="admin-tab ${view.adminTab === 'overview' ? 'active' : ''}" data-admin-tab="overview">📊 Overview &amp; Classes</button>
        <button type="button" class="admin-tab ${view.adminTab === 'students' ? 'active' : ''}" data-admin-tab="students">🎒 Students &amp; Performance (${students.length})</button>
        <button type="button" class="admin-tab ${view.adminTab === 'chapters' ? 'active' : ''}" data-admin-tab="chapters">📚 Manage Chapters</button>
        <button type="button" class="admin-tab ${view.adminTab === 'announcements' ? 'active' : ''}" data-admin-tab="announcements">📢 Announcements</button>
      </div>

      ${view.adminTab === 'overview' ? renderAdminOverview(user, students, chapters) : ''}
      ${view.adminTab === 'students' ? renderAdminStudents(students) : ''}
      ${view.adminTab === 'chapters' ? renderAdminChapters(chapters) : ''}
      ${view.adminTab === 'announcements' ? renderAdminAnnouncements() : ''}
    `;
  }

  function renderAdminOverview(user, students, chapters) {
    const classCounts = DATA.CLASSES_DATA.map((cls) => ({
      cls,
      chapters: chapters.filter((c) => c.classId === cls.id).length
    }));
    const maxCh = Math.max(...classCounts.map((x) => x.chapters), 1);

    const subjectCounts = Object.values(DATA.SUBJECT_META).map((subj) => ({
      subj,
      count: chapters.filter((c) => c.subjectId === subj.id).length
    }));
    const maxSubj = Math.max(...subjectCounts.map((x) => x.count), 1);

    return `
      <div class="chart-grid">
        <div class="panel-card" style="margin:0;">
          <h3 style="font-size:1.2rem;margin-bottom:4px;">Chapters per Class (6 to 12+)</h3>
          <div class="bar-chart">
            ${classCounts.map((x) => `
              <div class="bar-col">
                <span class="bar-val">${x.chapters}</span>
                <div class="bar-track">
                  <div class="bar-fill" style="height:${Math.max(12, Math.round((x.chapters / maxCh) * 100))}%;background:linear-gradient(180deg,${x.cls.main},${x.cls.dark});"></div>
                </div>
                <span class="bar-label">${esc(x.cls.short)}</span>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="panel-card" style="margin:0;">
          <h3 style="font-size:1.2rem;margin-bottom:14px;">Subject Coverage</h3>
          ${subjectCounts.map((x) => `
            <div class="subject-meter-row">
              <label>${esc(x.subj.name)}</label>
              <div class="progress-track" style="flex:1;height:12px;">
                <div class="progress-fill" style="width:${Math.round((x.count / maxSubj) * 100)}%;background:linear-gradient(90deg,${x.subj.main},${x.subj.dark});"></div>
              </div>
              <span style="min-width:34px;text-align:right;font-weight:900;font-size:0.84rem;color:${x.subj.dark};">${x.count}</span>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="section-header">
        <div>
          <h2>🎓 All Class Sections (6 to 12 &amp; Onwards)</h2>
          <p>Click any class to preview subjects and chapters just like a student!</p>
        </div>
      </div>
      <div class="classes-grid">
        ${DATA.CLASSES_DATA.map((cls) => renderClassCard(user, cls)).join('')}
      </div>
    `;
  }

  function renderAdminStudents(students) {
    const filtered = students.filter((s) => {
      if (!view.adminStudentSearch.trim()) return true;
      const q = view.adminStudentSearch.trim().toLowerCase();
      return s.name.toLowerCase().includes(q) || s.email.toLowerCase().includes(q);
    });

    return `
      <div class="panel-card">
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;margin-bottom:16px;">
          <input class="form-input" id="adm-search-stu" placeholder="Search student name or email..." value="${esc(view.adminStudentSearch)}" style="max-width:300px;padding:9px 14px;" />
          <button type="button" class="btn btn-green btn-sm" id="adm-add-stu-btn">${ICONS.plus} Add Student</button>
        </div>

        <div class="data-table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Email</th>
                <th>Class</th>
                <th>Tests</th>
                <th>Avg Score</th>
                <th>XP</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.map((st) => {
                const cls = getClassMeta(st.classId);
                const an = STORE.getStudentAnalytics(st);
                return `
                  <tr>
                    <td>
                      <div style="display:flex;align-items:center;gap:9px;">
                        <span class="user-avatar" style="width:32px;height:32px;font-size:0.82rem;background:${st.avatarColor};">${esc(st.name[0])}</span>
                        <span>${esc(st.name)}</span>
                      </div>
                    </td>
                    <td style="color:var(--ink-muted);">${esc(st.email)}</td>
                    <td><span class="pill-badge" style="background:${cls.soft};color:${cls.dark};">${esc(cls.label)}</span></td>
                    <td>${an.totalAttempts}</td>
                    <td><strong style="color:${an.avgPct >= 80 ? '#059669' : an.avgPct >= 60 ? '#d97706' : '#e11d48'};">${an.avgPct}%</strong></td>
                    <td>⭐ ${st.xp || 0}</td>
                    <td>
                      <div style="display:flex;gap:6px;">
                        <button type="button" class="btn btn-purple btn-sm" data-view-stu-perf="${st.id}">📊 Performance</button>
                        <button type="button" class="btn btn-danger-soft btn-sm" data-delete-stu="${st.id}" title="Remove">${ICONS.trash}</button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderAdminChapters(chapters) {
    const filtered = chapters.filter((c) => {
      if (view.adminClassFilter !== 'all' && c.classId !== view.adminClassFilter) return false;
      if (view.adminSubjectFilter !== 'all' && c.subjectId !== view.adminSubjectFilter) return false;
      if (view.adminChapterSearch.trim()) {
        const q = view.adminChapterSearch.trim().toLowerCase();
        return c.title.toLowerCase().includes(q);
      }
      return true;
    }).slice(0, 60);

    return `
      <div class="panel-card">
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;margin-bottom:16px;">
          <div style="display:flex;flex-wrap:wrap;gap:10px;">
            <select class="form-select" id="adm-filter-class" style="width:auto;padding:8px 14px;">
              <option value="all">All Classes</option>
              ${DATA.CLASSES_DATA.map((c) => `<option value="${c.id}" ${view.adminClassFilter === c.id ? 'selected' : ''}>${esc(c.label)}</option>`).join('')}
            </select>
            <select class="form-select" id="adm-filter-subj" style="width:auto;padding:8px 14px;">
              <option value="all">All Subjects</option>
              ${Object.values(DATA.SUBJECT_META).map((s) => `<option value="${s.id}" ${view.adminSubjectFilter === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}
            </select>
            <input class="form-input" id="adm-search-ch" placeholder="Search chapter title..." value="${esc(view.adminChapterSearch)}" style="width:220px;padding:8px 14px;" />
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="adm-add-ch-btn">${ICONS.plus} Add Chapter</button>
        </div>

        <div class="data-table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Class</th>
                <th>Subject</th>
                <th>Chapter Title</th>
                <th>Level</th>
                <th>XP</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.map((ch) => {
                const cls = getClassMeta(ch.classId);
                const subj = getSubjectMeta(ch.subjectId);
                return `
                  <tr>
                    <td><span class="pill-badge" style="background:${cls.soft};color:${cls.dark};">${esc(cls.label)}</span></td>
                    <td><span class="pill-badge" style="background:${subj.soft};color:${subj.dark};">${esc(subj.name)}</span></td>
                    <td>${esc(ch.title)}</td>
                    <td>${esc(ch.difficulty)}</td>
                    <td>${ch.xp} XP</td>
                    <td>
                      <button type="button" class="pill-badge" data-toggle-publish="${ch.id}"
                        style="background:${ch.published === false ? '#e2e8f0' : 'var(--green-soft)'};color:${ch.published === false ? '#475569' : '#065f46'};cursor:pointer;">
                        ${ch.published === false ? 'Hidden' : 'Live'}
                      </button>
                    </td>
                    <td>
                      <div style="display:flex;gap:6px;">
                        <button type="button" class="btn btn-soft btn-sm" data-open-chapter="${ch.id}">View</button>
                        <button type="button" class="btn btn-soft btn-sm" data-edit-ch="${ch.id}">${ICONS.edit}</button>
                        <button type="button" class="btn btn-danger-soft btn-sm" data-delete-ch="${ch.id}">${ICONS.trash}</button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderAdminAnnouncements() {
    const anns = STORE.getState().announcements;
    return `
      <div class="chart-grid" style="grid-template-columns:0.9fr 1.1fr;">
        <div class="panel-card" style="margin:0;">
          <h3 style="font-size:1.22rem;margin-bottom:12px;">Post Live Announcement</h3>
          <form id="adm-announce-form">
            <div class="form-group">
              <label class="form-label">Title</label>
              <input class="form-input" id="ann-title" placeholder="e.g. Maths Olympiad Practice Live!" required />
            </div>
            <div class="form-group">
              <label class="form-label">Audience</label>
              <select class="form-select" id="ann-audience">
                <option>All Classes</option>
                <option>Classes 6–8</option>
                <option>Classes 9–10</option>
                <option>Classes 11–12</option>
                <option>12+ Onwards</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Message</label>
              <textarea class="form-textarea" id="ann-body" rows="3" placeholder="Write a cheerful update for students..." required></textarea>
            </div>
            <button type="submit" class="btn btn-purple btn-block">Broadcast to Students</button>
          </form>
        </div>

        <div class="panel-card" style="margin:0;">
          <h3 style="font-size:1.22rem;margin-bottom:12px;">Published Announcements (${anns.length})</h3>
          <div style="display:flex;flex-direction:column;gap:12px;">
            ${anns.map((a) => `
              <div class="announce-item" style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start;">
                <div>
                  <strong>${esc(a.title)}</strong>
                  <p>${esc(a.body)}</p>
                  <span>${esc(a.audience)} • ${esc(a.time)}</span>
                </div>
                <button type="button" class="btn btn-danger-soft btn-sm" data-delete-ann="${a.id}">${ICONS.trash}</button>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  }

  // ==========================================================================
  // Floating Ollie AI Assistant Chat Drawer
  // ==========================================================================

  function renderFloatingAiWidget() {
    return `
      <button type="button" class="ai-fab" id="ai-fab-btn" title="Ask Ollie AI Assistant">
        <span>🦉</span> <span>Ask Ollie AI</span>
      </button>

      <div class="ai-drawer ${view.chatOpen ? 'open' : ''}" id="ai-drawer">
        <div class="ai-drawer-head">
          <div>
            <strong style="font-family:var(--font-display);font-size:1.05rem;">🦉 Ollie AI Study Assistant</strong>
            <div style="font-size:0.74rem;opacity:0.9;font-weight:700;">${AI.hasLiveKey() ? 'Live AI API Connected' : 'Smart Built-in AI Mode'}</div>
          </div>
          <button type="button" id="ai-drawer-close" style="color:#fff;padding:4px;">${ICONS.close}</button>
        </div>
        <div class="ai-drawer-messages" id="ai-chat-messages">
          ${view.chatMessages.map((m) => `<div class="ai-msg ${m.role}">${renderAiText(m.text)}</div>`).join('')}
          ${view.chatLoading ? `<div class="ai-msg bot"><div class="ai-loading"><span class="ai-spin"></span> Thinking...</div></div>` : ''}
        </div>
        <form class="ai-drawer-form" id="ai-chat-form">
          <input type="text" id="ai-chat-input" placeholder="Ask any topic or doubt..." autocomplete="off" />
          <button type="submit" class="btn btn-purple btn-sm">Send</button>
        </form>
      </div>
    `;
  }

  // ==========================================================================
  // Modals (Chapter CRUD, Student Add, Notifications)
  // ==========================================================================

  function openChapterModal(existing) {
    const isEdit = Boolean(existing);
    openModal(`
      <div class="modal-head">
        <h3>${isEdit ? '✏️ Edit Chapter' : '➕ Add New Chapter'}</h3>
        <button type="button" class="icon-btn" id="modal-close">${ICONS.close}</button>
      </div>
      <form id="modal-chapter-form">
        ${!isEdit ? `
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Class</label>
              <select class="form-select" id="mc-class">
                ${DATA.CLASSES_DATA.map((c) => `<option value="${c.id}">${esc(c.label)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Subject</label>
              <select class="form-select" id="mc-subj">
                ${Object.values(DATA.SUBJECT_META).map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}
              </select>
            </div>
          </div>
        ` : ''}
        <div class="form-group">
          <label class="form-label">Chapter Title</label>
          <input class="form-input" id="mc-title" value="${isEdit ? esc(existing.title) : ''}" placeholder="e.g. Wonders of Electricity" required />
        </div>
        <div class="form-group">
          <label class="form-label">Summary</label>
          <textarea class="form-textarea" id="mc-summary" rows="3">${isEdit ? esc(existing.summary) : ''}</textarea>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Difficulty</label>
            <select class="form-select" id="mc-diff">
              ${['Easy', 'Medium', 'Challenge'].map((d) => `<option ${isEdit && existing.difficulty === d ? 'selected' : ''}>${d}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Duration (min) &amp; XP</label>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
              <input class="form-input" id="mc-dur" type="number" min="5" max="90" value="${isEdit ? existing.duration : 20}" />
              <input class="form-input" id="mc-xp" type="number" min="10" max="200" value="${isEdit ? existing.xp : 50}" />
            </div>
          </div>
        </div>
        <button type="submit" class="btn btn-primary btn-block">${isEdit ? 'Save Changes' : 'Publish Chapter Live'}</button>
      </form>
    `);

    document.getElementById('modal-close').onclick = closeModal;
    document.getElementById('modal-chapter-form').onsubmit = (e) => {
      e.preventDefault();
      if (isEdit) {
        STORE.updateChapter(existing.id, {
          title: document.getElementById('mc-title').value,
          summary: document.getElementById('mc-summary').value,
          difficulty: document.getElementById('mc-diff').value,
          duration: document.getElementById('mc-dur').value,
          xp: document.getElementById('mc-xp').value
        });
        showToast('Chapter updated live!', 'success');
      } else {
        STORE.addChapter({
          classId: document.getElementById('mc-class').value,
          subjectId: document.getElementById('mc-subj').value,
          title: document.getElementById('mc-title').value,
          summary: document.getElementById('mc-summary').value,
          difficulty: document.getElementById('mc-diff').value,
          duration: document.getElementById('mc-dur').value,
          xp: document.getElementById('mc-xp').value
        });
        showToast('New chapter published live!', 'success');
      }
      closeModal();
      render();
    };
  }

  function openAddStudentModal() {
    openModal(`
      <div class="modal-head">
        <h3>🎒 Add New Student</h3>
        <button type="button" class="icon-btn" id="modal-close">${ICONS.close}</button>
      </div>
      <form id="modal-stu-form">
        <div class="form-group">
          <label class="form-label">Full Name</label>
          <input class="form-input" id="ms-name" required />
        </div>
        <div class="form-group">
          <label class="form-label">Email Address</label>
          <input class="form-input" id="ms-email" type="email" required />
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Password</label>
            <input class="form-input" id="ms-pw" value="study123" required />
          </div>
          <div class="form-group">
            <label class="form-label">Class</label>
            <select class="form-select" id="ms-class">
              ${DATA.CLASSES_DATA.map((c) => `<option value="${c.id}">${esc(c.label)}</option>`).join('')}
            </select>
          </div>
        </div>
        <button type="submit" class="btn btn-green btn-block">Create Student Account</button>
      </form>
    `);

    document.getElementById('modal-close').onclick = closeModal;
    document.getElementById('modal-stu-form').onsubmit = (e) => {
      e.preventDefault();
      const res = STORE.adminCreateStudent({
        name: document.getElementById('ms-name').value,
        email: document.getElementById('ms-email').value,
        password: document.getElementById('ms-pw').value,
        classId: document.getElementById('ms-class').value
      });
      if (!res.ok) {
        showToast(res.error, 'warn');
        return;
      }
      closeModal();
      showToast(`Added student ${res.student.name}!`, 'success');
      render();
    };
  }

  function openNotificationsModal() {
    const anns = STORE.getState().announcements;
    openModal(`
      <div class="modal-head">
        <h3>🔔 Announcements &amp; Updates</h3>
        <button type="button" class="icon-btn" id="modal-close">${ICONS.close}</button>
      </div>
      <div style="display:flex;flex-direction:column;gap:12px;">
        ${anns.map((a) => `
          <div class="announce-item">
            <strong>${esc(a.title)}</strong>
            <p>${esc(a.body)}</p>
            <span>${esc(a.audience)} • ${esc(a.time)}</span>
          </div>
        `).join('')}
      </div>
    `);
    document.getElementById('modal-close').onclick = closeModal;
  }

  // Global search close listener (registered once)
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.search-box')) {
      const rb = document.getElementById('global-search-results');
      if (rb) rb.innerHTML = '';
    }
  });

  function bindGlobalSearch() {
    const input = document.getElementById('global-search-input');
    const resultsBox = document.getElementById('global-search-results');
    if (!input || !resultsBox) return;

    input.addEventListener('input', () => {
      const q = input.value.trim().toLowerCase();
      view.globalSearch = input.value;
      if (!q) { resultsBox.innerHTML = ''; return; }
      const hits = [];
      DATA.CLASSES_DATA.forEach((c) => {
        if (c.label.toLowerCase().includes(q)) {
          hits.push({ type: 'class', label: c.label, sub: `${c.subjects.length} Subjects`, id: c.id, color: c.main });
        }
      });
      STORE.getState().chapters.forEach((ch) => {
        const subj = getSubjectMeta(ch.subjectId);
        const cls = getClassMeta(ch.classId);
        if ((ch.title.toLowerCase().includes(q) || subj.name.toLowerCase().includes(q)) && hits.length < 10) {
          hits.push({ type: 'chapter', label: ch.title, sub: `${cls.label} • ${subj.name} • Ch ${ch.number}`, id: ch.id, color: subj.main });
        }
      });
      if (!hits.length) {
        resultsBox.innerHTML = `<div class="search-results"><p style="padding:10px 12px;color:var(--ink-muted);font-weight:700;">No matches for "${esc(q)}"</p></div>`;
        return;
      }
      resultsBox.innerHTML = `
        <div class="search-results">
          ${hits.map((h) => `
            <button type="button" class="search-result-item" data-search-type="${h.type}" data-search-id="${h.id}">
              <span style="width:12px;height:12px;border-radius:50%;background:${h.color};flex-shrink:0;"></span>
              <div>
                <strong style="display:block;font-size:0.9rem;">${esc(h.label)}</strong>
                <span style="font-size:0.76rem;color:var(--ink-muted);font-weight:800;">${esc(h.sub)}</span>
              </div>
            </button>
          `).join('')}
        </div>
      `;
      resultsBox.querySelectorAll('.search-result-item').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (btn.dataset.searchType === 'class') goClass(btn.dataset.searchId);
          else goChapter(btn.dataset.searchId);
        });
      });
    });
  }

  function bindAppEvents(user) {
    const byId = (id) => document.getElementById(id);

    if (byId('nav-home')) byId('nav-home').onclick = goDashboard;
    if (byId('bc-dashboard')) byId('bc-dashboard').onclick = goDashboard;
    if (byId('qn-dashboard')) byId('qn-dashboard').onclick = goDashboard;
    if (byId('qn-tests')) byId('qn-tests').onclick = () => goTests();
    if (byId('qn-analytics')) byId('qn-analytics').onclick = goAnalytics;
    if (byId('qn-ai-settings')) byId('qn-ai-settings').onclick = openAiSettingsModal;
    if (byId('dash-go-tests')) byId('dash-go-tests').onclick = () => goTests();
    if (byId('kpi-open-analytics')) byId('kpi-open-analytics').onclick = goAnalytics;
    if (byId('analytics-take-test')) byId('analytics-take-test').onclick = () => goTests();
    if (byId('arena-ai-settings')) byId('arena-ai-settings').onclick = openAiSettingsModal;

    if (byId('btn-logout')) {
      byId('btn-logout').onclick = () => {
        clearInterval(timer.intervalId);
        stopTestTimer();
        timer.running = false;
        STORE.logout();
        view.page = 'dashboard';
        view.chatOpen = false;
        showToast('Logged out safely. See you soon! 👋', 'info');
        render();
      };
    }

    if (byId('btn-notifications')) byId('btn-notifications').onclick = openNotificationsModal;

    bindGlobalSearch();

    // Classes, Subjects, Chapters
    appEl.querySelectorAll('[data-open-class]').forEach((el) => el.addEventListener('click', () => goClass(el.dataset.openClass)));
    appEl.querySelectorAll('[data-open-subject]').forEach((el) => el.addEventListener('click', () => goSubject(el.dataset.classId || view.classId, el.dataset.openSubject)));
    appEl.querySelectorAll('[data-open-chapter]').forEach((el) => el.addEventListener('click', () => goChapter(el.dataset.openChapter)));

    // Quick AI Test buttons
    appEl.querySelectorAll('[data-quick-test-class]').forEach((el) => {
      el.addEventListener('click', () => {
        goTests({
          classId: el.dataset.quickTestClass,
          subjectId: el.dataset.quickTestSubj,
          topic: el.dataset.quickTestTopic || ''
        });
      });
    });

    // AI Explain Topic buttons
    appEl.querySelectorAll('[data-explain-topic]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        openTopicExplainModal(el.dataset.etClass, el.dataset.etSubj, el.dataset.explainTopic);
      });
    });

    // Bookmarks & Complete
    appEl.querySelectorAll('[data-bookmark]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        const saved = STORE.toggleBookmark(el.dataset.bookmark);
        showToast(saved ? 'Chapter saved to bookmarks! ❤️' : 'Bookmark removed.', 'info');
        render();
      });
    });

    appEl.querySelectorAll('[data-toggle-done]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        const res = STORE.toggleCompleteChapter(el.dataset.toggleDone);
        if (res.completed) {
          launchConfetti();
          showToast(`Awesome! Chapter complete (+${res.xpDelta} XP) 🎉`, 'success');
        }
        render();
      });
    });

    // Chapter filters
    appEl.querySelectorAll('[data-ch-filter]').forEach((btn) => {
      btn.addEventListener('click', () => { view.chapterFilter = btn.dataset.chFilter; render(); });
    });
    if (byId('chapter-search-input')) {
      byId('chapter-search-input').addEventListener('input', (e) => {
        view.chapterSearch = e.target.value;
        const pos = e.target.selectionStart;
        render();
        const n = byId('chapter-search-input');
        if (n) { n.focus(); n.setSelectionRange(pos, pos); }
      });
    }

    // Focus timer
    if (byId('timer-toggle')) byId('timer-toggle').onclick = toggleTimer;
    if (byId('timer-reset-15')) byId('timer-reset-15').onclick = () => resetTimer(15);
    if (byId('timer-reset-25')) byId('timer-reset-25').onclick = () => resetTimer(25);

    // Chapter Reader
    appEl.querySelectorAll('[data-reader-tab]').forEach((btn) => {
      btn.addEventListener('click', () => { view.readerTab = btn.dataset.readerTab; render(); });
    });
    if (byId('btn-chapter-ai-explain')) {
      byId('btn-chapter-ai-explain').onclick = () => {
        const ch = STORE.getState().chapters.find((c) => c.id === view.chapterId);
        if (ch) askChapterAiExplain(ch);
      };
    }

    // Flashcards
    if (byId('flashcard-flip')) byId('flashcard-flip').onclick = () => { view.flashFlipped = !view.flashFlipped; byId('flashcard-flip').classList.toggle('flipped'); };
    if (byId('flash-flip-btn')) byId('flash-flip-btn').onclick = () => { view.flashFlipped = !view.flashFlipped; if (byId('flashcard-flip')) byId('flashcard-flip').classList.toggle('flipped'); };
    if (byId('flash-prev')) byId('flash-prev').onclick = () => { view.flashIndex = Math.max(0, view.flashIndex - 1); view.flashFlipped = false; render(); };
    if (byId('flash-next')) byId('flash-next').onclick = () => { view.flashIndex += 1; view.flashFlipped = false; render(); };

    // Chapter Quick Quiz + Automatic AI Wrong-Answer Coach
    appEl.querySelectorAll('.quiz-option[data-qi]').forEach((btn) => {
      btn.addEventListener('click', () => {
        view.quizAnswers[Number(btn.dataset.qi)] = Number(btn.dataset.oi);
        render();
      });
    });

    if (byId('submit-quiz-btn')) {
      byId('submit-quiz-btn').onclick = () => {
        const ch = STORE.getState().chapters.find((c) => c.id === view.chapterId);
        if (!ch) return;
        const qs = ch.quiz || [];
        if (Object.keys(view.quizAnswers).length < qs.length) {
          showToast('Please pick an answer for every question first!', 'warn');
          return;
        }
        let score = 0;
        const wrongItems = [];
        const wrongIndices = [];
        qs.forEach((q, qi) => {
          if (view.quizAnswers[qi] === q.answer) score++;
          else {
            wrongIndices.push(qi);
            wrongItems.push({ q: q.q, chosen: q.options[view.quizAnswers[qi]], correct: q.options[q.answer], explain: q.explain });
          }
        });
        view.quizSubmitted = true;
        view.quizAiExplains = {};
        const bonus = STORE.recordQuizResult(ch.id, score, qs.length, wrongItems);
        if (score >= Math.ceil(qs.length * 0.67)) {
          launchConfetti();
          showToast(`Great score ${score}/${qs.length}!${bonus ? ` +${bonus} Bonus XP` : ''}`, 'success');
        }
        render();

        const cls = getClassMeta(ch.classId);
        const subj = getSubjectMeta(ch.subjectId);
        wrongIndices.forEach(async (qi) => {
          const q = qs[qi];
          view.quizAiExplains[qi] = { loading: true, text: '' };
          render();
          const res = await AI.explainWrongAnswer({
            classLabel: cls.label,
            subjectName: subj.name,
            topic: ch.title,
            question: q.q,
            chosenOption: q.options[view.quizAnswers[qi]],
            correctOption: q.options[q.answer],
            defaultExplain: q.explain
          });
          view.quizAiExplains[qi] = { loading: false, text: res.text, source: res.source };
          if (view.page === 'chapter' && view.chapterId === ch.id) render();
        });
      };
    }

    if (byId('retry-quiz-btn')) {
      byId('retry-quiz-btn').onclick = () => {
        view.quizAnswers = {};
        view.quizSubmitted = false;
        view.quizAiExplains = {};
        render();
      };
    }

    // AI Timed Test Arena Events
    if (byId('tc-class')) {
      byId('tc-class').onchange = (e) => {
        view.testConfig.classId = e.target.value;
        const cls = getClassMeta(e.target.value);
        if (!cls.subjects.includes(view.testConfig.subjectId)) {
          view.testConfig.subjectId = cls.subjects[0];
        }
        view.testConfig.topic = '';
        render();
      };
    }
    if (byId('tc-subj')) {
      byId('tc-subj').onchange = (e) => {
        view.testConfig.subjectId = e.target.value;
        view.testConfig.topic = '';
        render();
      };
    }
    if (byId('test-setup-form')) {
      byId('test-setup-form').onsubmit = (e) => {
        e.preventDefault();
        view.testConfig.topic = byId('tc-topic').value.trim();
        view.testConfig.difficulty = byId('tc-diff').value;
        view.testConfig.count = Number(byId('tc-count').value);
        view.testConfig.minutes = Number(byId('tc-mins').value);
        startTimedTest();
      };
    }

    appEl.querySelectorAll('[data-test-pick]').forEach((btn) => {
      btn.addEventListener('click', () => {
        view.testAnswers[view.testCurrentIdx] = Number(btn.dataset.testPick);
        render();
      });
    });
    appEl.querySelectorAll('[data-test-jump]').forEach((btn) => {
      btn.addEventListener('click', () => { view.testCurrentIdx = Number(btn.dataset.testJump); render(); });
    });
    if (byId('test-prev-q')) byId('test-prev-q').onclick = () => { view.testCurrentIdx = Math.max(0, view.testCurrentIdx - 1); render(); };
    if (byId('test-next-q')) byId('test-next-q').onclick = () => { view.testCurrentIdx = Math.min(view.testQuestions.length - 1, view.testCurrentIdx + 1); render(); };
    if (byId('test-submit-now')) byId('test-submit-now').onclick = () => evaluateTimedTest(false);
    if (byId('test-submit-side')) byId('test-submit-side').onclick = () => evaluateTimedTest(false);
    if (byId('test-cancel-btn')) byId('test-cancel-btn').onclick = () => { stopTestTimer(); view.testPhase = 'setup'; render(); };
    if (byId('result-new-test')) byId('result-new-test').onclick = () => { view.testPhase = 'setup'; view.testResult = null; render(); };
    if (byId('result-view-analytics')) byId('result-view-analytics').onclick = goAnalytics;

    // Admin Events
    appEl.querySelectorAll('[data-admin-tab]').forEach((btn) => {
      btn.addEventListener('click', () => { view.adminTab = btn.dataset.adminTab; render(); });
    });
    if (byId('admin-quick-add-chapter')) byId('admin-quick-add-chapter').onclick = () => openChapterModal(null);
    if (byId('admin-quick-students')) byId('admin-quick-students').onclick = () => { view.adminTab = 'students'; render(); };
    if (byId('admin-quick-announce')) byId('admin-quick-announce').onclick = () => { view.adminTab = 'announcements'; render(); };
    if (byId('adm-add-ch-btn')) byId('adm-add-ch-btn').onclick = () => openChapterModal(null);
    if (byId('adm-filter-class')) byId('adm-filter-class').onchange = (e) => { view.adminClassFilter = e.target.value; render(); };
    if (byId('adm-filter-subj')) byId('adm-filter-subj').onchange = (e) => { view.adminSubjectFilter = e.target.value; render(); };
    if (byId('adm-search-ch')) {
      byId('adm-search-ch').addEventListener('input', (e) => {
        view.adminChapterSearch = e.target.value;
        const pos = e.target.selectionStart;
        render();
        const el = byId('adm-search-ch');
        if (el) { el.focus(); el.setSelectionRange(pos, pos); }
      });
    }
    appEl.querySelectorAll('[data-toggle-publish]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ch = STORE.getState().chapters.find((c) => c.id === btn.dataset.togglePublish);
        if (!ch) return;
        STORE.updateChapter(ch.id, { published: ch.published === false });
        render();
      });
    });
    appEl.querySelectorAll('[data-edit-ch]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ch = STORE.getState().chapters.find((c) => c.id === btn.dataset.editCh);
        if (ch) openChapterModal(ch);
      });
    });
    appEl.querySelectorAll('[data-delete-ch]').forEach((btn) => {
      btn.addEventListener('click', () => { STORE.deleteChapter(btn.dataset.deleteCh); showToast('Chapter deleted.', 'warn'); render(); });
    });

    if (byId('adm-add-stu-btn')) byId('adm-add-stu-btn').onclick = openAddStudentModal;
    if (byId('adm-search-stu')) {
      byId('adm-search-stu').addEventListener('input', (e) => {
        view.adminStudentSearch = e.target.value;
        const pos = e.target.selectionStart;
        render();
        const el = byId('adm-search-stu');
        if (el) { el.focus(); el.setSelectionRange(pos, pos); }
      });
    }
    appEl.querySelectorAll('[data-view-stu-perf]').forEach((btn) => {
      btn.addEventListener('click', () => openAdminStudentPerformanceModal(btn.dataset.viewStuPerf));
    });
    appEl.querySelectorAll('[data-delete-stu]').forEach((btn) => {
      btn.addEventListener('click', () => { STORE.deleteStudent(btn.dataset.deleteStu); showToast('Student removed.', 'warn'); render(); });
    });

    if (byId('adm-announce-form')) {
      byId('adm-announce-form').onsubmit = (e) => {
        e.preventDefault();
        STORE.addAnnouncement({
          title: byId('ann-title').value,
          body: byId('ann-body').value,
          audience: byId('ann-audience').value
        });
        showToast('Announcement broadcasted live! 📢', 'success');
        render();
      };
    }
    appEl.querySelectorAll('[data-delete-ann]').forEach((btn) => {
      btn.addEventListener('click', () => { STORE.deleteAnnouncement(btn.dataset.deleteAnn); render(); });
    });

    // Floating Ollie AI Chat
    if (byId('ai-fab-btn')) byId('ai-fab-btn').onclick = () => {
      view.chatOpen = !view.chatOpen;
      byId('ai-drawer').classList.toggle('open', view.chatOpen);
      const msgs = byId('ai-chat-messages');
      if (msgs) msgs.scrollTop = msgs.scrollHeight;
    };
    if (byId('ai-drawer-close')) byId('ai-drawer-close').onclick = () => {
      view.chatOpen = false;
      byId('ai-drawer').classList.remove('open');
    };
    if (byId('ai-chat-form')) {
      byId('ai-chat-form').onsubmit = async (e) => {
        e.preventDefault();
        const input = byId('ai-chat-input');
        const msg = input.value.trim();
        if (!msg || view.chatLoading) return;
        view.chatMessages.push({ role: 'user', text: msg });
        view.chatLoading = true;
        input.value = '';
        render();
        const mBox = byId('ai-chat-messages');
        if (mBox) mBox.scrollTop = mBox.scrollHeight;

        const ctx = `${user.role === 'student' ? getClassMeta(user.classId).label : 'Admin'} | Page: ${view.page} ${view.subjectId ? '| Subject: ' + getSubjectMeta(view.subjectId).name : ''}`;
        const res = await AI.chat({ message: msg, context: ctx });
        view.chatLoading = false;
        view.chatMessages.push({ role: 'bot', text: res.text });
        render();
        const mBox2 = byId('ai-chat-messages');
        if (mBox2) mBox2.scrollTop = mBox2.scrollHeight;
      };
    }
  }

  // Initial Boot
  render();
})();
