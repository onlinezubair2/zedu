// Zedu School and College demonstration dataset (fictional).
//
// Every record created from this module carries `demo: true` and
// `demoManifestId: DEMO_MANIFEST_ID`. The ids are deterministic so the seeder
// can be re-run safely. No credentials, real contact details or board
// registrations are stored here.
//
// The original 50-MCQ worked examination is NOT defined here; it is read from
// `worked-exam-source.json` / `worked-exam-verified-reads.json`, which were
// produced by the real scan pipeline. See docs/DEMO_SCHOOL_DATA.md.

export const DEMO_MANIFEST_ID = 'DEMO-ZEDU-001';
export const DEMO_INSTITUTION_ID = 'DEMO-ZEDU-001';
export const DEMO_ACADEMIC_SESSION = '2026-27';
export const DEMO_PROVENANCE = 'demonstration_data';
export const DEMO_LOGO_PATH = '/assets/zedu-school-monogram.svg';

export const INSTITUTION = {
  id: DEMO_INSTITUTION_ID,
  name: 'Zedu School and College',
  type: 'School and College',
  countryCode: 'PK',
  countryLabel: 'Pakistan',
  province: 'Khyber Pakhtunkhwa',
  city: 'Peshawar',
  address: 'University Road, Peshawar (fictional demo address)',
  academicSession: DEMO_ACADEMIC_SESSION,
  status: 'active',
  active: true,
  verificationStatus: 'unverified',
  provenance: DEMO_PROVENANCE,
  contact: {
    phone: '0000-0000000 (demonstration only)',
    email: 'demo@zedu.example',
    website: 'https://zedu.example',
  },
  logo: DEMO_LOGO_PATH,
  externalIdentifiers: { institutionId: DEMO_INSTITUTION_ID },
  demo: true,
  demoManifestId: DEMO_MANIFEST_ID,
};

// The legacy `teacher` row is `teacher-primary`; staff member ZSC-T001 maps to
// that stable identity so existing application code keeps working.
export const STAFF = [
  {
    staffId: 'ZSC-T001', userId: 'teacher-primary', displayName: 'Dr. Hamid Khan',
    designation: 'Principal', role: 'principal', subjectIds: [], classIds: [],
  },
  {
    staffId: 'ZSC-T002', userId: 'ZSC-T002', displayName: 'Mr. Salman Ahmad',
    designation: 'Vice Principal', role: 'hod', subjectIds: ['ZSC-SSC-MATH'], classIds: [],
  },
  {
    staffId: 'ZSC-T003', userId: 'ZSC-T003', displayName: 'Ms. Ayesha Rahman',
    designation: 'HOD – Science', role: 'hod', subjectIds: ['ZSC-SSC-BIO', 'ZSC-SSC-CS'], classIds: [],
  },
  {
    staffId: 'ZSC-T004', userId: 'ZSC-T004', displayName: 'Mr. Bilal Hussain',
    designation: 'Mathematics Teacher', role: 'teacher', subjectIds: ['ZSC-SSC-MATH'], classIds: ['ZSC-09-A', 'ZSC-10-A'],
  },
  {
    staffId: 'ZSC-T005', userId: 'ZSC-T005', displayName: 'Mr. Usman Ali',
    designation: 'Physics Teacher', role: 'teacher', subjectIds: ['ZSC-SSC-PHY'], classIds: ['ZSC-09-A', 'ZSC-10-A'],
  },
  {
    staffId: 'ZSC-T006', userId: 'ZSC-T006', displayName: 'Ms. Sana Iqbal',
    designation: 'Chemistry Teacher', role: 'teacher', subjectIds: ['ZSC-SSC-CHM'], classIds: ['ZSC-09-A', 'ZSC-10-A'],
  },
  {
    staffId: 'ZSC-T007', userId: 'ZSC-T007', displayName: 'Ms. Hira Shah',
    designation: 'Biology Teacher', role: 'teacher', subjectIds: ['ZSC-SSC-BIO'], classIds: ['ZSC-09-A', 'ZSC-10-A'],
  },
  {
    staffId: 'ZSC-T008', userId: 'ZSC-T008', displayName: 'Mr. Fahad Khan',
    designation: 'English Teacher', role: 'teacher', subjectIds: ['ZSC-SSC-ENG'], classIds: ['ZSC-09-A', 'ZSC-10-A'],
  },
  {
    staffId: 'ZSC-T009', userId: 'ZSC-T009', displayName: 'Ms. Nadia Bibi',
    designation: 'Urdu Teacher', role: 'teacher', subjectIds: ['ZSC-SSC-URD', 'ZSC-SSC-TQ'], classIds: ['ZSC-09-A', 'ZSC-10-A'],
  },
  {
    staffId: 'ZSC-T010', userId: 'ZSC-T010', displayName: 'Mr. Imran Shah',
    designation: 'Islamiat / Pakistan Studies Teacher', role: 'teacher', subjectIds: ['ZSC-SSC-ISL', 'ZSC-SSC-PST'], classIds: ['ZSC-09-A', 'ZSC-10-A'],
  },
];

export const CLASSES = [
  {
    id: 'ZSC-09-A',
    name: 'Grade 9 / SSC-I',
    semester: 1,
    section: 'A',
    academicYear: DEMO_ACADEMIC_SESSION,
    academicLevel: 'SSC-I',
    gradeLevel: 9,
    institutionId: DEMO_INSTITUTION_ID,
    classTeacherUserId: 'ZSC-T004',
    status: 'active',
    active: true,
  },
  {
    id: 'ZSC-10-A',
    name: 'Grade 10 / SSC-II',
    semester: 2,
    section: 'A',
    academicYear: DEMO_ACADEMIC_SESSION,
    academicLevel: 'SSC-II',
    gradeLevel: 10,
    institutionId: DEMO_INSTITUTION_ID,
    classTeacherUserId: 'ZSC-T004',
    status: 'active',
    active: true,
  },
];

export const SUBJECTS = [
  { id: 'ZSC-SSC-ENG', name: 'English', compulsory: true },
  { id: 'ZSC-SSC-URD', name: 'Urdu', compulsory: true },
  { id: 'ZSC-SSC-MATH', name: 'Mathematics', compulsory: true },
  { id: 'ZSC-SSC-PHY', name: 'Physics', compulsory: false },
  { id: 'ZSC-SSC-CHM', name: 'Chemistry', compulsory: false },
  { id: 'ZSC-SSC-BIO', name: 'Biology', compulsory: false },
  { id: 'ZSC-SSC-CS', name: 'Computer Science', compulsory: false },
  { id: 'ZSC-SSC-ISL', name: 'Islamiat', compulsory: true },
  { id: 'ZSC-SSC-PST', name: 'Pakistan Studies', compulsory: true },
  { id: 'ZSC-SSC-TQ', name: 'Tarjuma-tul-Quran', compulsory: true },
].map((subject, index) => ({
  ...subject,
  code: subject.id,
  semesterNumber: 1,
  credits: 3,
  stage: 'Secondary (SSC)',
  academicLevel: 'SSC',
  institutionId: DEMO_INSTITUTION_ID,
  applicableClasses: ['ZSC-09-A', 'ZSC-10-A'],
  status: 'active',
  sortOrder: index + 1,
}));

// KPK Board-style demonstration outlines. They are useful chapter/topic labels,
// not a claim to reproduce the current official syllabus.
export const CURRICULUM = {
  'ZSC-SSC-ENG': {
    9: [
      ['Hazrat Muhammad (SAW) — The Model of Tolerance', ['Reading comprehension', 'Vocabulary in context', 'Pronoun reference']],
      ['The Champion', ['Synonyms and antonyms', 'Past simple tense', 'Summary writing']],
      ['Media and Its Impact', ['Main idea and supporting details', 'Active and passive voice', 'Paragraph writing']],
      ['Hazrat Asma (RA)', ['Character sketch', 'Subject–verb agreement', 'Informal letter writing']],
      ['Daffodils (poem)', ['Imagery', 'Rhyme scheme', 'Paraphrase']],
      ["The Quaid's Vision and Pakistan", ['Comprehension', 'Direct and indirect speech', 'Essay outline']],
    ],
    10: [
      ['Hazrat Muhammad (SAW) — Mercy to Mankind', ['Text comprehension', 'Word formation', 'Relative clauses']],
      ['The Last Sermon of the Holy Prophet (SAW)', ['Central message', 'Modal verbs', 'Note-making']],
      ['Try Again (poem)', ['Theme', 'Poetic devices', 'Paraphrase']],
      ['Peace (poem)', ['Tone and mood', 'Imagery', 'Critical appreciation']],
      ['The Gifts of God', ['Comprehension', 'Conditional sentences', 'Descriptive writing']],
      ['The Great Vision', ['Main argument', 'Reported speech', 'Formal letter writing']],
    ],
  },
  'ZSC-SSC-URD': {
    9: [
      ['نثر: ہجرتِ نبویؐ', ['سبق کا مرکزی خیال', 'مشکل الفاظ کے معنی', 'خلاصہ نگاری']],
      ['نثر: اخلاقِ نبویؐ', ['کسی ایک واقعے کی تشریح', 'محاورات', 'خط نگاری']],
      ['نظم: حمد', ['شعر کی تشریح', 'صنعتِ تشبیہ', 'مرکزی خیال']],
      ['نظم: نعت', ['اشعار کی تشریح', 'قافیہ اور ردیف', 'حمد و نعت کا موازنہ']],
      ['قواعد: اسم اور فعل', ['اسم کی اقسام', 'فعل کے زمانے', 'جملے کی درستی']],
      ['مضمون نگاری', ['تعارف', 'پیراگراف کی ترتیب', 'اختتامیہ']],
    ],
    10: [
      ['نثر: مضمونِ آزادی', ['مرکزی خیال', 'اقتباس کی تشریح', 'خلاصہ']],
      ['نثر: سفرِ شمالی', ['سفرنامے کی خصوصیات', 'الفاظ و معانی', 'غیر رسمی خط']],
      ['نظم: شکست کی آواز', ['تشریح', 'علامتیں', 'موضوع']],
      ['نظم: غزل', ['اشعار کی تشریح', 'قافیہ و ردیف', 'غزل کی فنی خصوصیات']],
      ['قواعد: واحد جمع اور اشتقاق', ['واحد سے جمع', 'الفاظ کی تبدیلی', 'جملہ سازی']],
      ['نثر نگاری اور ترجمہ', ['ترجمہ کی مہارت', 'تصحیحِ جملہ', 'تقریر نگاری']],
    ],
  },
  'ZSC-SSC-MATH': {
    9: [
      ['Real Numbers', ['Properties of real numbers', 'Radicals and exponents', 'Rationalisation']],
      ['Sets and Functions', ['Set operations', 'Venn diagrams', 'Function notation']],
      ['Algebraic Expressions', ['Polynomial operations', 'Algebraic identities', 'Simplification']],
      ['Factorization', ['Common factors', 'Trinomials', 'Difference of squares']],
      ['Linear Equations', ['Solving linear equations', 'Word problems', 'Inequalities']],
      ['Coordinate Geometry', ['Cartesian plane', 'Distance formula', 'Midpoint formula']],
      ['Geometry', ['Angle properties', 'Congruent triangles', 'Circle theorems']],
      ['Statistics', ['Mean, median and mode', 'Frequency tables', 'Bar graphs']],
    ],
    10: [
      ['Quadratic Equations', ['Solving by factorisation', 'Quadratic formula', 'Word problems']],
      ['Theory of Quadratic Equations', ['Discriminant', 'Sum and product of roots', 'Symmetric functions']],
      ['Variations', ['Direct variation', 'Inverse variation', 'Joint variation']],
      ['Partial Fractions', ['Proper fractions', 'Repeated factors', 'Improper fractions']],
      ['Sets and Functions', ['Binary relations', 'Types of functions', 'Composition']],
      ['Basic Statistics', ['Grouped data', 'Standard deviation', 'Cumulative frequency']],
      ['Trigonometry', ['Trigonometric ratios', 'Identities', 'Heights and distances']],
      ['Practical Geometry', ['Circle and tangent', 'Angle in a segment', 'Constructions']],
    ],
  },
  'ZSC-SSC-PHY': {
    9: [
      ['Physical Quantities and Measurement', ['Base and derived units', 'Significant figures', 'Measuring instruments']],
      ['Kinematics', ['Distance and displacement', 'Velocity–time graphs', 'Equations of motion']],
      ['Dynamics', ['Newton’s laws', 'Friction', 'Momentum']],
      ['Turning Effect of Forces', ['Torque', 'Centre of mass', 'Equilibrium']],
      ['Gravitation', ['Law of gravitation', 'Mass and weight', 'Orbital motion']],
      ['Properties of Matter', ['Density', 'Pressure in fluids', 'Archimedes’ principle']],
      ['Thermal Properties', ['Heat capacity', 'Latent heat', 'Thermal expansion']],
      ['Transfer of Heat', ['Conduction', 'Convection', 'Radiation']],
    ],
    10: [
      ['Simple Harmonic Motion and Waves', ['SHM', 'Wave properties', 'Wave equation']],
      ['Sound', ['Sound waves', 'Characteristics of sound', 'Reflection of sound']],
      ['Geometrical Optics', ['Reflection', 'Refraction', 'Lenses']],
      ['Electrostatics', ['Electric charge', 'Coulomb’s law', 'Electric field']],
      ['Current Electricity', ['Ohm’s law', 'Series and parallel circuits', 'Electrical power']],
      ['Electromagnetism', ['Magnetic field', 'Electromagnetic induction', 'Transformers']],
      ['Basic Electronics', ['Semiconductors', 'Diodes', 'Logic gates']],
      ['Information and Communication Technology', ['Signals', 'Transmission media', 'Communication systems']],
    ],
  },
  'ZSC-SSC-CHM': {
    9: [
      ['Fundamentals of Chemistry', ['Branches of chemistry', 'Elements and compounds', 'Chemical formulae']],
      ['Structure of Atoms', ['Atomic models', 'Isotopes', 'Electronic configuration']],
      ['Periodic Table', ['Periods and groups', 'Periodic trends', 'Representative elements']],
      ['Structure of Molecules', ['Ionic bonding', 'Covalent bonding', 'Intermolecular forces']],
      ['Physical States of Matter', ['Gas laws', 'Liquid state', 'Solid state']],
      ['Solutions', ['Solubility', 'Concentration units', 'Colligative properties']],
      ['Electrochemistry', ['Oxidation and reduction', 'Electrolysis', 'Electrochemical cells']],
      ['Chemical Reactivity', ['Metals', 'Non-metals', 'Reactivity series']],
    ],
    10: [
      ['Chemical Equilibrium', ['Reversible reactions', 'Equilibrium constant', 'Le Chatelier’s principle']],
      ['Acids, Bases and Salts', ['pH scale', 'Neutralisation', 'Salts and their uses']],
      ['Organic Chemistry', ['Hydrocarbons', 'Functional groups', 'Nomenclature']],
      ['Hydrocarbons', ['Alkanes', 'Alkenes', 'Alkynes']],
      ['Biochemistry', ['Carbohydrates', 'Proteins', 'Lipids']],
      ['Environmental Chemistry', ['Air pollution', 'Water pollution', 'Treatment methods']],
      ['Water', ['Properties of water', 'Water hardness', 'Purification']],
      ['Analytical Chemistry', ['Qualitative analysis', 'Quantitative analysis', 'Chromatography']],
    ],
  },
  'ZSC-SSC-BIO': {
    9: [
      ['Introduction to Biology', ['Branches of biology', 'Levels of organisation', 'Biological method']],
      ['Solving a Biological Problem', ['Observations', 'Hypothesis', 'Experiment and conclusion']],
      ['Biodiversity', ['Classification', 'Five kingdoms', 'Conservation']],
      ['Cells and Tissues', ['Cell structure', 'Organelles', 'Plant and animal tissues']],
      ['Cell Cycle', ['Mitosis', 'Meiosis', 'Significance of cell division']],
      ['Enzymes', ['Enzyme action', 'Factors affecting enzymes', 'Uses of enzymes']],
      ['Bioenergetics', ['Photosynthesis', 'Respiration', 'ATP']],
      ['Nutrition', ['Modes of nutrition', 'Human digestive system', 'Balanced diet']],
    ],
    10: [
      ['Gaseous Exchange', ['Human respiratory system', 'Gas exchange in plants', 'Respiratory disorders']],
      ['Homeostasis', ['Osmoregulation', 'Thermoregulation', 'Excretion']],
      ['Coordination and Control', ['Nervous system', 'Hormones', 'Reflex action']],
      ['Support and Movement', ['Human skeleton', 'Muscles', 'Joints']],
      ['Reproduction', ['Asexual reproduction', 'Sexual reproduction', 'Human reproductive system']],
      ['Inheritance', ['Mendel’s laws', 'Genes and chromosomes', 'Inherited disorders']],
      ['Man and His Environment', ['Ecosystems', 'Food chains', 'Environmental impact']],
      ['Biotechnology', ['Genetic engineering', 'Fermentation', 'Applications of biotechnology']],
    ],
  },
  'ZSC-SSC-CS': {
    9: [
      ['Introduction to Computers', ['Computer generations', 'Hardware and software', 'Computer applications']],
      ['Computer Components', ['CPU', 'Memory', 'Motherboard']],
      ['Input/Output Devices', ['Input devices', 'Output devices', 'Ports']],
      ['Storage Devices', ['Primary storage', 'Secondary storage', 'Backup']],
      ['Computer Networks', ['Network types', 'Topologies', 'Network devices']],
      ['Data Communication', ['Transmission media', 'Bandwidth', 'Protocols']],
      ['Security and Ethics', ['Malware', 'Passwords', 'Digital citizenship']],
      ['Application Software', ['Word processing', 'Spreadsheets', 'Presentations']],
    ],
    10: [
      ['Programming Fundamentals', ['Algorithms', 'Flowcharts', 'Variables and constants']],
      ['Programming in C', ['Structure of a C program', 'Data types', 'Operators']],
      ['Control Structures', ['Selection', 'Loops', 'Nested control']],
      ['Functions', ['Function definition', 'Parameters', 'Scope']],
      ['File Handling', ['File operations', 'Text and binary files', 'Error handling']],
      ['Databases', ['Database concepts', 'Tables and keys', 'SQL basics']],
      ['Web Development', ['HTML', 'CSS', 'Client-side scripts']],
      ['Emerging Technologies', ['Artificial intelligence', 'Cloud computing', 'Internet of Things']],
    ],
  },
  'ZSC-SSC-ISL': {
    9: [
      ['Quran Majeed', ['Tilawat and translation', 'Selected verses', 'Teachings of the Quran']],
      ['Hadith', ['Importance of Hadith', 'Selected Hadith', 'Practical application']],
      ['Iman and Islam', ['Pillars of Iman', 'Pillars of Islam', 'Impact on life']],
      ['Ibadat', ['Salah', 'Sawm', 'Zakat and Hajj']],
      ['Akhlaq', ['Truthfulness', 'Trustworthiness', 'Respect for elders']],
      ['Seerat-un-Nabi (SAW)', ['Life at Makkah', 'Life at Madinah', 'Character of the Prophet (SAW)']],
      ['Khilafat', ['Rightly Guided Caliphs', 'Administration', 'Lessons for today']],
      ['Islamic History', ['Early Muslim society', 'Contributions to knowledge', 'Muslim scholars']],
    ],
    10: [
      ['Quran and Science', ['Scientific signs', 'Reason and revelation', 'Environmental responsibility']],
      ['Hadith and Sunnah', ['Authority of Sunnah', 'Hadith on social conduct', 'Everyday Sunnah']],
      ['Social System of Islam', ['Family life', 'Rights of neighbours', 'Community relations']],
      ['Economic System of Islam', ['Halal earning', 'Zakat and charity', 'Avoiding interest']],
      ['Political System of Islam', ['Consultation', 'Justice', 'Obedience to authority']],
      ['Rights and Duties', ['Human rights', 'Duties of citizens', 'Rights of minorities']],
      ['Islamic Culture', ['Islamic art and architecture', 'Muslim festivals', 'Cultural identity']],
      ['Contemporary Issues', ['Medical ethics', 'Media ethics', 'Interfaith harmony']],
    ],
  },
  'ZSC-SSC-PST': {
    9: [
      ['Ideology of Pakistan', ['Two-Nation Theory', 'Role of religion', 'Cultural identity']],
      ['Creation of Pakistan', ['Pakistan Movement', 'Key leaders', 'Independence']],
      ['Constitutional Development', ['Early constitutions', 'Basic principles', 'Federal structure']],
      ['Land and People', ['Geographic regions', 'Climate', 'Population distribution']],
      ['Agriculture', ['Major crops', 'Irrigation', 'Agricultural challenges']],
      ['Industry', ['Large-scale industry', 'Small-scale industry', 'Industrial policy']],
      ['Population', ['Demographic trends', 'Urbanisation', 'Population policy']],
      ['Education', ['Education system', 'Literacy', 'Education reforms']],
    ],
    10: [
      ['Pakistan Movement', ['Early political organisations', 'Struggle for independence', 'Role of students']],
      ['Constitution of 1973', ['Salient features', 'Fundamental rights', 'Federal and provincial powers']],
      ['Foreign Policy', ['Principles', 'Relations with neighbours', 'International organisations']],
      ['Economic Development', ['Economic planning', 'Trade and investment', 'Sustainable development']],
      ['Society and Culture', ['Diversity', 'Languages', 'National integration']],
      ['Human Rights', ['Fundamental rights', 'Women and children', 'Rule of law']],
      ['Regional Cooperation', ['SAARC', 'ECO', 'CPEC']],
      ['Contemporary Issues', ['Energy security', 'Water resources', 'Climate change']],
    ],
  },
  'ZSC-SSC-TQ': {
    9: [
      ['Surah Al-Fatiha', ['Translation', 'Tafsir', 'Practical teachings']],
      ['Surah Al-Baqarah (selected verses)', ['Translation', 'Context of revelation', 'Lessons']],
      ['Surah Al-Imran (selected verses)', ['Translation', 'Theme', 'Application']],
      ['Surah Al-Nisa (selected verses)', ['Translation', 'Rights and duties', 'Social teachings']],
      ['Surah Al-Maidah (selected verses)', ['Translation', 'Justice and honesty', 'Moral lessons']],
      ['Surah Al-An’am (selected verses)', ['Translation', 'Tawhid', 'Reflection']],
    ],
    10: [
      ['Surah Al-A’raf (selected verses)', ['Translation', 'Prophetic stories', 'Lessons']],
      ['Surah Al-Anfal (selected verses)', ['Translation', 'Trust in Allah', 'Discipline']],
      ['Surah At-Taubah (selected verses)', ['Translation', 'Sincerity', 'Accountability']],
      ['Surah Yunus (selected verses)', ['Translation', 'Mercy of Allah', 'Repentance']],
      ['Surah Hud (selected verses)', ['Translation', 'Patience', 'Steadfastness']],
      ['Surah Yusuf (selected verses)', ['Translation', 'Forgiveness', 'Life lessons']],
    ],
  },
};

// 15 entirely fictional Grade 10 students. Rolls follow the demonstration
// 2601xx series; all contact details are reserved-domain/non-operational.
export const GRADE10_STUDENTS = [
  ['260101', 'Ahmad', 'Raza', 'Male', 'Muhammad Raza', '2008-03-12'],
  ['260102', 'Ayesha', 'Noor', 'Female', 'Abdul Noor', '2008-05-21'],
  ['260103', 'Hassan', 'Ali', 'Male', 'Liaqat Ali', '2008-01-09'],
  ['260104', 'Hira', 'Shahid', 'Female', 'Shahid Mehmood', '2008-07-30'],
  ['260105', 'Usman', 'Ghani', 'Male', 'Abdul Ghani', '2008-11-04'],
  ['260106', 'Zainab', 'Bibi', 'Female', 'Muhammad Ilyas', '2008-02-17'],
  ['260107', 'Bilal', 'Ahmed', 'Male', 'Naveed Ahmed', '2008-09-25'],
  ['260108', 'Maryam', 'Siddiqui', 'Female', 'Khalid Siddiqui', '2008-04-14'],
  ['260109', 'Saad', 'Mahmood', 'Male', 'Mahmood Khan', '2008-06-08'],
  ['260110', 'Areeba', 'Khan', 'Female', 'Imran Khan', '2008-08-19'],
  ['260111', 'Talha', 'Yousaf', 'Male', 'Yousaf Khan', '2008-10-02'],
  ['260112', 'Iqra', 'Aslam', 'Female', 'Aslam Khan', '2008-12-11'],
  ['260113', 'Hamza', 'Farooq', 'Male', 'Farooq Ahmed', '2008-03-28'],
  ['260114', 'Noor', 'Fatima', 'Female', 'Muhammad Asif', '2008-05-06'],
  ['260115', 'Abdullah', 'Sheikh', 'Male', 'Sheikh Rashid', '2008-07-15'],
].map(([roll, firstName, lastName, gender, fatherName, dateOfBirth], index) => ({
  id: roll,
  roll,
  firstName,
  lastName,
  name: `${firstName} ${lastName}`,
  gender,
  fatherName,
  classId: 'ZSC-10-A',
  section: 'A',
  admissionNumber: `ZSC-ADM-10-${String(index + 1).padStart(3, '0')}`,
  admissionDate: '2026-08-15',
  academicSession: DEMO_ACADEMIC_SESSION,
  dateOfBirth,
  status: 'active',
  guardianContact: {
    phone: '0000-0000000 (demonstration only)',
    email: `guardian.${roll}@example.com`,
  },
  institutionId: DEMO_INSTITUTION_ID,
}));

// Offline virtual read patterns for demonstration exams. These are NOT labelled
// as scans: results carry `source: 'demo-synthetic'`. The original worked exam
// is the only examination backed by genuine source sheets.
export const DEMO_EXAMS = [
  {
    id: 'ZSC-9-MTH-01', classId: 'ZSC-09-A', subjectId: 'ZSC-SSC-MATH',
    name: 'Grade 9 Mathematics — Chapter Test 01', examType: 2, examNumber: 1,
    questionCount: 25, maxMarks: 25, durationMinutes: 60, examDate: '2026-09-18',
    description: 'Demonstration chapter test covering real numbers and sets.',
    instructions: 'Attempt all 25 MCQs. One mark per correct answer.',
  },
  {
    id: 'ZSC-9-PHY-01', classId: 'ZSC-09-A', subjectId: 'ZSC-SSC-PHY',
    name: 'Grade 9 Physics — Monthly Assessment 01', examType: 1, examNumber: 2,
    questionCount: 50, maxMarks: 50, durationMinutes: 90, examDate: '2026-10-22',
    description: 'Demonstration assessment on measurement and kinematics.',
    instructions: 'Attempt all 50 MCQs. One mark per correct answer.',
  },
  {
    id: 'ZSC-9-SCI-01', classId: 'ZSC-09-A', subjectId: 'ZSC-SSC-BIO',
    name: 'Grade 9 Biology — MCQ Assessment 01', examType: 2, examNumber: 3,
    questionCount: 25, maxMarks: 25, durationMinutes: 45, examDate: '2026-11-05',
    description: 'Demonstration MCQ assessment on cells, tissues and enzymes.',
    instructions: 'Attempt all 25 MCQs. One mark per correct answer.',
  },
  {
    id: 'ZSC-10-MTH-01', classId: 'ZSC-10-A', subjectId: 'ZSC-SSC-MATH',
    name: 'Grade 10 Mathematics — Chapter Test 01', examType: 2, examNumber: 4,
    questionCount: 50, maxMarks: 50, durationMinutes: 90, examDate: '2026-09-24',
    description: 'Demonstration chapter test on quadratic equations and variations.',
    instructions: 'Attempt all 50 MCQs. One mark per correct answer.',
  },
  {
    id: 'ZSC-10-PHY-01', classId: 'ZSC-10-A', subjectId: 'ZSC-SSC-PHY',
    name: 'Grade 10 Physics — Monthly Assessment 01', examType: 1, examNumber: 5,
    questionCount: 50, maxMarks: 50, durationMinutes: 90, examDate: '2026-10-29',
    description: 'Demonstration assessment on waves, sound and optics.',
    instructions: 'Attempt all 50 MCQs. One mark per correct answer.',
  },
  {
    id: 'ZSC-10-CHM-01', classId: 'ZSC-10-A', subjectId: 'ZSC-SSC-CHM',
    name: 'Grade 10 Chemistry — MCQ Assessment 01', examType: 2, examNumber: 6,
    questionCount: 25, maxMarks: 25, durationMinutes: 45, examDate: '2026-11-12',
    description: 'Demonstration MCQ assessment on equilibrium, acids and organic chemistry.',
    instructions: 'Attempt all 25 MCQs. One mark per correct answer.',
  },
  {
    id: 'ZSC-10-ENG-01', classId: 'ZSC-10-A', subjectId: 'ZSC-SSC-ENG',
    name: 'Grade 10 English — Monthly Assessment 01', examType: 1, examNumber: 7,
    questionCount: 100, maxMarks: 100, durationMinutes: 120, examDate: '2026-11-26',
    description: 'Demonstration assessment on comprehension, grammar and poetry.',
    instructions: 'Attempt all 100 MCQs. One mark per correct answer.',
  },
];

// A small, realistic question-bank sample per demonstration exam. The answer
// key itself is generated separately with the full question count.
export const SAMPLE_QUESTIONS = {
  'ZSC-9-MTH-01': [
    ['Which of the following is an irrational number?', ['0.25', '√2', '3/4', '0.333…'], 'B', 'Sets and Functions', 'Real numbers'],
    ['The additive identity of real numbers is:', ['-1', '0', '1', 'undefined'], 'B', 'Real Numbers', 'Identity property'],
    ['If A = {1, 2} and B = {2, 3}, then A ∩ B is:', ['{1}', '{2}', '{1, 2, 3}', '∅'], 'B', 'Sets and Functions', 'Intersection'],
    ['The value of (2³)(2²) is:', ['2⁵', '2⁶', '4⁵', '4⁶'], 'A', 'Real Numbers', 'Laws of exponents'],
    ['A relation in which every input has exactly one output is a:', ['relation', 'function', 'sequence', 'matrix'], 'B', 'Sets and Functions', 'Functions'],
  ],
  'ZSC-9-PHY-01': [
    ['The SI unit of force is the:', ['joule', 'newton', 'watt', 'pascal'], 'B', 'Dynamics', "Newton's laws"],
    ['Which quantity is a vector?', ['speed', 'mass', 'velocity', 'time'], 'C', 'Kinematics', 'Scalars and vectors'],
    ['The slope of a distance–time graph gives:', ['acceleration', 'speed', 'force', 'work'], 'B', 'Kinematics', 'Distance–time graphs'],
    ['The pressure at a depth h in a liquid is given by:', ['ρgh', 'ρg/h', 'gh/ρ', 'ρ/h'], 'A', 'Properties of Matter', 'Pressure in fluids'],
    ['The law of gravitation was formulated by:', ['Galileo', 'Newton', 'Einstein', 'Kepler'], 'B', 'Gravitation', 'Law of gravitation'],
  ],
  'ZSC-9-SCI-01': [
    ['The powerhouse of the cell is the:', ['nucleus', 'ribosome', 'mitochondrion', 'vacuole'], 'C', 'Cells and Tissues', 'Organelles'],
    ['Enzymes are chemically:', ['carbohydrates', 'proteins', 'lipids', 'minerals'], 'B', 'Enzymes', 'Nature of enzymes'],
    ['Photosynthesis mainly occurs in the:', ['mitochondria', 'chloroplast', 'nucleus', 'ribosome'], 'B', 'Bioenergetics', 'Photosynthesis'],
    ['The basic unit of classification is the:', ['genus', 'family', 'species', 'order'], 'C', 'Biodiversity', 'Classification'],
    ['Mitosis produces:', ['four haploid cells', 'two identical diploid cells', 'two haploid cells', 'one diploid cell'], 'B', 'Cell Cycle', 'Mitosis'],
  ],
  'ZSC-10-MTH-01': [
    ['The discriminant of ax² + bx + c = 0 is:', ['b² − 4ac', 'b² + 4ac', '4ac − b²', 'a² − 4bc'], 'A', 'Theory of Quadratic Equations', 'Discriminant'],
    ['The sum of the roots of x² − 5x + 6 = 0 is:', ['−5', '5', '6', '−6'], 'B', 'Theory of Quadratic Equations', 'Sum of roots'],
    ['If y varies directly as x and y = 8 when x = 2, the constant is:', ['2', '4', '6', '8'], 'B', 'Variations', 'Direct variation'],
    ['sin 30° equals:', ['1/2', '√2/2', '√3/2', '1'], 'A', 'Trigonometry', 'Trigonometric ratios'],
    ['The median of 3, 5, 7, 9, 11 is:', ['5', '7', '8', '9'], 'B', 'Basic Statistics', 'Median'],
  ],
  'ZSC-10-PHY-01': [
    ['The time period of a simple pendulum depends on:', ['mass', 'length', 'amplitude only', 'material'], 'B', 'Simple Harmonic Motion and Waves', 'Time period'],
    ['Sound cannot travel through:', ['air', 'water', 'steel', 'vacuum'], 'D', 'Sound', 'Sound waves'],
    ['The focal length of a concave lens is:', ['positive', 'negative', 'zero', 'infinite'], 'B', 'Geometrical Optics', 'Lenses'],
    ['Ohm’s law states that V is proportional to:', ['R', 'I', 'P', 't'], 'B', 'Current Electricity', "Ohm's law"],
    ['A transformer works on the principle of:', ['electrostatics', 'electromagnetic induction', 'thermionic emission', 'photoelectric effect'], 'B', 'Electromagnetism', 'Transformers'],
  ],
  'ZSC-10-CHM-01': [
    ['The pH of a neutral solution at 25 °C is:', ['0', '7', '14', '1'], 'B', 'Acids, Bases and Salts', 'pH scale'],
    ['The general formula of alkanes is:', ['CnH2n', 'CnH2n+2', 'CnH2n−2', 'CnHn'], 'B', 'Hydrocarbons', 'Alkanes'],
    ['Which gas is mainly responsible for the greenhouse effect?', ['O₂', 'N₂', 'CO₂', 'H₂'], 'C', 'Environmental Chemistry', 'Air pollution'],
    ['Le Chatelier’s principle predicts the effect of:', ['temperature only', 'pressure only', 'concentration only', 'changes in conditions'], 'D', 'Chemical Equilibrium', "Le Chatelier's principle"],
    ['Proteins are polymers of:', ['fatty acids', 'amino acids', 'glucose', 'nucleotides'], 'B', 'Biochemistry', 'Proteins'],
  ],
  'ZSC-10-ENG-01': [
    ['Choose the correct synonym of “mercy”:', ['cruelty', 'compassion', 'anger', 'pride'], 'B', 'Hazrat Muhammad (SAW) — Mercy to Mankind', 'Vocabulary'],
    ['Identify the passive voice: “The letter was written by Ali.”', ['Ali wrote the letter.', 'The letter was written by Ali.', 'Ali is writing the letter.', 'Ali writes letters.'], 'B', 'The Gifts of God', 'Active and passive voice'],
    ['The rhyme scheme of a couplet is:', ['ABAB', 'AABB', 'ABBA', 'ABCB'], 'B', 'Try Again (poem)', 'Rhyme scheme'],
    ['Choose the correct reported speech: He said, “I am tired.”', ['He said that he is tired.', 'He said that he was tired.', 'He says that he was tired.', 'He said that I am tired.'], 'B', 'The Great Vision', 'Reported speech'],
    ['The main idea of a paragraph is usually found in the:', ['last punctuation mark', 'topic sentence', 'longest word', 'title only'], 'B', 'Media and Its Impact', 'Main idea'],
  ],
};

export const SOURCE_GRADE_BANDS = [
  { min: 90, max: 100, label: 'A', pass: true },
  { min: 80, max: 89, label: 'B', pass: true },
  { min: 70, max: 79, label: 'C', pass: true },
  { min: 60, max: 69, label: 'D', pass: true },
  { min: 50, max: 59, label: 'E', pass: true },
  { min: 0, max: 49, label: 'F', pass: false },
];

export default {
  DEMO_MANIFEST_ID,
  DEMO_INSTITUTION_ID,
  DEMO_ACADEMIC_SESSION,
  DEMO_PROVENANCE,
  DEMO_LOGO_PATH,
  INSTITUTION,
  STAFF,
  CLASSES,
  SUBJECTS,
  CURRICULUM,
  GRADE10_STUDENTS,
  DEMO_EXAMS,
  SAMPLE_QUESTIONS,
  SOURCE_GRADE_BANDS,
};
