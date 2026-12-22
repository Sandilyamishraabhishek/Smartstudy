/* ============================================================================
   SmartStudy Curriculum Data — Classes 6 to 12 & 12+ Onwards
   Subjects: Hindi, English, Maths, Science, Social Science (+ Computer Science)
   ============================================================================ */

(function () {
  const SUBJECT_META = {
    hindi: {
      id: 'hindi',
      name: 'Hindi',
      native: 'हिन्दी',
      desc: 'Stories, poetry, vyakaran & expressive writing',
      main: '#f97316',
      dark: '#c2410c',
      soft: '#ffedd5',
      emoji: 'अ',
      icon: 'feather'
    },
    english: {
      id: 'english',
      name: 'English',
      native: 'English',
      desc: 'Reading adventures, grammar, prose & poems',
      main: '#0ea5e9',
      dark: '#0369a1',
      soft: '#e0f2fe',
      emoji: 'Aa',
      icon: 'book'
    },
    maths: {
      id: 'maths',
      name: 'Maths',
      native: 'गणित',
      desc: 'Numbers, algebra, geometry & logic puzzles',
      main: '#8b5cf6',
      dark: '#6d28d9',
      soft: '#f3e8ff',
      emoji: '∑',
      icon: 'calc'
    },
    science: {
      id: 'science',
      name: 'Science',
      native: 'विज्ञान',
      desc: 'Experiments, nature, physics, chemistry & bio',
      main: '#10b981',
      dark: '#047857',
      soft: '#d1fae5',
      emoji: '⚗',
      icon: 'flask'
    },
    social: {
      id: 'social',
      name: 'Social Science',
      native: 'सामाजिक विज्ञान',
      desc: 'History, geography, civics & economics',
      main: '#f43f5e',
      dark: '#be123c',
      soft: '#ffe4e6',
      emoji: '🌍',
      icon: 'globe'
    },
    computer: {
      id: 'computer',
      name: 'Computer Science',
      native: 'Coding & AI',
      desc: 'Python, web basics, logic & digital skills',
      main: '#06b6d4',
      dark: '#0e7490',
      soft: '#cffafe',
      emoji: '</>',
      icon: 'code'
    }
  };

  const CLASSES_DATA = [
    {
      id: '6',
      label: 'Class 6',
      short: '6',
      tag: 'Middle School',
      tagline: 'Curiosity sparks! Explore foundations with fun stories & labs.',
      main: '#10b981',
      dark: '#059669',
      soft: '#d1fae5',
      shadow: 'rgba(16, 185, 129, 0.25)',
      subjects: ['hindi', 'english', 'maths', 'science', 'social']
    },
    {
      id: '7',
      label: 'Class 7',
      short: '7',
      tag: 'Middle School',
      tagline: 'Level up your ideas with experiments, maps & puzzles.',
      main: '#0ea5e9',
      dark: '#0284c7',
      soft: '#e0f2fe',
      shadow: 'rgba(14, 165, 233, 0.25)',
      subjects: ['hindi', 'english', 'maths', 'science', 'social']
    },
    {
      id: '8',
      label: 'Class 8',
      short: '8',
      tag: 'Junior Scholar',
      tagline: 'Master core concepts and build super-sharp thinking.',
      main: '#f59e0b',
      dark: '#d97706',
      soft: '#fef3c7',
      shadow: 'rgba(245, 158, 11, 0.28)',
      subjects: ['hindi', 'english', 'maths', 'science', 'social']
    },
    {
      id: '9',
      label: 'Class 9',
      short: '9',
      tag: 'High School',
      tagline: 'Step into deeper concepts across sciences, maths & literature.',
      main: '#8b5cf6',
      dark: '#7c3aed',
      soft: '#f3e8ff',
      shadow: 'rgba(139, 92, 246, 0.26)',
      subjects: ['hindi', 'english', 'maths', 'science', 'social']
    },
    {
      id: '10',
      label: 'Class 10',
      short: '10',
      tag: 'Board Ready',
      tagline: 'Ace your board exams with crisp notes, flashcards & quizzes.',
      main: '#f43f5e',
      dark: '#e11d48',
      soft: '#ffe4e6',
      shadow: 'rgba(244, 63, 94, 0.26)',
      subjects: ['hindi', 'english', 'maths', 'science', 'social']
    },
    {
      id: '11',
      label: 'Class 11',
      short: '11',
      tag: 'Senior Secondary',
      tagline: 'Strong concepts + coding track for your dream stream.',
      main: '#6366f1',
      dark: '#4f46e5',
      soft: '#e0e7ff',
      shadow: 'rgba(99, 102, 241, 0.26)',
      subjects: ['hindi', 'english', 'maths', 'science', 'social', 'computer']
    },
    {
      id: '12',
      label: 'Class 12',
      short: '12',
      tag: 'Final Boards',
      tagline: 'Exam mastery, deep revision & future-ready skills.',
      main: '#f97316',
      dark: '#ea580c',
      soft: '#ffedd5',
      shadow: 'rgba(249, 115, 22, 0.26)',
      subjects: ['hindi', 'english', 'maths', 'science', 'social', 'computer']
    },
    {
      id: '12plus',
      label: '12+ Onwards',
      short: '12+',
      tag: 'Skill Lab & Prep',
      tagline: 'College readiness, competitive prep, coding & communication.',
      main: '#06b6d4',
      dark: '#0891b2',
      soft: '#cffafe',
      shadow: 'rgba(6, 182, 212, 0.26)',
      subjects: ['hindi', 'english', 'maths', 'science', 'social', 'computer']
    }
  ];

  // Rich chapter titles per Class x Subject (real NCERT-inspired & kid-friendly!)
  const CHAPTER_TITLES = {
    '6': {
      hindi: [
        'वह चिड़िया जो (Vah Chidiya Jo)',
        'बचपन (Bachpan)',
        'नादान दोस्त (Nadaan Dost)',
        'चाँद से थोड़ी सी गप्पें',
        'अक्षरों का महत्व',
        'पार नज़र के (Paar Nazar Ke)',
        'संज्ञा और सर्वनाम (Vyakaran)',
        'विशेषण और क्रिया (Grammar Fun)'
      ],
      english: [
        'Who Did Patrick’s Homework?',
        'How the Dog Found Himself a Master',
        'Taro’s Reward',
        'An Indian-American Woman in Space',
        'A Different Kind of School',
        'Fair Play',
        'Parts of Speech Adventure',
        'Tenses Made Simple'
      ],
      maths: [
        'Knowing Our Numbers',
        'Whole Numbers',
        'Playing with Numbers',
        'Basic Geometrical Ideas',
        'Understanding Elementary Shapes',
        'Integers',
        'Fractions & Decimals',
        'Perimeter and Area'
      ],
      science: [
        'Components of Food',
        'Sorting Materials into Groups',
        'Separation of Substances',
        'Getting to Know Plants',
        'Body Movements',
        'Motion & Measurement of Distances',
        'Light, Shadows and Reflections',
        'Electricity and Circuits'
      ],
      social: [
        'What, Where, How and When?',
        'From Hunting-Gathering to Growing Food',
        'The Earth in the Solar System',
        'Globe: Latitudes and Longitudes',
        'Motions of the Earth',
        'Understanding Diversity',
        'What is Government?',
        'Panchayati Raj'
      ]
    },
    '7': {
      hindi: [
        'हम पंछी उन्मुक्त गगन के',
        'दादी माँ (Dadi Maa)',
        'हिमालय की बेटियाँ',
        'कठपुतली (Kathputli)',
        'मिठाईवाला (Mithaiwala)',
        'रक्त और हमारा शरीर',
        'उपसर्ग और प्रत्यय (Vyakaran)',
        'मुहावरे और लोकोक्तियाँ'
      ],
      english: [
        'Three Questions',
        'A Gift of Chappals',
        'Gopal and the Hilsa Fish',
        'The Ashes That Made Trees Bloom',
        'Quality',
        'Expert Detectives',
        'Active & Passive Voice Basics',
        'Creative Story Writing'
      ],
      maths: [
        'Integers & Properties',
        'Fractions and Decimals',
        'Data Handling',
        'Simple Equations',
        'Lines and Angles',
        'The Triangle and Its Properties',
        'Comparing Quantities',
        'Perimeter, Area & Symmetry'
      ],
      science: [
        'Nutrition in Plants',
        'Nutrition in Animals',
        'Heat & Temperature',
        'Acids, Bases and Salts',
        'Physical and Chemical Changes',
        'Respiration in Organisms',
        'Transportation in Animals & Plants',
        'Light & Electric Current'
      ],
      social: [
        'Tracing Changes Through a Thousand Years',
        'Kings and Kingdoms',
        'The Delhi Sultans',
        'Our Environment',
        'Inside Our Earth',
        'Air & Weather Patterns',
        'On Equality',
        'How the State Government Works'
      ]
    },
    '8': {
      hindi: [
        'ध्वनि (Dhwani)',
        'लाख की चूड़ियाँ',
        'बस की यात्रा',
        'दीवानों की हस्ती',
        'चिट्ठियों की अनूठी दुनिया',
        'भगवान के डाकिए',
        'संधि और समास (Vyakaran)',
        'वाक्य रचना और अलंकार'
      ],
      english: [
        'The Best Christmas Present',
        'The Tsunami',
        'Glimpses of the Past',
        'Bepin Choudhury’s Lapse of Memory',
        'The Summit Within',
        'A Short Monsoon Diary',
        'Reported Speech Quest',
        'Formal Letter & Notice Writing'
      ],
      maths: [
        'Rational Numbers',
        'Linear Equations in One Variable',
        'Understanding Quadrilaterals',
        'Squares and Square Roots',
        'Cubes and Cube Roots',
        'Algebraic Expressions & Identities',
        'Mensuration',
        'Exponents and Powers'
      ],
      science: [
        'Crop Production and Management',
        'Microorganisms: Friend and Foe',
        'Coal and Petroleum',
        'Combustion and Flame',
        'Conservation of Plants and Animals',
        'Force and Pressure',
        'Friction & Sound',
        'Light & Chemical Effects of Current'
      ],
      social: [
        'How, When and Where',
        'From Trade to Territory',
        'When People Rebel (1857)',
        'Resources & Sustainable Use',
        'Agriculture & Major Crops',
        'Industries Around Us',
        'The Indian Constitution',
        'Judiciary & Social Justice'
      ]
    },
    '9': {
      hindi: [
        'दो बैलों की कथा',
        'ल्हासा की ओर',
        'उपभोक्तावाद की संस्कृति',
        'साँवले सपनों की याद',
        'कबीर की साखियाँ एवं सबद',
        'वाख और सवैये',
        'उपसर्ग, प्रत्यय एवं समास',
        'अलंकार और संवाद लेखन'
      ],
      english: [
        'The Fun They Had',
        'The Sound of Music',
        'The Little Girl',
        'A Truly Beautiful Mind',
        'The Road Not Taken',
        'Rain on the Roof',
        'Determiners & Modals',
        'Analytical Paragraph Writing'
      ],
      maths: [
        'Number Systems',
        'Polynomials',
        'Coordinate Geometry',
        'Linear Equations in Two Variables',
        'Lines, Angles & Triangles',
        'Quadrilaterals & Circles',
        'Heron’s Formula',
        'Surface Areas and Volumes'
      ],
      science: [
        'Matter in Our Surroundings',
        'Atoms and Molecules',
        'Structure of the Atom',
        'The Fundamental Unit of Life (Cell)',
        'Tissues',
        'Motion & Force Laws',
        'Gravitation & Floatation',
        'Work, Energy and Sound'
      ],
      social: [
        'The French Revolution',
        'Socialism in Europe',
        'India: Size and Location',
        'Physical Features of India',
        'Drainage Systems & Climate',
        'What is Democracy? Why Democracy?',
        'Constitutional Design',
        'People as Resource'
      ]
    },
    '10': {
      hindi: [
        'नेताजी का चश्मा',
        'बालगोबिन भगत',
        'लखनवी अंदाज़',
        'सूरदास के पद',
        'राम-लक्ष्मण-परशुराम संवाद',
        'उत्साह और अट नहीं रही है',
        'रचना के आधार पर वाक्य भेद',
        'रस, वाच्य और अनुच्छेद लेखन'
      ],
      english: [
        'A Letter to God',
        'Nelson Mandela: Long Walk to Freedom',
        'Two Stories about Flying',
        'From the Diary of Anne Frank',
        'Glimpses of India',
        'Dust of Snow & Fire and Ice',
        'Integrated Grammar Drills',
        'Board Exam Writing Mastery'
      ],
      maths: [
        'Real Numbers',
        'Polynomials',
        'Pair of Linear Equations',
        'Quadratic Equations',
        'Arithmetic Progressions',
        'Triangles & Coordinate Geometry',
        'Introduction to Trigonometry',
        'Statistics & Probability'
      ],
      science: [
        'Chemical Reactions & Equations',
        'Acids, Bases and Salts',
        'Metals and Non-Metals',
        'Carbon and its Compounds',
        'Life Processes',
        'Control and Coordination',
        'Light: Reflection & Refraction',
        'Electricity & Magnetic Effects'
      ],
      social: [
        'The Rise of Nationalism in Europe',
        'Nationalism in India',
        'Resources and Development',
        'Agriculture & Manufacturing',
        'Power Sharing & Federalism',
        'Political Parties',
        'Development & Sectors of Economy',
        'Money and Credit'
      ]
    },
    '11': {
      hindi: [
        'नमक का दारोगा',
        'मियाँ नसीरुद्दीन',
        'अप्पू के साथ ढाई साल',
        'कबीर के पद',
        'मीरा के पद',
        'वे आँखें',
        'अभिव्यक्ति और माध्यम',
        'पत्रकारिता और फीचर लेखन'
      ],
      english: [
        'The Portrait of a Lady',
        'We’re Not Afraid to Die',
        'Discovering Tut: the Saga Continues',
        'A Photograph & Laburnum Top',
        'The Voice of the Rain',
        'Note Making & Summarizing',
        'Debate & Speech Writing',
        'Clauses & Transformation'
      ],
      maths: [
        'Sets, Relations and Functions',
        'Trigonometric Functions',
        'Complex Numbers',
        'Linear Inequalities',
        'Permutations & Combinations',
        'Binomial Theorem',
        'Straight Lines & Conic Sections',
        'Limits and Derivatives'
      ],
      science: [
        'Units, Measurements & Kinematics',
        'Laws of Motion & Energy',
        'Thermodynamics & Equilibrium',
        'Structure of Atom & Bonding',
        'The Living World & Cell Cycle',
        'Plant Physiology Essentials'
      ],
      social: [
        'Indian Constitution at Work',
        'Rights & Election System',
        'Introduction to Microeconomics',
        'Consumer Equilibrium & Demand',
        'Writing and City Life',
        'Physical Geography Fundamentals'
      ],
      computer: [
        'Computer Systems Overview',
        'Getting Started with Python',
        'Data Types & Operators',
        'Loops & Flow of Control',
        'Lists, Tuples & Dictionaries',
        'Cyber Safety & Digital Ethics'
      ]
    },
    '12': {
      hindi: [
        'आत्मपरिचय एवं एक गीत',
        'पतंग (Alok Dhanwa)',
        'कविता के बहाने',
        'भक्तिन (Mahadevi Verma)',
        'बाज़ार दर्शन',
        'काले मेघा पानी दे',
        'विभिन्न माध्यमों के लिए लेखन',
        'काव्य-सौंदर्य एवं निबंध लेखन'
      ],
      english: [
        'The Last Lesson',
        'Lost Spring',
        'Deep Water',
        'The Rattrap',
        'My Mother at Sixty-Six',
        'Keeping Quiet & A Thing of Beauty',
        'Invitations & Job Applications',
        'Report & Article Writing'
      ],
      maths: [
        'Relations and Functions',
        'Matrices & Determinants',
        'Continuity & Differentiability',
        'Applications of Derivatives',
        'Integrals & Applications',
        'Differential Equations',
        'Vector Algebra & 3D Geometry',
        'Probability Distributions'
      ],
      science: [
        'Electrostatics & Current Electricity',
        'Magnetism, EMI & Alternating Current',
        'Ray & Wave Optics',
        'Solutions & Electrochemistry',
        'Biomolecules & Polymers',
        'Genetics, Evolution & Biotechnology'
      ],
      social: [
        'Harappan Civilization & Early States',
        'Mahatma Gandhi & Nationalist Movement',
        'Contemporary World Politics',
        'Challenges of Nation Building',
        'National Income & Macroeconomics',
        'Money, Banking & Government Budget'
      ],
      computer: [
        'Python Functions & Modules',
        'File Handling in Python',
        'Data Structures: Stacks & Queues',
        'Computer Networks Basics',
        'Relational Databases & SQL',
        'Project Lab: Real App Building'
      ]
    },
    '12plus': {
      hindi: [
        'प्रभावी हिन्दी संवाद कला',
        'प्रतियोगी परीक्षा हिन्दी व्याकरण',
        'अनुवाद और कार्यालयी लेखन',
        'भारतीय साहित्य का परिचय',
        'साक्षात्कार एवं प्रस्तुतीकरण'
      ],
      english: [
        'Fluent Spoken Communication',
        'Academic Essay & Research Writing',
        'Reading Comprehension Mastery',
        'Vocabulary & Idioms for Exams',
        'Resume & Interview Confidence'
      ],
      maths: [
        'Quantitative Aptitude Sprint',
        'Logical Reasoning & Puzzles',
        'Data Interpretation Charts',
        'Statistics for Data Science',
        'Financial Math & Investing Basics'
      ],
      science: [
        'Everyday Physics & Engineering',
        'Climate Science & Green Energy',
        'Space Exploration & Rockets',
        'Human Health & Nutrition Science',
        'Scientific Thinking & Method'
      ],
      social: [
        'Indian Polity & Constitution Lab',
        'Global Affairs & Current Events',
        'Personal Finance & Economics',
        'Geography & Climate Mapping',
        'Digital Citizenship & Leadership'
      ],
      computer: [
        'Web Development: HTML, CSS & JS',
        'Intro to Artificial Intelligence',
        'SQL & Data Analytics Basics',
        'Problem Solving & Algorithms',
        'Cybersecurity Essentials',
        'Portfolio Project Showcase'
      ]
    }
  };

  const FUN_FACTS = {
    hindi: 'Hindi is written in the Devanagari script, which is phonetic — almost every letter sounds just the way it is written!',
    english: 'The word "alphabet" comes from the first two letters of the Greek alphabet: Alpha and Beta!',
    maths: 'Zero was invented in ancient India by brilliant mathematicians like Brahmagupta and Aryabhata!',
    science: 'A single bolt of lightning can heat the air around it to five times hotter than the surface of the Sun!',
    social: 'Earth is the only known planet with liquid oceans, drifting continents, and a colorful living biosphere!',
    computer: 'The very first computer programmer in history was Ada Lovelace, who wrote an algorithm in the 1840s!'
  };

  function makeChapterDetails(classId, subjectId, index, title) {
    const subj = SUBJECT_META[subjectId];
    const diffOptions = ['Easy', 'Medium', 'Challenge'];
    const difficulty = index < 3 ? 'Easy' : index < 6 ? 'Medium' : 'Challenge';
    const duration = 12 + ((index * 5) % 18);
    const xp = difficulty === 'Easy' ? 40 : difficulty === 'Medium' ? 60 : 80;
    const classLabel = classId === '12plus' ? '12+ Onwards' : `Class ${classId}`;

    const summary = `Explore "${title}" in ${classLabel} ${subj.name} with bite-sized notes, key concepts, flip flashcards, and a quick interactive quiz!`;

    const concepts = [
      {
        heading: 'Core Idea',
        text: `Understand the main theme and foundational concepts behind ${title} using simple real-life examples.`
      },
      {
        heading: 'Key Takeaways',
        text: `Remember the essential terms, formulas, rules, or story highlights that make ${subj.name} easy and fun.`
      },
      {
        heading: 'Quick Practice',
        text: `Test yourself with short recall questions and apply "${title}" to everyday challenges.`
      },
      {
        heading: 'Exam Booster',
        text: `Focus on clarity, neat steps, and structured answers to score top stars in ${classLabel}.`
      }
    ];

    const flashcards = [
      {
        front: `What is the main focus of "${title}"?`,
        back: `It builds your ${subj.name} skills in ${classLabel} through clear concepts, examples, and active practice.`
      },
      {
        front: `Best way to remember ${title}?`,
        back: `Summarize the topic in 3 bullet points, teach it aloud to a friend, and take the Quick Quiz!`
      },
      {
        front: `XP & Difficulty Check`,
        back: `This chapter is rated "${difficulty}" and awards ${xp} XP when you complete it!`
      }
    ];

    // Subject-flavored interactive quiz questions (3 per chapter)
    const quiz = buildQuiz(subjectId, title, classLabel);

    return {
      id: `${classId}-${subjectId}-${index + 1}`,
      classId,
      subjectId,
      number: index + 1,
      title,
      summary,
      duration,
      difficulty,
      xp,
      published: true,
      concepts,
      funFact: FUN_FACTS[subjectId] || FUN_FACTS.science,
      flashcards,
      quiz
    };
  }

  function buildQuiz(subjectId, title, classLabel) {
    const bank = {
      hindi: [
        {
          q: `पाठ "${title}" को बेहतर ढंग से समझने का सबसे अच्छा तरीका क्या है?`,
          options: [
            'मुख्य विचार और कठिन शब्दों का अर्थ समझकर पढ़ना',
            'बिना समझे केवल एक बार देख लेना',
            'अभ्यास प्रश्न छोड़ देना',
            'शीर्षक को अनदेखा करना'
          ],
          answer: 0,
          explain: 'मुख्य भाव और शब्दार्थ समझने से भाषा पर पकड़ मजबूत होती है और उत्तर लिखना आसान हो जाता है।'
        },
        {
          q: 'हिन्दी भाषा किस लिपि में लिखी जाती है?',
          options: ['रोमन', 'देवनागरी', 'गुरुमुखी', 'बंगाली'],
          answer: 1,
          explain: 'हिन्दी देवनागरी लिपि में बाएँ से दाएँ लिखी जाती है।'
        },
        {
          q: `${classLabel} की तैयारी में व्याकरण और पाठ अभ्यास से क्या लाभ होता है?`,
          options: ['लिखने की गति कम होती है', 'स्पष्ट अभिव्यक्ति और अच्छे अंक मिलते हैं', 'पढ़ाई कठिन लगती है', 'कोई लाभ नहीं'],
          answer: 1,
          explain: 'नियमित अभ्यास से शुद्ध लेखन, सुंदर शब्दावली और आत्मविश्वास बढ़ता है।'
        }
      ],
      english: [
        {
          q: `What is the smartest first step when studying "${title}"?`,
          options: [
            'Read for the main idea and note new vocabulary',
            'Skip the introduction and summary',
            'Only memorize the page number',
            'Ignore grammar clues'
          ],
          answer: 0,
          explain: 'Catching the central idea and new words helps you understand the whole lesson effortlessly!'
        },
        {
          q: 'Which of these helps make your writing clearer and more exciting?',
          options: ['Short unclear fragments', 'Strong verbs and proper punctuation', 'Repeating one word everywhere', 'No paragraphs'],
          answer: 1,
          explain: 'Strong verbs and neat punctuation bring your stories and answers to life!'
        },
        {
          q: `After completing "${title}" in ${classLabel}, how can you lock in what you learned?`,
          options: ['Flip the flashcards and summarize aloud', 'Close the notebook right away', 'Never revise again', 'Guess blindly'],
          answer: 0,
          explain: 'Active recall using flashcards strengthens memory way faster than passive reading.'
        }
      ],
      maths: [
        {
          q: `What is the golden rule for solving problems in "${title}"?`,
          options: [
            'Write down given info and solve step by step',
            'Jump straight to a random guess',
            'Skip checking the units or signs',
            'Forget the formula'
          ],
          answer: 0,
          explain: 'Step-by-step solving prevents silly sign mistakes and helps you earn full marks!'
        },
        {
          q: 'Quick warm-up: What is 12 × 8 − 6?',
          options: ['84', '90', '96', '102'],
          answer: 1,
          explain: '12 × 8 = 96, and 96 − 6 = 90. Great mental math!'
        },
        {
          q: 'Why is checking your final answer always a superpower in Maths?',
          options: [
            'It wastes time',
            'It helps catch small calculation slips instantly',
            'It changes the question',
            'It is never allowed'
          ],
          answer: 1,
          explain: 'Plugging your answer back in confirms it really fits the question!'
        }
      ],
      science: [
        {
          q: `In Science, how do we test an idea from "${title}"?`,
          options: [
            'By observing carefully and doing experiments',
            'By guessing without evidence',
            'By ignoring data',
            'By copying without thinking'
          ],
          answer: 0,
          explain: 'Observation, questioning, and fair experiments are the heart of the scientific method!'
        },
        {
          q: 'Which planet in our Solar System is known as the "Red Planet"?',
          options: ['Venus', 'Mars', 'Jupiter', 'Neptune'],
          answer: 1,
          explain: 'Mars looks reddish because its soil is rich in iron oxide (rust)!'
        },
        {
          q: `Why should you draw neat labelled diagrams in ${classLabel} Science?`,
          options: [
            'They make concepts super easy to visualize and remember',
            'They hide the answer',
            'Only artists use them',
            'They confuse readers'
          ],
          answer: 0,
          explain: 'Visual diagrams help both your brain and your teacher see every part clearly.'
        }
      ],
      social: [
        {
          q: `When learning "${title}" in Social Science, what connects events together?`,
          options: [
            'Cause, effect, place, and people',
            'Random dates with no story',
            'Only memorizing map borders',
            'Skipping timelines'
          ],
          answer: 0,
          explain: 'Thinking about "Why did it happen?" and "Where?" turns facts into a fascinating story.'
        },
        {
          q: 'Which imaginary line divides Earth into the Northern and Southern Hemispheres?',
          options: ['Prime Meridian', 'Equator', 'Tropic of Cancer', 'Arctic Circle'],
          answer: 1,
          explain: 'The Equator (0° latitude) circles the middle of Earth evenly.'
        },
        {
          q: 'How does studying Civics and History help us today?',
          options: [
            'It builds informed, thoughtful, and responsible citizens',
            'It only talks about old caves',
            'It has no link to modern life',
            'It replaces reading maps'
          ],
          answer: 0,
          explain: 'Understanding rights, diversity, and the past helps us shape a better future!'
        }
      ],
      computer: [
        {
          q: `What is the best habit when coding or practicing "${title}"?`,
          options: [
            'Break big problems into small clear steps',
            'Write everything without testing',
            'Ignore error messages',
            'Delete your project on the first bug'
          ],
          answer: 0,
          explain: 'Decomposition—breaking a task into small steps—is how every great programmer thinks!'
        },
        {
          q: 'What does a "bug" mean in computer programming?',
          options: ['An insect inside the keyboard', 'An error or unexpected behavior in code', 'A new color theme', 'A faster laptop'],
          answer: 1,
          explain: 'Debugging is the fun detective work of finding and fixing errors in your code.'
        },
        {
          q: 'Which rule keeps you safe online?',
          options: [
            'Share passwords with everyone',
            'Use strong unique passwords and think before clicking links',
            'Click every pop-up prize',
            'Disable all privacy settings'
          ],
          answer: 1,
          explain: 'Smart digital citizens guard their passwords and stay alert online!'
        }
      ]
    };
    return bank[subjectId] || bank.science;
  }

  function buildInitialChapters() {
    const list = [];
    CLASSES_DATA.forEach((cls) => {
      cls.subjects.forEach((subjectId) => {
        const titles = (CHAPTER_TITLES[cls.id] && CHAPTER_TITLES[cls.id][subjectId]) || [];
        titles.forEach((t, idx) => {
          list.push(makeChapterDetails(cls.id, subjectId, idx, t));
        });
      });
    });
    return list;
  }

  window.SMARTSTUDY_DATA = {
    SUBJECT_META,
    CLASSES_DATA,
    buildInitialChapters,
    makeChapterDetails
  };
})();
