/* ============================================================================
   SmartStudy State Store — Persisted in localStorage
   Admin Login: admin@gmail.com / admin
   Includes: Test Attempts, Subject-wise & Topic-wise Performance Analytics
   ============================================================================ */

(function () {
  const STORAGE_KEY = 'smartstudy_platform_v1';

  const DEFAULT_ATTEMPTS = {
    'stu-1': [
      { id: 'att-1', classId: '8', subjectId: 'maths', topic: 'Rational Numbers', score: 5, total: 5, pct: 100, timeTaken: 142, mode: 'Timed Test', aiGenerated: false, date: '2 days ago', wrongItems: [] },
      { id: 'att-2', classId: '8', subjectId: 'science', topic: 'Force and Pressure', score: 4, total: 5, pct: 80, timeTaken: 168, mode: 'AI Timed Test', aiGenerated: true, date: 'Yesterday', wrongItems: [{ q: 'Which SI unit is used to measure Force?', chosen: 'Joule', correct: 'Newton', explain: 'Force is measured in Newtons (N).' }] },
      { id: 'att-3', classId: '8', subjectId: 'english', topic: 'Reported Speech Quest', score: 3, total: 5, pct: 60, timeTaken: 195, mode: 'Timed Test', aiGenerated: false, date: 'Today', wrongItems: [{ q: 'Which sentence is grammatically correct?', chosen: 'She don’t like apples.', correct: 'She doesn’t like apples.', explain: 'With "she", use "doesn’t + base verb".' }] },
      { id: 'att-4', classId: '8', subjectId: 'hindi', topic: 'ध्वनि (Dhwani)', score: 4, total: 5, pct: 80, timeTaken: 155, mode: 'Chapter Quiz', aiGenerated: false, date: '3 days ago', wrongItems: [] },
      { id: 'att-5', classId: '8', subjectId: 'social', topic: 'Resources & Sustainable Use', score: 2, total: 5, pct: 40, timeTaken: 210, mode: 'Timed Test', aiGenerated: false, date: '4 days ago', wrongItems: [{ q: 'Which imaginary line divides Earth into Northern and Southern Hemispheres?', chosen: 'Prime Meridian', correct: 'Equator', explain: 'The Equator (0° latitude) divides Earth evenly.' }] }
    ],
    'stu-2': [
      { id: 'att-21', classId: '10', subjectId: 'maths', topic: 'Quadratic Equations', score: 5, total: 5, pct: 100, timeTaken: 160, mode: 'AI Timed Test', aiGenerated: true, date: 'Yesterday', wrongItems: [] },
      { id: 'att-22', classId: '10', subjectId: 'science', topic: 'Acids, Bases and Salts', score: 4, total: 5, pct: 80, timeTaken: 175, mode: 'Timed Test', aiGenerated: false, date: 'Today', wrongItems: [] },
      { id: 'att-23', classId: '10', subjectId: 'social', topic: 'Nationalism in India', score: 4, total: 5, pct: 80, timeTaken: 190, mode: 'Timed Test', aiGenerated: false, date: '2 days ago', wrongItems: [] },
      { id: 'att-24', classId: '10', subjectId: 'english', topic: 'A Letter to God', score: 5, total: 5, pct: 100, timeTaken: 140, mode: 'Chapter Quiz', aiGenerated: false, date: '3 days ago', wrongItems: [] }
    ],
    'stu-3': [
      { id: 'att-31', classId: '6', subjectId: 'maths', topic: 'Whole Numbers', score: 3, total: 5, pct: 60, timeTaken: 185, mode: 'Timed Test', aiGenerated: false, date: 'Yesterday', wrongItems: [] },
      { id: 'att-32', classId: '6', subjectId: 'science', topic: 'Components of Food', score: 4, total: 5, pct: 80, timeTaken: 150, mode: 'AI Timed Test', aiGenerated: true, date: 'Today', wrongItems: [] }
    ],
    'stu-4': [
      { id: 'att-41', classId: '12', subjectId: 'computer', topic: 'Python Functions & Modules', score: 5, total: 5, pct: 100, timeTaken: 130, mode: 'AI Timed Test', aiGenerated: true, date: 'Today', wrongItems: [] },
      { id: 'att-42', classId: '12', subjectId: 'maths', topic: 'Matrices & Determinants', score: 4, total: 5, pct: 80, timeTaken: 210, mode: 'Timed Test', aiGenerated: false, date: 'Yesterday', wrongItems: [] },
      { id: 'att-43', classId: '12', subjectId: 'science', topic: 'Ray & Wave Optics', score: 3, total: 5, pct: 60, timeTaken: 230, mode: 'Timed Test', aiGenerated: false, date: '2 days ago', wrongItems: [] }
    ],
    'stu-5': [
      { id: 'att-51', classId: '9', subjectId: 'science', topic: 'Atoms and Molecules', score: 4, total: 5, pct: 80, timeTaken: 170, mode: 'Timed Test', aiGenerated: false, date: 'Yesterday', wrongItems: [] },
      { id: 'att-52', classId: '9', subjectId: 'maths', topic: 'Polynomials', score: 3, total: 5, pct: 60, timeTaken: 205, mode: 'Timed Test', aiGenerated: false, date: '2 days ago', wrongItems: [] }
    ],
    'stu-6': [
      { id: 'att-61', classId: '7', subjectId: 'hindi', topic: 'दादी माँ (Dadi Maa)', score: 4, total: 5, pct: 80, timeTaken: 160, mode: 'Chapter Quiz', aiGenerated: false, date: 'Today', wrongItems: [] },
      { id: 'att-62', classId: '7', subjectId: 'english', topic: 'Three Questions', score: 3, total: 5, pct: 60, timeTaken: 190, mode: 'Timed Test', aiGenerated: false, date: 'Yesterday', wrongItems: [] }
    ]
  };

  const DEFAULT_USERS = [
    {
      id: 'stu-1',
      name: 'Aarav Sharma',
      email: 'student@smartstudy.edu',
      password: 'study123',
      role: 'student',
      classId: '8',
      avatarColor: '#3b82f6',
      xp: 420,
      streak: 7,
      completed: ['8-maths-1', '8-maths-2', '8-science-1', '8-science-2', '8-english-1', '8-hindi-1', '8-social-1'],
      bookmarks: ['8-science-6', '8-maths-4'],
      quizScores: {
        '8-maths-1': { score: 3, total: 3 },
        '8-science-1': { score: 3, total: 3 },
        '8-english-1': { score: 2, total: 3 }
      },
      testAttempts: DEFAULT_ATTEMPTS['stu-1'],
      lastChapterId: '8-science-2'
    },
    {
      id: 'stu-2',
      name: 'Ananya Verma',
      email: 'ananya@smartstudy.edu',
      password: 'study123',
      role: 'student',
      classId: '10',
      avatarColor: '#f43f5e',
      xp: 640,
      streak: 12,
      completed: ['10-maths-1', '10-maths-2', '10-maths-3', '10-science-1', '10-science-2', '10-english-1', '10-social-1', '10-hindi-1'],
      bookmarks: ['10-science-4'],
      quizScores: { '10-maths-1': { score: 3, total: 3 }, '10-science-1': { score: 3, total: 3 } },
      testAttempts: DEFAULT_ATTEMPTS['stu-2'],
      lastChapterId: '10-science-2'
    },
    {
      id: 'stu-3',
      name: 'Rohan Patel',
      email: 'rohan@smartstudy.edu',
      password: 'study123',
      role: 'student',
      classId: '6',
      avatarColor: '#10b981',
      xp: 280,
      streak: 4,
      completed: ['6-hindi-1', '6-english-1', '6-maths-1', '6-science-1', '6-social-1'],
      bookmarks: [],
      quizScores: { '6-maths-1': { score: 2, total: 3 } },
      testAttempts: DEFAULT_ATTEMPTS['stu-3'],
      lastChapterId: '6-science-1'
    },
    {
      id: 'stu-4',
      name: 'Diya Nair',
      email: 'diya@smartstudy.edu',
      password: 'study123',
      role: 'student',
      classId: '12',
      avatarColor: '#8b5cf6',
      xp: 790,
      streak: 15,
      completed: ['12-maths-1', '12-maths-2', '12-science-1', '12-computer-1', '12-computer-2', '12-english-1', '12-hindi-1', '12-social-1', '12-science-2'],
      bookmarks: ['12-computer-3'],
      quizScores: { '12-computer-1': { score: 3, total: 3 }, '12-maths-1': { score: 3, total: 3 } },
      testAttempts: DEFAULT_ATTEMPTS['stu-4'],
      lastChapterId: '12-computer-2'
    },
    {
      id: 'stu-5',
      name: 'Kabir Mehta',
      email: 'kabir@smartstudy.edu',
      password: 'study123',
      role: 'student',
      classId: '9',
      avatarColor: '#f59e0b',
      xp: 350,
      streak: 5,
      completed: ['9-science-1', '9-maths-1', '9-english-1', '9-hindi-1', '9-social-1'],
      bookmarks: [],
      quizScores: { '9-science-1': { score: 3, total: 3 } },
      testAttempts: DEFAULT_ATTEMPTS['stu-5'],
      lastChapterId: '9-maths-1'
    },
    {
      id: 'stu-6',
      name: 'Sneha Joshi',
      email: 'sneha@smartstudy.edu',
      password: 'study123',
      role: 'student',
      classId: '7',
      avatarColor: '#06b6d4',
      xp: 310,
      streak: 6,
      completed: ['7-hindi-1', '7-english-1', '7-maths-1', '7-science-1'],
      bookmarks: [],
      quizScores: { '7-english-1': { score: 2, total: 3 } },
      testAttempts: DEFAULT_ATTEMPTS['stu-6'],
      lastChapterId: '7-science-1'
    },
    {
      id: 'adm-1',
      name: 'Admin',
      email: 'admin@gmail.com',
      password: 'admin',
      role: 'admin',
      classId: 'all',
      avatarColor: '#7c3aed',
      xp: 0,
      streak: 0,
      completed: [],
      bookmarks: [],
      quizScores: {},
      testAttempts: []
    }
  ];

  const DEFAULT_ANNOUNCEMENTS = [
    {
      id: 'ann-1',
      title: 'New AI Timed Tests & Ollie Tutor Are Live! 🤖',
      body: 'Generate custom AI quizzes for any class & topic, get automatic results, and ask Ollie AI to explain tricky answers!',
      audience: 'All Classes',
      time: 'Today, 9:00 AM',
      author: 'SmartStudy Admin'
    },
    {
      id: 'ann-2',
      title: 'Weekend Science Quiz Challenge 🔬',
      body: 'Score 80%+ on any Science Timed Test this week to earn bonus XP stars!',
      audience: 'Classes 6–12',
      time: 'Yesterday',
      author: 'SmartStudy Admin'
    },
    {
      id: 'ann-3',
      title: 'New Coding Modules in 11, 12 & 12+ 💻',
      body: 'Check out Python, Web Development, and AI fundamentals inside Computer Science.',
      audience: 'Senior & 12+',
      time: '2 days ago',
      author: 'SmartStudy Admin'
    }
  ];

  const AVATAR_COLORS = ['#3b82f6', '#f43f5e', '#10b981', '#8b5cf6', '#f97316', '#06b6d4', '#6366f1', '#ec4899'];

  function createSeedState() {
    return {
      sessionUserId: null,
      users: DEFAULT_USERS,
      chapters: window.SMARTSTUDY_DATA.buildInitialChapters(),
      announcements: DEFAULT_ANNOUNCEMENTS
    };
  }

  function migrateState(parsed) {
    // Ensure admin credentials are updated to admin@gmail.com / admin
    let admin = parsed.users.find((u) => u.role === 'admin');
    if (admin) {
      admin.email = 'admin@gmail.com';
      admin.password = 'admin';
    } else {
      parsed.users.push({
        id: 'adm-1',
        name: 'Admin',
        email: 'admin@gmail.com',
        password: 'admin',
        role: 'admin',
        classId: 'all',
        avatarColor: '#7c3aed',
        xp: 0,
        streak: 0,
        completed: [],
        bookmarks: [],
        quizScores: {},
        testAttempts: []
      });
    }
    // Ensure every user has testAttempts seeded if missing
    parsed.users.forEach((u) => {
      if (!Array.isArray(u.testAttempts)) {
        u.testAttempts = DEFAULT_ATTEMPTS[u.id] || [];
      }
      if (!Array.isArray(u.completed)) u.completed = [];
      if (!Array.isArray(u.bookmarks)) u.bookmarks = [];
      if (!u.quizScores) u.quizScores = {};
    });
    return parsed;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createSeedState();
      const parsed = JSON.parse(raw);
      if (!parsed.users || !parsed.chapters || !parsed.announcements) {
        return createSeedState();
      }
      return migrateState(parsed);
    } catch (e) {
      return createSeedState();
    }
  }

  let state = loadState();
  saveState();

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {}
  }

  function getState() {
    return state;
  }

  function getCurrentUser() {
    if (!state.sessionUserId) return null;
    return state.users.find((u) => u.id === state.sessionUserId) || null;
  }

  function login(email, password, role) {
    const cleanEmail = (email || '').trim().toLowerCase();
    const user = state.users.find(
      (u) => u.email.toLowerCase() === cleanEmail && u.password === password
    );
    if (!user) {
      return { ok: false, error: 'Email or password does not match our records.' };
    }
    if (role && user.role !== role) {
      return { ok: false, error: `This account is registered as ${user.role.toUpperCase()}. Please switch to the ${user.role === 'admin' ? 'Admin' : 'Student'} tab!` };
    }
    state.sessionUserId = user.id;
    saveState();
    return { ok: true, user };
  }

  function signup({ name, email, password, classId }) {
    const cleanName = (name || '').trim();
    const cleanEmail = (email || '').trim().toLowerCase();
    if (!cleanName || cleanName.length < 2) {
      return { ok: false, error: 'Please enter the student’s full name.' };
    }
    if (!cleanEmail || !cleanEmail.includes('@')) {
      return { ok: false, error: 'Please enter a valid email address.' };
    }
    if (!password || password.length < 4) {
      return { ok: false, error: 'Password must be at least 4 characters long.' };
    }
    if (state.users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      return { ok: false, error: 'An account with this email already exists. Try logging in!' };
    }
    const newUser = {
      id: 'stu-' + Date.now(),
      name: cleanName,
      email: cleanEmail,
      password,
      role: 'student',
      classId: classId || '6',
      avatarColor: AVATAR_COLORS[state.users.length % AVATAR_COLORS.length],
      xp: 50,
      streak: 1,
      completed: [],
      bookmarks: [],
      quizScores: {},
      testAttempts: [],
      lastChapterId: null
    };
    state.users.push(newUser);
    state.sessionUserId = newUser.id;
    saveState();
    return { ok: true, user: newUser };
  }

  function logout() {
    state.sessionUserId = null;
    saveState();
  }

  function toggleCompleteChapter(chapterId) {
    const user = getCurrentUser();
    if (!user) return { completed: false, xpDelta: 0 };
    const chapter = state.chapters.find((c) => c.id === chapterId);
    if (!chapter) return { completed: false, xpDelta: 0 };
    user.completed = user.completed || [];
    const idx = user.completed.indexOf(chapterId);
    let xpDelta = 0;
    let completed = false;
    if (idx >= 0) {
      user.completed.splice(idx, 1);
      xpDelta = -chapter.xp;
      completed = false;
    } else {
      user.completed.push(chapterId);
      xpDelta = chapter.xp;
      completed = true;
    }
    user.xp = Math.max(0, (user.xp || 0) + xpDelta);
    user.lastChapterId = chapterId;
    saveState();
    return { completed, xpDelta };
  }

  function toggleBookmark(chapterId) {
    const user = getCurrentUser();
    if (!user) return false;
    user.bookmarks = user.bookmarks || [];
    const idx = user.bookmarks.indexOf(chapterId);
    let bookmarked = false;
    if (idx >= 0) user.bookmarks.splice(idx, 1);
    else {
      user.bookmarks.push(chapterId);
      bookmarked = true;
    }
    saveState();
    return bookmarked;
  }

  function recordQuizResult(chapterId, score, total, wrongItems) {
    const user = getCurrentUser();
    if (!user) return 0;
    const ch = state.chapters.find((c) => c.id === chapterId);
    user.quizScores = user.quizScores || {};
    const prev = user.quizScores[chapterId];
    user.quizScores[chapterId] = { score, total };
    if (ch) {
      user.testAttempts = user.testAttempts || [];
      user.testAttempts.unshift({
        id: 'att-' + Date.now(),
        classId: ch.classId,
        subjectId: ch.subjectId,
        topic: ch.title,
        score,
        total,
        pct: Math.round((score / (total || 1)) * 100),
        timeTaken: 90,
        mode: 'Chapter Quiz',
        aiGenerated: false,
        date: 'Just now',
        wrongItems: wrongItems || []
      });
    }
    let bonus = 0;
    if (!prev && score >= Math.ceil(total * 0.67)) {
      bonus = 25;
      user.xp = (user.xp || 0) + bonus;
    }
    user.lastChapterId = chapterId;
    saveState();
    return bonus;
  }

  function recordTestAttempt({ classId, subjectId, topic, score, total, timeTaken, mode, aiGenerated, wrongItems }) {
    const user = getCurrentUser();
    if (!user) return { xpEarned: 0, attempt: null };
    const pct = Math.round((score / (total || 1)) * 100);
    const attempt = {
      id: 'att-' + Date.now(),
      classId,
      subjectId,
      topic: topic || 'Mixed Practice',
      score,
      total,
      pct,
      timeTaken: timeTaken || 0,
      mode: mode || 'Timed Test',
      aiGenerated: Boolean(aiGenerated),
      date: 'Just now',
      wrongItems: wrongItems || []
    };
    user.testAttempts = user.testAttempts || [];
    user.testAttempts.unshift(attempt);
    const xpEarned = score * 15 + (pct >= 80 ? 30 : 0) + (aiGenerated ? 15 : 0);
    user.xp = (user.xp || 0) + xpEarned;
    saveState();
    return { xpEarned, attempt };
  }

  function getStudentAnalytics(user) {
    const attempts = (user && user.testAttempts) || [];
    const subjectBuckets = {};
    const topicBuckets = {};
    let totalScore = 0;
    let totalQuestions = 0;
    let aiTests = 0;

    attempts.forEach((a) => {
      totalScore += a.score;
      totalQuestions += a.total;
      if (a.aiGenerated) aiTests++;

      if (!subjectBuckets[a.subjectId]) {
        subjectBuckets[a.subjectId] = { subjectId: a.subjectId, score: 0, total: 0, attempts: 0 };
      }
      subjectBuckets[a.subjectId].score += a.score;
      subjectBuckets[a.subjectId].total += a.total;
      subjectBuckets[a.subjectId].attempts += 1;

      const tKey = `${a.subjectId}::${a.topic}`;
      if (!topicBuckets[tKey]) {
        topicBuckets[tKey] = {
          subjectId: a.subjectId,
          classId: a.classId,
          topic: a.topic,
          score: 0,
          total: 0,
          attempts: 0
        };
      }
      topicBuckets[tKey].score += a.score;
      topicBuckets[tKey].total += a.total;
      topicBuckets[tKey].attempts += 1;
    });

    const subjectStats = Object.values(subjectBuckets).map((b) => ({
      ...b,
      pct: b.total ? Math.round((b.score / b.total) * 100) : 0
    })).sort((a, b) => b.pct - a.pct);

    const topicStats = Object.values(topicBuckets).map((b) => ({
      ...b,
      pct: b.total ? Math.round((b.score / b.total) * 100) : 0,
      status: b.total && (b.score / b.total) >= 0.8 ? 'Mastered' : (b.score / b.total) >= 0.6 ? 'Good' : 'Needs Practice'
    })).sort((a, b) => a.pct - b.pct);

    const avgPct = totalQuestions ? Math.round((totalScore / totalQuestions) * 100) : 0;

    return {
      totalAttempts: attempts.length,
      aiTests,
      avgPct,
      totalScore,
      totalQuestions,
      subjectStats,
      topicStats,
      bestSubject: subjectStats[0] || null,
      weakestTopic: topicStats[0] || null,
      attempts
    };
  }

  function setLastChapter(chapterId) {
    const user = getCurrentUser();
    if (!user) return;
    user.lastChapterId = chapterId;
    saveState();
  }

  // Admin Operations
  function addChapter({ classId, subjectId, title, summary, difficulty, duration, xp }) {
    const existing = state.chapters.filter((c) => c.classId === classId && c.subjectId === subjectId);
    const nextNum = existing.length + 1;
    const ch = window.SMARTSTUDY_DATA.makeChapterDetails(classId, subjectId, nextNum - 1, title.trim());
    ch.id = `${classId}-${subjectId}-${Date.now()}`;
    ch.number = nextNum;
    ch.summary = (summary && summary.trim()) || ch.summary;
    ch.difficulty = difficulty || ch.difficulty;
    ch.duration = Number(duration) || ch.duration;
    ch.xp = Number(xp) || ch.xp;
    ch.published = true;
    state.chapters.push(ch);
    saveState();
    return ch;
  }

  function updateChapter(chapterId, updates) {
    const ch = state.chapters.find((c) => c.id === chapterId);
    if (!ch) return null;
    if (updates.title !== undefined) ch.title = updates.title.trim();
    if (updates.summary !== undefined) ch.summary = updates.summary.trim();
    if (updates.difficulty !== undefined) ch.difficulty = updates.difficulty;
    if (updates.duration !== undefined) ch.duration = Number(updates.duration) || ch.duration;
    if (updates.xp !== undefined) ch.xp = Number(updates.xp) || ch.xp;
    if (updates.published !== undefined) ch.published = Boolean(updates.published);
    saveState();
    return ch;
  }

  function deleteChapter(chapterId) {
    const idx = state.chapters.findIndex((c) => c.id === chapterId);
    if (idx < 0) return false;
    state.chapters.splice(idx, 1);
    saveState();
    return true;
  }

  function addAnnouncement({ title, body, audience }) {
    const user = getCurrentUser();
    const item = {
      id: 'ann-' + Date.now(),
      title: title.trim(),
      body: body.trim(),
      audience: audience || 'All Classes',
      time: 'Just now',
      author: user ? `${user.name} (Admin)` : 'Admin'
    };
    state.announcements.unshift(item);
    saveState();
    return item;
  }

  function deleteAnnouncement(id) {
    state.announcements = state.announcements.filter((a) => a.id !== id);
    saveState();
  }

  function adminCreateStudent({ name, email, password, classId }) {
    const cleanEmail = (email || '').trim().toLowerCase();
    if (state.users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      return { ok: false, error: 'Email already exists.' };
    }
    const stu = {
      id: 'stu-' + Date.now(),
      name: name.trim(),
      email: cleanEmail,
      password: password || 'study123',
      role: 'student',
      classId: classId || '6',
      avatarColor: AVATAR_COLORS[state.users.length % AVATAR_COLORS.length],
      xp: 0,
      streak: 1,
      completed: [],
      bookmarks: [],
      quizScores: {},
      testAttempts: [],
      lastChapterId: null
    };
    state.users.push(stu);
    saveState();
    return { ok: true, student: stu };
  }

  function deleteStudent(id) {
    state.users = state.users.filter((u) => u.id !== id);
    saveState();
  }

  window.SMARTSTUDY_STORE = {
    getState,
    getCurrentUser,
    login,
    signup,
    logout,
    toggleCompleteChapter,
    toggleBookmark,
    recordQuizResult,
    recordTestAttempt,
    getStudentAnalytics,
    setLastChapter,
    addChapter,
    updateChapter,
    deleteChapter,
    addAnnouncement,
    deleteAnnouncement,
    adminCreateStudent,
    deleteStudent
  };
})();
