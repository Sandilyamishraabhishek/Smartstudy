/* ============================================================================
   SmartStudy AI Engine — Live API (Gemini / OpenAI) + Smart Built-in Fallback
   Powers:
   - AI Question Generation for Quizzes & Timed Tests
   - AI Topic Explanation Assistant (Ollie AI)
   - AI Incorrect Response Tutoring & Feedback
   ============================================================================ */

(function () {
  const AI_KEY_STORAGE = 'smartstudy_ai_config_v1';

  const DEFAULT_CONFIG = {
    provider: 'gemini', // 'gemini' | 'openai'
    model: 'gemini-2.5-flash',
    apiKey: '',
    baseUrl: 'https://api.openai.com/v1/chat/completions'
  };

  function getConfig() {
    try {
      const raw = localStorage.getItem(AI_KEY_STORAGE);
      if (!raw) return { ...DEFAULT_CONFIG };
      return { ...DEFAULT_CONFIG, ...JSON.parse(raw) };
    } catch (e) {
      return { ...DEFAULT_CONFIG };
    }
  }

  function saveConfig(partial) {
    const next = { ...getConfig(), ...partial };
    try {
      localStorage.setItem(AI_KEY_STORAGE, JSON.stringify(next));
    } catch (e) {}
    return next;
  }

  let serverStatusCache = { checked: false, serverHasGeminiKey: false, serverHasOpenAIKey: false };

  async function checkServerStatus() {
    try {
      const res = await fetch('/api/ai/status');
      if (res.ok) {
        const data = await res.json();
        serverStatusCache = { checked: true, ...data };
      }
    } catch (e) {
      // static file mode
    }
    return serverStatusCache;
  }

  function hasLiveKey() {
    const cfg = getConfig();
    if (cfg.apiKey && cfg.apiKey.trim().length > 8) return true;
    if (cfg.provider === 'openai' && serverStatusCache.serverHasOpenAIKey) return true;
    if (cfg.provider === 'gemini' && serverStatusCache.serverHasGeminiKey) return true;
    return false;
  }

  async function callApi({ prompt, system, expectJson }) {
    const cfg = getConfig();
    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: cfg.provider,
          model: cfg.model,
          apiKey: cfg.apiKey,
          baseUrl: cfg.baseUrl,
          prompt,
          system,
          expectJson: Boolean(expectJson)
        })
      });
      if (!res.ok) {
        return { ok: false, fallback: true, error: `HTTP ${res.status}` };
      }
      return await res.json();
    } catch (err) {
      return { ok: false, fallback: true, error: err.message };
    }
  }

  function extractJsonArray(text) {
    if (!text) return null;
    let cleaned = String(text).trim();
    cleaned = cleaned.replace(/^```(?:json)?/i, '').replace(/```$/i, '').trim();
    try {
      const parsed = JSON.parse(cleaned);
      if (Array.isArray(parsed)) return parsed;
      if (parsed && Array.isArray(parsed.questions)) return parsed.questions;
    } catch (e) {
      const match = cleaned.match(/\[[\s\S]*\]/);
      if (match) {
        try {
          const parsed = JSON.parse(match[0]);
          if (Array.isArray(parsed)) return parsed;
        } catch (e2) {}
      }
    }
    return null;
  }

  // Rich built-in smart fallback question bank per subject
  function buildFallbackQuestions({ subjectId, classLabel, topic, difficulty, count }) {
    const t = topic || 'Core Concepts';
    const pools = {
      hindi: [
        { q: `"${t}" पाठ का मुख्य संदेश समझने के लिए सबसे पहले क्या करना चाहिए?`, options: ['सारांश और कठिन शब्दों को ध्यान से पढ़ना', 'अध्याय का शीर्षक छोड़ देना', 'प्रश्नोत्तर बिना पढ़े लिखना', 'केवल एक पंक्ति याद करना'], answer: 0, explain: 'मुख्य विचार और शब्दार्थ समझने से पूरा पाठ स्पष्ट हो जाता है।' },
        { q: 'हिन्दी भाषा किस लिपि में लिखी जाती है?', options: ['देवनागरी', 'रोमन', 'गुरुमुखी', 'फ़ारसी'], answer: 0, explain: 'हिन्दी देवनागरी लिपि में लिखी जाती है।' },
        { q: '"सूर्य" का सही पर्यायवाची शब्द कौन सा है?', options: ['चंद्रमा', 'दिनकर', 'समुद्र', 'पवन'], answer: 1, explain: '"दिनकर", "रवि" और "भास्कर" सूर्य के पर्यायवाची हैं।' },
        { q: '"सुंदर" शब्द व्याकरण में क्या है?', options: ['संज्ञा', 'सर्वनाम', 'विशेषण', 'क्रिया'], answer: 2, explain: 'जो शब्द किसी संज्ञा या सर्वनाम की विशेषता बताए, उसे विशेषण कहते हैं।' },
        { q: '"आँख का तारा" मुहावरे का क्या अर्थ है?', options: ['बहुत प्रिय होना', 'गुस्सा होना', 'डर जाना', 'भाग जाना'], answer: 0, explain: '"आँख का तारा" का अर्थ है बहुत अधिक प्रिय या प्यारा होना।' },
        { q: 'किसी वाक्य में काम करने वाले को क्या कहते हैं?', options: ['कर्म', 'कर्ता', 'क्रिया', 'विशेषण'], answer: 1, explain: 'वाक्य में जो कार्य करता है, वह कर्ता कहलाता है।' },
        { q: '"पुस्तक" का बहुवचन रूप क्या होगा?', options: ['पुस्तकें', 'पुस्तकों', 'पुस्तकिया', 'पुस्तकाला'], answer: 0, explain: 'स्त्रीलिंग एकवचन "पुस्तक" का सामान्य बहुवचन "पुस्तकें" है।' },
        { q: `"${t}" से संबंधित उत्तर लिखते समय कौन सी बात अंक बढ़ाती है?`, options: ['शुद्ध वर्तनी और स्पष्ट बिंदुवार उत्तर', 'बिना पढ़े अनुमान लगाना', 'विराम चिह्न छोड़ देना', 'विषय से भटकना'], answer: 0, explain: 'सही वर्तनी और साफ़ प्रस्तुति से परीक्षा में पूरे अंक मिलते हैं।' },
        { q: '"अंधकार" का विलोम शब्द क्या है?', options: ['रात्रि', 'प्रकाश', 'छाया', 'बादल'], answer: 1, explain: '"अंधकार" का विपरीत (विलोम) शब्द "प्रकाश" होता है।' },
        { q: 'संज्ञा के स्थान पर प्रयुक्त होने वाले शब्द को क्या कहते हैं?', options: ['विशेषण', 'क्रियाविशेषण', 'सर्वनाम', 'अव्यय'], answer: 2, explain: 'मैं, तुम, वह जैसे शब्द संज्ञा के स्थान पर आते हैं, इन्हें सर्वनाम कहते हैं।' }
      ],
      english: [
        { q: `Choose the synonym of "BRAVE" while practicing ${t}:`, options: ['Timid', 'Courageous', 'Silent', 'Careless'], answer: 1, explain: '"Courageous" means brave and fearless.' },
        { q: 'Which sentence is grammatically correct?', options: ['She don’t like apples.', 'She doesn’t likes apples.', 'She doesn’t like apples.', 'She not like apples.'], answer: 2, explain: 'With "she/he/it", use "doesn’t + base verb" (like).' },
        { q: 'Identify the adjective in: "The colorful kite soared high."', options: ['soared', 'kite', 'colorful', 'the'], answer: 2, explain: '"Colorful" describes the noun "kite", so it is an adjective.' },
        { q: 'What is the plural form of "child"?', options: ['childs', 'children', 'childrens', 'childes'], answer: 1, explain: '"Children" is the irregular plural form of "child".' },
        { q: 'Choose the correct past tense of "write":', options: ['writed', 'wrote', 'writtening', 'writes'], answer: 1, explain: '"Write → wrote → written" is an irregular verb.' },
        { q: `When writing an answer for "${t}", what gives your paragraph great flow?`, options: ['Topic sentence + supporting details + closing line', 'One huge run-on sentence', 'Skipping capital letters', 'Repeating one word ten times'], answer: 0, explain: 'A clear structure makes your writing super easy and fun to read!' },
        { q: 'Pick the antonym (opposite) of "ANCIENT":', options: ['Historic', 'Old', 'Modern', 'Rusty'], answer: 2, explain: '"Modern" means new or recent, the opposite of ancient.' },
        { q: 'Which punctuation mark ends an excited sentence like "We won the quiz!"?', options: ['Period (.)', 'Comma (,)', 'Exclamation mark (!)', 'Semicolon (;)'], answer: 2, explain: 'Exclamation marks show strong joy, surprise, or excitement!' },
        { q: 'Choose the correct preposition: "The book is ___ the table."', options: ['on', 'at', 'into', 'by'], answer: 0, explain: 'Use "on" when something rests on a flat surface.' },
        { q: 'Which word is a collective noun?', options: ['Flock', 'Run', 'Happily', 'Blue'], answer: 0, explain: 'A "flock" names a group of birds or sheep together.' }
      ],
      maths: [
        { q: `Quick ${classLabel} sprint: What is 15 × 6 − 18?`, options: ['62', '72', '82', '90'], answer: 1, explain: 'First multiply: 15 × 6 = 90. Then subtract: 90 − 18 = 72!' },
        { q: 'If 3x + 5 = 20, what is the value of x?', options: ['3', '4', '5', '6'], answer: 2, explain: 'Subtract 5 from both sides → 3x = 15 → divide by 3 → x = 5.' },
        { q: 'What is the sum of the interior angles of ANY triangle?', options: ['90°', '180°', '270°', '360°'], answer: 1, explain: 'Every triangle’s three inside angles always add up to 180°!' },
        { q: 'What is 25% of 240?', options: ['40', '50', '60', '80'], answer: 2, explain: '25% is one-fourth (÷4). 240 ÷ 4 = 60!' },
        { q: 'What is the area of a rectangle of length 12 cm and width 7 cm?', options: ['38 cm²', '74 cm²', '84 cm²', '96 cm²'], answer: 2, explain: 'Area = length × width = 12 × 7 = 84 cm².' },
        { q: 'Which of the following is a prime number?', options: ['21', '29', '33', '39'], answer: 1, explain: '29 has only two factors: 1 and 29 itself.' },
        { q: 'What is the square root of 144?', options: ['11', '12', '13', '14'], answer: 1, explain: '12 × 12 = 144, so √144 = 12!' },
        { q: 'Simplify: 3/4 + 1/8', options: ['4/12', '5/8', '7/8', '1'], answer: 2, explain: 'Convert 3/4 to 6/8. Then 6/8 + 1/8 = 7/8!' },
        { q: 'A number doubled and increased by 4 equals 18. Find the number.', options: ['6', '7', '8', '9'], answer: 1, explain: '2n + 4 = 18 → 2n = 14 → n = 7!' },
        { q: `What is the best habit while solving "${t}" problems?`, options: ['Write given values, formula, and double-check signs', 'Skip steps and guess fast', 'Ignore units', 'Erase rough work'], answer: 0, explain: 'Neat step-by-step work stops silly mistakes and boosts speed!' }
      ],
      science: [
        { q: 'Which gas do green plants absorb during photosynthesis?', options: ['Oxygen', 'Carbon dioxide', 'Nitrogen', 'Hydrogen'], answer: 1, explain: 'Plants take in CO₂ and sunlight to make food, releasing Oxygen!' },
        { q: 'What is the powerhouse of the cell?', options: ['Nucleus', 'Ribosome', 'Mitochondria', 'Cell wall'], answer: 2, explain: 'Mitochondria generate ATP energy packets for the cell.' },
        { q: 'Which SI unit is used to measure Force?', options: ['Joule', 'Watt', 'Newton', 'Pascal'], answer: 2, explain: 'Force is measured in Newtons (N), named after Sir Isaac Newton.' },
        { q: 'Water boils at what temperature at normal sea-level pressure?', options: ['50°C', '90°C', '100°C', '120°C'], answer: 2, explain: 'Pure water boils at 100°C (212°F) at sea level.' },
        { q: 'Which organ pumps blood throughout the human body?', options: ['Lungs', 'Brain', 'Heart', 'Liver'], answer: 2, explain: 'Your muscular heart beats ~100,000 times a day to circulate blood!' },
        { q: 'What type of change is melting ice into water?', options: ['Chemical change', 'Physical change', 'Irreversible change', 'Nuclear change'], answer: 1, explain: 'No new substance forms—water only changes state from solid to liquid.' },
        { q: 'Which mirror is commonly used in car side-view mirrors for a wider view?', options: ['Plane mirror', 'Concave mirror', 'Convex mirror', 'Black mirror'], answer: 2, explain: 'Convex mirrors curve outward and show a wide area behind the car.' },
        { q: 'Which vitamin do we naturally get from gentle morning sunlight?', options: ['Vitamin A', 'Vitamin B12', 'Vitamin C', 'Vitamin D'], answer: 3, explain: 'Sunlight helps our skin make Vitamin D for strong bones!' },
        { q: 'Sound CANNOT travel through which of these?', options: ['Air', 'Water', 'Steel', 'Vacuum'], answer: 3, explain: 'Sound needs particles to vibrate; a vacuum has no matter.' },
        { q: `In "${t}", what makes an experiment fair and scientific?`, options: ['Changing one variable at a time and recording observations', 'Guessing the result first', 'Skipping measurements', 'Hiding unexpected data'], answer: 0, explain: 'Controlling variables lets you prove what really caused the result.' }
      ],
      social: [
        { q: 'Which imaginary line divides Earth into Northern and Southern Hemispheres?', options: ['Prime Meridian', 'Equator', 'Tropic of Capricorn', 'Arctic Circle'], answer: 1, explain: 'The Equator (0° latitude) runs right around Earth’s middle.' },
        { q: 'Which is the largest ocean on Earth?', options: ['Atlantic Ocean', 'Indian Ocean', 'Pacific Ocean', 'Arctic Ocean'], answer: 2, explain: 'The Pacific Ocean covers about one-third of Earth’s surface!' },
        { q: 'Who is known as the Father of the Indian Constitution?', options: ['Mahatma Gandhi', 'Dr. B. R. Ambedkar', 'Jawaharlal Nehru', 'Sardar Patel'], answer: 1, explain: 'Dr. B. R. Ambedkar chaired the Drafting Committee of the Constitution.' },
        { q: 'What is the main role of a democratic government?', options: ['Ignore citizens', 'Protect rights and make fair laws for all', 'Ban elections', 'Control all opinions'], answer: 1, explain: 'Democracy means power belongs to the people, through fair laws and voting.' },
        { q: 'Which mountain range is the youngest and highest in the world?', options: ['Andes', 'Alps', 'Himalayas', 'Rockies'], answer: 2, explain: 'The Himalayas are still slowly rising as tectonic plates push together!' },
        { q: 'Which sector includes farming, fishing, and mining?', options: ['Primary sector', 'Secondary sector', 'Tertiary sector', 'Digital sector'], answer: 0, explain: 'Primary activities collect natural resources directly from Earth.' },
        { q: 'When did India become a Republic (Constitution came into force)?', options: ['15 August 1947', '26 January 1950', '2 October 1948', '14 November 1952'], answer: 1, explain: '26 January 1950 is celebrated every year as Republic Day!' },
        { q: 'Which gas makes up about 78% of Earth’s atmosphere?', options: ['Oxygen', 'Nitrogen', 'Carbon dioxide', 'Argon'], answer: 1, explain: 'Nitrogen is ~78%, while Oxygen is ~21%.' },
        { q: 'What do we call a flat drawing of Earth’s surface on paper?', options: ['Globe', 'Map', 'Compass', 'Radar'], answer: 1, explain: 'A map shows Earth flat, while a globe is a 3D spherical model.' },
        { q: `Why do we study "${t}" using timelines and maps?`, options: ['To connect when, where, and why events happened', 'To forget history', 'To avoid reading', 'Only for coloring'], answer: 0, explain: 'Connecting place and time turns Social Science into a clear story!' }
      ],
      computer: [
        { q: 'Which symbol starts a single-line comment in Python?', options: ['//', '#', '<!--', '/*'], answer: 1, explain: 'In Python, `#` tells the computer to ignore that line as a helpful note.' },
        { q: 'What does HTML stand for?', options: ['HyperText Markup Language', 'HighTech Machine Logic', 'Home Tool Modern Link', 'Hyper Transfer Mail Loop'], answer: 0, explain: 'HTML builds the structure of every webpage you visit!' },
        { q: 'Which data structure follows FIFO (First In, First Out)?', options: ['Stack', 'Queue', 'Tree', 'Graph'], answer: 1, explain: 'Think of a lunch line: the first person in gets served first—that’s a Queue!' },
        { q: 'What is the process of finding and fixing errors in code called?', options: ['Compiling', 'Debugging', 'Browsing', 'Zipping'], answer: 1, explain: 'Debugging is solving clues to remove bugs from your program.' },
        { q: 'Which SQL command is used to fetch data from a table?', options: ['FETCH', 'SELECT', 'OPEN', 'GRAB'], answer: 1, explain: '`SELECT * FROM students;` reads rows from a database table.' },
        { q: 'Which loop is best when you know how many times to repeat?', options: ['for loop', 'if statement', 'switch block', 'import'], answer: 0, explain: 'A `for` loop neatly repeats a known number of times.' },
        { q: 'Which is the safest password choice?', options: ['123456', 'password', 'Kite!84_Moon#', 'myname'], answer: 2, explain: 'Mix uppercase, lowercase, numbers, and symbols for strong security!' },
        { q: 'What does CSS control on a website?', options: ['Server speed', 'Colors, layout & styling', 'Wi-Fi signal', 'Battery life'], answer: 1, explain: 'HTML is the skeleton, CSS is the colorful paint and style!' },
        { q: 'In binary (computer language), which two digits are used?', options: ['0 and 1', '1 and 2', '0 and 9', 'A and B'], answer: 0, explain: 'Computers store everything as switches: OFF (0) and ON (1).' },
        { q: `Best strategy when building a project for "${t}"?`, options: ['Break it into small testable steps', 'Write 500 lines before running once', 'Ignore errors', 'Skip saving'], answer: 0, explain: 'Small tested steps make coding fun, calm, and reliable!' }
      ]
    };

    const list = [...(pools[subjectId] || pools.science)];
    // Shuffle
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    const desired = Math.min(Math.max(1, count || 5), list.length);
    return list.slice(0, desired).map((item) => ({ ...item, topic: t }));
  }

  async function generateQuestions({ classLabel, subjectId, subjectName, topic, difficulty = 'Medium', count = 5 }) {
    const prompt = `Generate exactly ${count} multiple-choice quiz questions for a student in ${classLabel} studying ${subjectName}, specifically on the topic "${topic}". Difficulty level: ${difficulty}.
Return ONLY a valid JSON array (no markdown fences) where each item has:
- "q": clear kid-friendly question string
- "options": array of exactly 4 concise answer strings
- "answer": integer index (0, 1, 2, or 3) of the correct option
- "explain": friendly 1-2 sentence explanation of why that answer is correct
- "topic": "${topic}"`;

    const res = await callApi({
      prompt,
      system: `You are an expert ${subjectName} teacher creating accurate, age-appropriate, engaging multiple-choice questions for ${classLabel} students. Return strictly JSON array.`,
      expectJson: true
    });

    if (res && res.ok && res.text) {
      const arr = extractJsonArray(res.text);
      if (arr && arr.length) {
        const cleaned = arr
          .filter((item) => item && item.q && Array.isArray(item.options) && item.options.length === 4)
          .slice(0, count)
          .map((item) => ({
            q: String(item.q),
            options: item.options.map(String),
            answer: Math.min(3, Math.max(0, Number(item.answer) || 0)),
            explain: String(item.explain || 'Great question to practice!'),
            topic: String(item.topic || topic)
          }));
        if (cleaned.length) {
          return { ok: true, source: 'live-api', provider: res.provider, model: res.model, questions: cleaned };
        }
      }
    }

    // Smart built-in fallback
    return {
      ok: true,
      source: 'smart-fallback',
      note: res && res.error ? res.error : 'Built-in SmartStudy AI generated these questions. Add an API key in AI Settings for unlimited custom API generation.',
      questions: buildFallbackQuestions({ subjectId, classLabel, topic, difficulty, count })
    };
  }

  function buildFallbackTopicExplanation({ classLabel, subjectName, topic, summary, userQuestion }) {
    const qNote = userQuestion ? `\n\nYour question: "${userQuestion}"\nHere’s the simple breakdown:` : '';
    return `Hi Explorer! Let’s make **${topic}** (${classLabel} ${subjectName}) super easy to understand!${qNote}

1. **The Big Idea**
${summary || `${topic} is a core building block in ${subjectName} that connects ideas you see in daily life with what you learn in class.`}

2. **Real-Life Analogy**
Think of **${topic}** like building with LEGO bricks — start with the base piece (the definition/rule), snap in one example at a time, and soon the whole picture clicks!

3. **3-Step Memory Trick**
• Write the main rule or idea in 1 short sentence.
• Circle 2 tricky keywords and explain them aloud to a friend.
• Solve 3 quick practice questions in our Timed Test Arena!

4. **Quick Self-Check**
Can you give one example of **${topic}** from around your home or school? If yes, you’re already mastering it! ⭐`;
  }

  async function explainTopic({ classLabel, subjectName, topic, summary, userQuestion }) {
    const prompt = userQuestion
      ? `Explain "${topic}" for a ${classLabel} ${subjectName} student, specifically answering: "${userQuestion}". Keep it colorful, friendly, clear, under 180 words, with a simple analogy and 1 quick practice tip.`
      : `Explain the topic "${topic}" to a ${classLabel} student studying ${subjectName}. Context: ${summary || ''}. Use simple words, a fun real-life analogy, 3 bullet key takeaways, and 1 quick memory tip. Keep it under 180 words.`;

    const res = await callApi({
      prompt,
      system: 'You are Ollie, a cheerful, super-patient AI tutor for children in Classes 6 to 12. Never be scary or overly academic. Use clear short paragraphs and friendly encouragement.'
    });

    if (res && res.ok && res.text) {
      return { ok: true, source: 'live-api', provider: res.provider, text: res.text.trim() };
    }
    return {
      ok: true,
      source: 'smart-fallback',
      text: buildFallbackTopicExplanation({ classLabel, subjectName, topic, summary, userQuestion })
    };
  }

  async function explainWrongAnswer({ classLabel, subjectName, topic, question, chosenOption, correctOption, defaultExplain }) {
    const prompt = `A ${classLabel} ${subjectName} student is learning "${topic}" and got this question wrong.
Question: ${question}
Student chose: ${chosenOption}
Correct answer: ${correctOption}
Reference hint: ${defaultExplain || ''}

Warmly explain (in under 95 words):
1. Why "${chosenOption}" is not quite right (encouraging, never mean)
2. Why "${correctOption}" IS the right answer
3. One quick trick so they never forget it next time!`;

    const res = await callApi({
      prompt,
      system: 'You are Ollie, a kind AI study coach helping kids learn from mistakes with excitement and clarity.'
    });

    if (res && res.ok && res.text) {
      return { ok: true, source: 'live-api', provider: res.provider, text: res.text.trim() };
    }

    return {
      ok: true,
      source: 'smart-fallback',
      text: `No worries—mistakes help your brain grow! 🌱\n\nYou picked **"${chosenOption}"**, which is a super common slip on **${topic}**. The right answer is **"${correctOption}"** because: ${defaultExplain || 'it directly matches the core rule of this topic.'}\n\n**Ollie’s Trick:** Repeat *"${correctOption}"* with the key word from the question once in your head—next time you’ll nail it! ⚡`
    };
  }

  async function chat({ message, context }) {
    const prompt = `${context ? `Current page context: ${context}\n` : ''}Student asks: ${message}`;
    const res = await callApi({
      prompt,
      system: 'You are Ollie the Owl, the friendly AI study buddy inside SmartStudy (Classes 6 to 12+). Keep replies warm, crisp, kid-friendly, under 160 words, with bullet points when helpful.'
    });

    if (res && res.ok && res.text) {
      return { ok: true, source: 'live-api', text: res.text.trim() };
    }

    const low = message.toLowerCase();
    let reply = '';
    if (low.includes('quiz') || low.includes('test')) {
      reply = `Great idea! Head to **⚡ Tests & AI Quiz** in the top bar. Pick your Class, Subject, Topic, Timer, and Question Count—I’ll auto-grade it, plot your subject-wise chart, and explain any wrong answers right away!`;
    } else if (low.includes('math') || low.includes('algebra') || low.includes('equation')) {
      reply = `**Maths Super-Tip:** Break every problem into 3 steps:\n1. Write what is **Given**\n2. Pick the **Formula**\n3. Solve neatly & **check** by plugging your answer back in!\nWant a quick 5-question Maths test? Open **Tests & AI Quiz**!`;
    } else if (low.includes('science') || low.includes('photo')) {
      reply = `**Science Tip:** Always ask **How?** and **Why?**\nDraw a quick labeled diagram—your brain remembers pictures 3× faster than plain text! Open any Science chapter and click **Explain with AI** for an analogy.`;
    } else if (low.includes('hindi') || low.includes('english') || low.includes('grammar')) {
      reply = `**Language Tip:** Read one short paragraph aloud, circle 3 new words, and use each in a funny sentence! That boosts both reading comprehension and writing marks.`;
    } else {
      reply = `Awesome question! Here’s how I’d tackle **"${message}"**:\n• Start with the main definition in 1 simple sentence.\n• Think of 1 real-life example from home or school.\n• Try a 5-minute **Timed Test** to lock it into memory!\n\n*(Tip: Add a Gemini or OpenAI API key inside **AI Settings** to unlock full live AI chat answers!)*`;
    }
    return { ok: true, source: 'smart-fallback', text: reply };
  }

  window.SMARTSTUDY_AI = {
    getConfig,
    saveConfig,
    checkServerStatus,
    hasLiveKey,
    generateQuestions,
    explainTopic,
    explainWrongAnswer,
    chat
  };
})();
