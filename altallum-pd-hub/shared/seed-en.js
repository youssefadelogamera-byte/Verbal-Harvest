// English text for the default content. seed.js merges it into the courses, paths, groups and
// settings as `…En` fields, so each item carries both languages and the interface picks one.

export const SETTINGS_EN = {
  platformNameEn: 'Irtiqa',
  platformTaglineEn: 'Professional development for Altallum International School',
  ownerNameEn: 'Mr. Youssef Adel',
  ownerTitleEn: 'Head of Training and Professional Development',
  ownerMessageEn:
    'I have gathered the best free, accredited courses from universities and international organisations, and chosen them to suit our work in a Cambridge school. Pick one course this month, apply what you learn in your classroom or office, and tell us what changed.',
  challengeEn: {
    title: 'December challenge: AI in my classroom',
    body: 'Complete one course from "AI in Education" before the end of the month, and write one idea you tried with your students in your reflection journal.',
  },
};

export const GROUPS_EN = {
  teach: { name: 'Teaching skills', hint: 'For every teacher, whatever the subject' },
  subjects: { name: 'Subjects', hint: 'Courses linked to what you teach' },
  admin: { name: 'Leadership and administration', hint: 'For administrators and school leaders' },
};

export const PATHS_EN = {
  'new-cambridge-teacher': {
    title: 'New teacher in a Cambridge school',
    summary: 'The starting point for every teacher who joins us: teaching in English, assessment for learning, active learning and child safeguarding.',
  },
  'ai-classroom': {
    title: 'AI in my classroom',
    summary: 'From zero to thoughtful use: Google and Microsoft tools, the AI Fluency framework, and the ethics of using AI with students.',
  },
  'digital-teacher': {
    title: 'Certified digital teacher',
    summary: 'Collect the key digital credentials for teachers from Google, Microsoft, Apple and Canva, then design complete blended learning.',
  },
  'safe-school': {
    title: 'A safe and happy school',
    summary: 'For everyone in the school: child safeguarding, student mental health, psychological first aid and teacher wellbeing.',
  },
  'inclusive-classroom': {
    title: 'The inclusive classroom',
    summary: 'How to reach every student: disability awareness, autism, learning difficulties and inclusive learning tools.',
  },
  'english-teacher': {
    title: 'Outstanding English teacher',
    summary: 'From the British Council and Cambridge: the Teaching for Success series and teaching English online.',
  },
  'cs-teacher': {
    title: 'Computing and coding teacher',
    summary: "Harvard's CS50 series with its free certificates, from Scratch for young learners to Python and AI.",
  },
  'school-leader': {
    title: 'The school leader',
    summary: 'For heads of department and senior leaders: leading learning, family engagement, emotional intelligence and managing initiatives.',
  },
  'admin-pro': {
    title: 'The professional administrator',
    summary: 'Everyday skills for administrative staff: project management, Excel, cybersecurity, family communication, and admissions.',
  },
};

const AUDIT = 'Free to study in audit mode. The certificate is paid, and you can apply for financial aid.';
const AUDIT_AR_SUBS = 'Free to study in audit mode. The certificate is paid, with financial aid available. Arabic subtitles are available.';
const EDX_AUDIT = 'Free to study in audit mode. The verified certificate is paid on edX.';
const FL_LIMITED = 'Free access for a limited period. The certificate is part of the paid upgrade on FutureLearn.';

// summary, certNote, outcomes for each seed course, by id.
export const COURSES_EN = {
  'google-genai-educators': {
    summary: 'A short, self-paced course Google built with the MIT RAISE initiative. It shows you how to use generative AI to save time on planning, assessment and adapting content.',
    certNote: 'Free certificate of completion from Google when you finish. You can count it as professional development hours.',
    outcomes: ['Write effective prompts to plan lessons and activities', 'Adapt material for students at different levels', 'Use AI responsibly while protecting student data'],
  },
  'anthropic-ai-fluency-k12': {
    summary: 'Introduces the AI Fluency framework and applies it to a teacher’s everyday work: when to use AI, how to describe the task, and how to judge the quality of what it produces.',
    certNote: 'Sign up with an email address only. Free certificate of completion after the final assessment.',
    outcomes: ['Tell what is worth delegating to AI and what is not', 'Design tasks that keep students’ own thinking at the centre', 'Set clear, responsible rules for AI use in class'],
  },
  'ms-ai-educators': {
    summary: 'A Microsoft learning path on the basics of AI in education, and on using Copilot, Microsoft 365 and Minecraft Education in teaching.',
    certNote: 'Free badges and trophies added to your Microsoft Learn profile. The interface is available in Arabic.',
    outcomes: ['Use Microsoft Copilot to prepare lessons', 'Write prompts that serve teaching and learning', 'Judge the quality and reliability of AI output'],
  },
  'commonsense-ai-basics': {
    summary: 'A short course from Common Sense, the digital citizenship organisation: how AI works, its opportunities and risks in class, and how to teach students to use it wisely.',
    certNote: 'Free certificate of completion from Common Sense Education. The same page has other free courses, including ChatGPT Foundations for K–12 Educators with OpenAI.',
    outcomes: ['A plain explanation of how AI works', 'Discuss bias and privacy with students', 'Ready ideas for bringing AI into a lesson'],
  },
  'elements-of-ai': {
    summary: 'One of the best-known free courses for understanding AI without coding. The University of Helsinki launched it, and more than a million people have taken it.',
    certNote: 'Free certificate from the University of Helsinki when you complete part one (Introduction to AI).',
    outcomes: ['Core ideas: machine learning and neural networks', 'What AI can and cannot do', 'The social and ethical impact of AI'],
  },
  'ibm-ai-fundamentals': {
    summary: 'An IBM course on the kinds of AI, its ethics and responsible use of AI tools. It ends with a digital badge employers recognise.',
    certNote: 'Free digital badge verified through Credly after you score 80% or more on the module tests.',
    outcomes: ['Know the types of AI and where they are used', 'Understand the ethical questions around AI', 'Use AI tools responsibly at work'],
  },
  'ai-for-everyone': {
    summary: 'Andrew Ng’s well-known course for non-specialists: how to understand AI and make informed decisions about adopting it in your organisation.',
    certNote: 'Free to study in audit mode. The certificate is paid, and you can apply for financial aid on Coursera.',
    outcomes: ['What AI can realistically do', 'Choose AI projects that suit your organisation', 'Lead a team in the age of AI'],
  },
  'google-educator-l1': {
    summary: 'Google’s official path to mastering Classroom, Docs, Forms and Meet for teaching. It ends with the best-known digital credential for teachers.',
    certNote: 'The training is completely free (Google Workspace for Education Fundamentals). The official certification exam costs about 10 US dollars, and the certificate is valid for 3 years.',
    outcomes: ['Run a virtual class with Google Classroom', 'Build self-marking quizzes with Google Forms', 'Have students collaborate on documents and slides in real time'],
  },
  'ms-educator-center': {
    summary: 'A library of short paths on using Teams, OneNote, Immersive Reader and Microsoft 365 in class and in school administration.',
    certNote: 'All modules are free and award badges and trophies on your Microsoft Learn profile.',
    outcomes: ['Organise classes and assignments in Microsoft Teams', 'Support reading and students with additional needs using inclusive tools', 'Organise administrative work with Microsoft 365'],
  },
  'apple-teacher': {
    summary: 'Apple’s official programme for mastering iPad and Mac in education, with short lessons, ready classroom ideas and motivating badges.',
    certNote: 'A free programme: a badge for each quiz you pass. Earn all the badges to become an Apple Teacher with a certificate and official logo.',
    outcomes: ['Create learning content with audio and video on iPad', 'Use Keynote, Pages and Clips in student projects', 'Ideas for bringing coding in with Swift Playgrounds'],
  },
  'canva-teacher-essentials': {
    summary: 'One hour to learn how to design worksheets, presentations, infographics and collaborative projects with your students on Canva.',
    certNote: 'Free Canva certificate when you finish the seven lessons. Canva for Education is free for teachers.',
    outcomes: ['Design attractive worksheets and slides quickly', 'Run collaborative design projects with students', 'Use Canva’s smart tools to prepare content'],
  },
  'ou-teaching-online': {
    summary: 'A course from The Open University on designing effective online and blended teaching, built on the university’s long experience of distance learning.',
    certNote: 'Free Statement of Participation from The Open University after you enrol and complete the course.',
    outcomes: ['Design interactive online learning activities', 'Choose the right tools for blended learning', 'Keep students engaged and motivated at a distance'],
  },
  'unesco-gtc': {
    summary: 'A curated, reviewed catalogue of UNESCO courses for teachers: distance learning, computational thinking and ICT in education.',
    certNote: 'Everything is free. Some courses award a certificate of completion after a final test, others a certificate of participation.',
    outcomes: ['Basics of distance and blended teaching', 'Bring computational thinking into different subjects', 'Use ICT to improve learning'],
  },
  'get-interactive': {
    summary: 'A University of London course on practical tools that make students active participants: polls, short quizzes, interactive video and online discussion.',
    certNote: 'Free to study in audit mode. The certificate is paid, and you can apply for financial aid.',
    outcomes: ['Match the technology to the lesson goal', 'Design short interactive activities', 'Judge the effect of technology on student learning'],
  },
  'learning-how-to-learn': {
    summary: 'The most popular online course on the science of learning: how the brain learns, spaced repetition, retrieval and beating procrastination. Its ideas carry straight into your classroom.',
    certNote: AUDIT_AR_SUBS,
    outcomes: ['Use retrieval and spaced repetition with students', 'The difference between focused and diffuse thinking', 'Practical strategies against procrastination'],
  },
  'being-a-teacher': {
    summary: 'Part of the Foundations of Teaching for Learning series from the Commonwealth Education Trust. It looks at the teacher’s identity, roles and relationship with students and the community.',
    certNote: AUDIT,
    outcomes: ['Reflect on your own philosophy of teaching', 'Build positive relationships that support learning', 'Understand the teacher’s role in the school community'],
  },
  'teaching-character': {
    summary: 'Links positive psychology to classroom practice: how great teachers build grit, gratitude and self-control in students.',
    certNote: AUDIT,
    outcomes: ['Develop students’ character strengths', 'Run a positive classroom that invites participation', 'Turn values into everyday practice in lessons'],
  },
  'bc-better-teacher': {
    summary: 'From the British Council: how to plan your own professional development through classroom observation, reflection, action research and learning communities.',
    certNote: FL_LIMITED,
    outcomes: ['Pinpoint your development needs', 'Use observation and reflection to improve practice', 'Build a personal professional development plan'],
  },
  'illinois-afl': {
    summary: 'Covers types of assessment with their strengths and weaknesses, formative assessment, and the use of data and learning analytics in digital platforms.',
    certNote: AUDIT,
    outcomes: ['Balance formative and summative assessment', 'Design assessments that give useful feedback', 'Read learning data to make classroom decisions'],
  },
  'ms-ai-special-ed': {
    summary: 'How Microsoft’s AI and inclusive learning tools help students with special educational needs read, write and communicate.',
    certNote: 'Free badges on Microsoft Learn.',
    outcomes: ['Support reading with Immersive Reader', 'Adapt tasks to different student needs', 'Use AI to lighten the load without weakening independence'],
  },
  'disability-awareness': {
    summary: 'From the University of Pittsburgh: full access for students with disabilities through legislation, Universal Design for Learning (UDL) and assistive technology.',
    certNote: AUDIT,
    outcomes: ['Principles of Universal Design for Learning', 'Assistive technology and suitable accommodations', 'Work confidently with students with disabilities'],
  },
  'autism-spectrum': {
    summary: 'A practical course from the University of Colorado for school teachers on the most common conditions in class: ADHD, autism, learning disabilities and concussion.',
    certNote: AUDIT,
    outcomes: ['Recognise each condition’s needs in class', 'Practical classroom adjustments and accommodations', 'Work with families, specialists and the support team'],
  },
  'kaya-safeguarding': {
    summary: 'A short interactive course for everyone who works in a school: what safeguarding is, how to recognise signs of abuse, and how to report it correctly.',
    certNote: 'Completely free, with a digital badge when you score 80% on the quiz. Available in Arabic, French and Spanish. A refresher every two years is recommended.',
    outcomes: ['Recognise forms and signs of abuse', 'Know the right steps for reporting', 'Build a school environment that keeps children safe'],
  },
  'unicef-agora': {
    summary: 'UNICEF’s global learning platform: child safeguarding, early childhood development, inclusive education and education in emergencies, in several languages including Arabic.',
    certNote: 'Completely free. A free account gives you the certificates or badges of the courses that offer them, including Child Safeguarding.',
    outcomes: ['Child safeguarding basics for people who work with children', 'Principles of early childhood development', 'Safe, inclusive learning environments'],
  },
  'ou-children-mental-health': {
    summary: 'Eight sessions from The Open University on children’s mental health: what affects it, warning signs, and the school’s role in support.',
    certNote: 'Free digital badge and Statement of Participation from The Open University after you pass the quizzes in sessions 4 and 8.',
    outcomes: ['Understand what shapes a child’s mental health', 'Notice the signs that call for action', 'Build classroom practices that support wellbeing'],
  },
  'openwho-mhpss': {
    summary: 'The World Health Organization’s course on mental health and psychosocial support, including psychological first aid. Useful for counselling teams and school leaders.',
    certNote: 'Free Record of Achievement from the World Health Organization when you score 80% of the quiz marks.',
    outcomes: ['Principles of psychological first aid', 'Support students and colleagues through hard times', 'Know when and how to refer to a specialist'],
  },
  'yale-wellbeing': {
    summary: 'The most popular course in Yale’s history: what really makes us happy, and how to build habits that improve our wellbeing. Well suited to teachers’ own wellbeing.',
    certNote: AUDIT_AR_SUBS,
    outcomes: ['Correct common misconceptions about happiness', 'Evidence-based daily practices for wellbeing', 'Build healthy habits that resist burnout'],
  },
  'jhu-pfa': {
    summary: 'The RAPID model from Johns Hopkins University for giving people psychological first aid after difficult and emergency events.',
    certNote: AUDIT,
    outcomes: ['Active listening and quick needs assessment', 'Give psychological first aid safely', 'Look after yourself as a helper'],
  },
  'bc-teachingenglish': {
    summary: 'Free self-access training courses from the British Council, built on its Continuing Professional Development Framework and its twelve professional practices.',
    certNote: 'Free certificate of completion after you finish all units. Courses open in rounds during the year; English at B1 or above is recommended.',
    outcomes: ['Plan learner-centred language lessons', 'Manage the class and increase student participation', 'Use technology in teaching English'],
  },
  'bc-tfs-lessons': {
    summary: 'From the British Council’s Teaching for Success series: managing resources and lessons, planning lessons and courses, and identifying your development needs.',
    certNote: 'Free access for a limited period. The certificate is part of the paid upgrade (the British Council sometimes offers a free upgrade).',
    outcomes: ['Plan coherent lessons and courses', 'Manage lesson time and resources', 'Identify your professional development needs'],
  },
  'bc-tfs-learners': {
    summary: 'How students learn a language, and how to take account of individual differences, inclusion and assessment in the English classroom.',
    certNote: FL_LIMITED,
    outcomes: ['Understand the needs of different learners', 'Make the language classroom inclusive', 'Assess learning in varied ways'],
  },
  'bc-tfs-classroom': {
    summary: 'Connecting the language classroom to the world: core life skills, technology and global citizenship in English teaching.',
    certNote: FL_LIMITED,
    outcomes: ['Build life skills into language lessons', 'Use digital technology in class', 'Develop students’ global citizenship'],
  },
  'cam-teaching-english-online': {
    summary: 'Cambridge’s award-winning course for taking your English teaching skills into live online lessons.',
    certNote: FL_LIMITED,
    outcomes: ['Run a live online language lesson', 'Adapt activities for virtual teaching', 'Give effective feedback at a distance'],
  },
  'cam-teach-in-english': {
    summary: 'For maths, science and other subject teachers who teach in English in Cambridge schools: how to support students’ language while you teach the content.',
    certNote: FL_LIMITED,
    outcomes: ['Use clear, precise classroom language', 'Support the academic vocabulary of your subject', 'Design activities that combine content and language'],
  },
  'cam-explore-elt': {
    summary: 'A Cambridge introduction to teaching English as a foreign language: the four skills, lesson planning and modern teaching methods.',
    certNote: FL_LIMITED,
    outcomes: ['Teach the four language skills', 'Plan a complete language lesson', 'Explore development routes in English teaching'],
  },
  edraak: {
    summary: 'An Arabic open learning platform launched by the Queen Rania Foundation, with courses for teachers in educational technology, assessment, training of trainers and teaching skills.',
    certNote: 'A free Arabic platform. Most courses award a certificate of completion; check the terms on each course page.',
    outcomes: ['Teaching courses entirely in Arabic', 'Educational technology and digital assessment', 'Training of trainers (TOT) for lead teachers'],
  },
  rwaq: {
    summary: 'A non-profit Arabic platform offering free academic courses taught by university professors in education, language, personal development and technology.',
    certNote: 'Free courses in Arabic with a certificate of completion (not a government-accredited professional qualification).',
    outcomes: ['Arabic academic content in education and language', 'Personal and professional skills', 'Learn at your own pace and in your own language'],
  },
  'stanford-math-thinking': {
    summary: 'From Stanford University: how mathematicians think, and the move from solving exercises to reasoning and proof. It deepens a teacher’s grasp of what mathematics is.',
    certNote: AUDIT,
    outcomes: ['Analyse mathematical statements precisely', 'Build logical proofs', 'Turn mathematical thinking into deeper classroom questions'],
  },
  'stem-learning': {
    summary: 'Courses from the UK’s National STEM Learning Centre: practical work in the lab, behaviour management and assessment in STEM subjects.',
    certNote: FL_LIMITED,
    outcomes: ['Plan safe, effective practical work', 'Formative assessment in science and maths lessons', 'Connect scientific ideas to everyday life'],
  },
  'uncc-intro-climate': {
    summary: 'The flagship course of UN CC:Learn, with a teachers’ corner of five introductory courses. Suits science and Global Perspectives teachers.',
    certNote: 'The course is free and self-paced. The platform recently announced fees for some certificates; check the current terms before you enrol.',
    outcomes: ['The basics of climate science and its causes', 'Adapting to and mitigating climate change', 'Ideas for teaching sustainability at school'],
  },
  'cs50-scratch': {
    summary: 'Harvard’s gentlest introduction to programming. Ideal for primary teachers and computing teachers who want to teach young learners to think like programmers.',
    certNote: 'Free CS50 certificate from Harvard when you score 70% or more on every assignment and the final project (the verified edX certificate is optional and paid).',
    outcomes: ['Block-based computational thinking', 'Build games and interactive stories', 'Design coding projects for students'],
  },
  cs50x: {
    summary: 'The world’s best-known computer science course: algorithms, data structures, C, Python, SQL and web development.',
    certNote: 'Free CS50 certificate from Harvard when you score 70% or more on every problem set and the final project.',
    outcomes: ['Algorithmic thinking and problem solving', 'Programming in C and Python', 'Basics of databases and web development'],
  },
  'cs50-python': {
    summary: 'Harvard’s hands-on course for learning Python from scratch. Suits computing teachers in middle and secondary school.',
    certNote: 'Free CS50 certificate from Harvard when you score 70% or more on every assignment and the final project.',
    outcomes: ['Functions, conditions and loops', 'Working with files and libraries', 'Writing tests for your programs'],
  },
  'cs50-ai': {
    summary: 'For advanced teachers: search algorithms, probability, machine learning, neural networks and language processing.',
    certNote: 'Free CS50 certificate from Harvard when you complete the projects successfully.',
    outcomes: ['Search and inference algorithms', 'Basics of machine learning and neural networks', 'Build small AI projects'],
  },
  'codeorg-pl': {
    summary: 'Free self-paced training for teaching Code.org’s computer science and AI curricula, from the early grades to secondary.',
    certNote: 'Completely free for teachers. Code.org offers certificates of completion for some self-paced courses; check each course page.',
    outcomes: ['Teach computer science to young learners', 'An introduction to teaching AI (AI 101)', 'Run an effective coding classroom'],
  },
  'raspberrypi-teach': {
    summary: 'Courses from the leading UK foundation for computing education: teaching programming with PRIMM, physical computing and teaching AI.',
    certNote: 'Free to study (audit). The verified edX certificate is optional and paid.',
    outcomes: ['Teach programming with the PRIMM approach', 'Physical computing projects', 'Teach AI concepts to students'],
  },
  'cisco-intro-cyber': {
    summary: 'A short Cisco course on online threats and protecting personal and organisational data. Important for anyone who handles student data.',
    certNote: 'Free course with a Cisco digital badge on completion.',
    outcomes: ['Recognise common threats and attacks', 'Protect your personal data and accounts', 'Safe practices for protecting school data'],
  },
  'moma-art-inquiry': {
    summary: 'From the Museum of Modern Art in New York: how to use works of art in any subject through inquiry-based learning, close looking and open discussion.',
    certNote: AUDIT,
    outcomes: ['Lead an open class discussion about an artwork', 'Use art as a way into social-emotional learning', 'Design inquiry activities in any subject'],
  },
  'yale-everyday-parenting': {
    summary: 'Evidence-based strategies for shaping children’s behaviour with positive reinforcement. Useful for early years teachers and for talking with parents.',
    certNote: AUDIT,
    outcomes: ['Effective positive reinforcement', 'Handle difficult behaviour calmly', 'Practical tips to share with families'],
  },
  'harvard-leaders-of-learning': {
    summary: 'From the Harvard Graduate School of Education: how to shape your own theory of learning and leadership, and how to design a school that learns and grows.',
    certNote: EDX_AUDIT,
    outcomes: ['Analyse different models of learning', 'Link leadership to how the school is organised', 'Build a leadership vision for learning in your school'],
  },
  'harvard-family-engagement': {
    summary: 'From Harvard: the link between family engagement and student outcomes, and how to build a real home–school partnership from early childhood to secondary.',
    certNote: EDX_AUDIT,
    outcomes: ['Understand how family partnership affects learning', 'Design effective family engagement initiatives', 'Communicate with families with confidence and respect'],
  },
  'cwru-ei-leadership': {
    summary: 'Richard Boyatzis’s well-known course: how leaders build inspiring relationships and avoid chronic stress through emotional intelligence and compassion.',
    certNote: AUDIT,
    outcomes: ['Develop emotionally intelligent leadership', 'Coaching with compassion', 'Manage the pressures of leadership'],
  },
  'hp-life': {
    summary: 'Short courses from the HP Foundation in effective leadership, communication, finance, marketing and digital skills. Ideal for administrative staff.',
    certNote: 'More than 30 free courses with free certificates of completion, in Arabic, English and other languages.',
    outcomes: ['Effective leadership and managing change', 'Professional communication and customer service', 'Basics of finance and planning'],
  },
  'pmi-kickoff': {
    summary: 'Under an hour from the Project Management Institute: how to plan, deliver and follow up any school initiative with simple tools.',
    certNote: 'Free, shareable digital badge from PMI, with no exam and no expiry date.',
    outcomes: ['Define a project’s scope and goals', 'Set a timeline and track it', 'Ready tools for managing school initiatives'],
  },
  'google-pm-foundations': {
    summary: 'The first course of Google’s Project Management Professional Certificate: the project life cycle, methodologies and the project manager’s role.',
    certNote: AUDIT,
    outcomes: ['Stages of the project life cycle', 'Waterfall compared with Agile', 'Core skills of a project manager'],
  },
  'excel-essentials': {
    summary: 'A solid grounding in Excel for administrative staff and department coordinators: formulas, formatting, charts, and organising student data and grades.',
    certNote: AUDIT,
    outcomes: ['Core formulas and functions', 'Organise and format data', 'Charts for school reports'],
  },
  'hubspot-inbound': {
    summary: 'For admissions, registration and marketing teams: how to attract parents with useful content and build trust that leads to enrolment.',
    certNote: 'Free HubSpot certificate, valid for two years.',
    outcomes: ['Map the parent journey from interest to enrolment', 'Write engaging content for the school', 'Measure the results of admissions campaigns'],
  },
  'cam-gs-afl': {
    summary: 'An official interactive module from Cambridge International explaining assessment for learning as Cambridge expects it in its schools, with classroom examples and videos.',
    certNote: 'A free official interactive resource from Cambridge with no certificate. Record it here so its hours count towards your professional development.',
    outcomes: ['Share learning intentions and success criteria', 'Effective questioning and feedback', 'Self-assessment and peer assessment'],
  },
  'cam-brief-active-learning': {
    summary: 'An official brief on Cambridge’s view of active learning, the research evidence behind it, and questions that help a school review its practice.',
    certNote: 'A free official PDF from Cambridge with no certificate.',
    outcomes: ['Cambridge’s definition of active learning', 'Classroom practices that make students think', 'Questions for reviewing practice across a department'],
  },
  'cam-metacognition': {
    summary: 'How students plan, monitor and evaluate their own learning, one of the Cambridge learner attributes.',
    certNote: 'Free official PDFs from Cambridge with no certificate.',
    outcomes: ['Teach students to plan, monitor and self-evaluate', 'Model thinking aloud', 'Activities that build independent learners'],
  },
  nrich: {
    summary: 'Thousands of rich problems and activities, and articles on teaching maths through inquiry and problem solving, from primary to secondary.',
    certNote: 'A free resource from the University of Cambridge with no certificate.',
    outcomes: ['Open-ended maths tasks for every level', 'Teach problem solving and reasoning', 'Ideas for stretching able students'],
  },
  'cam-pd-official': {
    summary: 'Cambridge’s official training portal: curriculum introduction courses, active learning and assessment for learning workshops, and Professional Development Qualifications (PDQ).',
    certNote: 'Official training (introductory, extension and PDQ). You usually register through your school’s Cambridge coordinator, and some courses have fees.',
    outcomes: ['Courses for your subject’s syllabus', 'PDQs in teaching and leadership', 'The current schedule of Cambridge workshops'],
  },
  'cam-english-teaching': {
    summary: 'Cambridge resources for English teachers: the teacher development framework, ready activities, free webinars and preparation for Cambridge exams.',
    certNote: 'Free resources and webinars from Cambridge. Some live webinars award a certificate of attendance.',
    outcomes: ['The Cambridge English Teaching Framework', 'Ready classroom activities', 'Preparing students for Cambridge English exams'],
  },
};
