// Iqra University (Islamabad) — Pharm.D, 3rd semester, Sections A and B.
//
// Source: institutional class lists supplied by the owner
// ("3rd Semester Section-A.xlsx" and "3rd Semester Section-B.xlsx").
// The source files have no roll/registration column, so the six-digit register
// key is the numeric token embedded in each institutional email address
// (e.g. fabashir.148929 -> 148929, awais.43296 -> 043296). The single Section-A
// email with no numeric token uses its sheet row number (000036). The four
// Section-B rows that lack a Sno/Semester/Section value are still students and
// are included (their rolls come from their email addresses).
//
// These are real institutional records, NOT demonstration data: records never
// carry the `demo` flag and use provenance `institution_data`. A lone "-" in the
// Last name column is treated as no last name.

export const IQRA_COHORT_ID = 'iqra-pharmd-s3';
export const IQRA_INSTITUTION_ID = 'IU-ISB';
export const IQRA_ACADEMIC_SESSION = '2026-27';
export const IQRA_PROVENANCE = 'institution_data';
export const IQRA_SOURCE = '3rd Semester Section-A.xlsx / 3rd Semester Section-B.xlsx';
export const IQRA_PROGRAMME = 'Pharm.D';
export const IQRA_SEMESTER = 3;

export const IQRA_CLASS_IDS = Object.freeze({
  A: 'IU-PHARMD-S3-A',
  B: 'IU-PHARMD-S3-B',
});

// Semester-3 courses from the validated Pharm.D catalogue
// (src/data/pharmd_courses_by_semester.json).
export const IQRA_SEMESTER_3_SUBJECTS = Object.freeze([
  'MED-301', 'PHA-301', 'BIO-301', 'PHR-301',
  'PK-301', 'MIC-301', 'PAR-301', 'PTH-301',
]);

export const IQRA_INSTITUTION = Object.freeze({
  id: IQRA_INSTITUTION_ID,
  name: 'Iqra University',
  type: 'University',
  countryCode: 'PK',
  countryLabel: 'Pakistan',
  province: 'Islamabad Capital Territory',
  city: 'Islamabad',
  address: 'Islamabad campus (institutional records)',
  academicSession: IQRA_ACADEMIC_SESSION,
  status: 'active',
  active: true,
  verificationStatus: 'unverified',
  provenance: IQRA_PROVENANCE,
  source: IQRA_SOURCE,
  cohortId: IQRA_COHORT_ID,
  externalIdentifiers: { institutionId: IQRA_INSTITUTION_ID },
});

export const IQRA_CLASSES = Object.freeze([
  {
    id: IQRA_CLASS_IDS.A,
    name: 'Pharm.D — Semester 3 — Section A',
    programme: IQRA_PROGRAMME,
    semester: IQRA_SEMESTER,
    section: 'A',
    academicYear: IQRA_ACADEMIC_SESSION,
    academicLevel: IQRA_PROGRAMME,
    gradeLevel: null,
    institutionId: IQRA_INSTITUTION_ID,
    status: 'active',
    active: true,
    provenance: IQRA_PROVENANCE,
    source: IQRA_SOURCE,
    cohortId: IQRA_COHORT_ID,
  },
  {
    id: IQRA_CLASS_IDS.B,
    name: 'Pharm.D — Semester 3 — Section B',
    programme: IQRA_PROGRAMME,
    semester: IQRA_SEMESTER,
    section: 'B',
    academicYear: IQRA_ACADEMIC_SESSION,
    academicLevel: IQRA_PROGRAMME,
    gradeLevel: null,
    institutionId: IQRA_INSTITUTION_ID,
    status: 'active',
    active: true,
    provenance: IQRA_PROVENANCE,
    source: IQRA_SOURCE,
    cohortId: IQRA_COHORT_ID,
  },
]);

// [section, roll, firstName, lastName, email]
const STUDENT_ROWS = [
  // Section A (36 students)
  ['A', '148929', 'FABASHIR', 'ABDULLAH', 'fabashir.148929.isb@iqra.edu.pk'],
  ['A', '145290', 'Muhammad', 'Abdullah Nouman', 'muhammad.145290.isb@iqra.edu.pk'],
  ['A', '145025', 'Muhammad', 'Aftab', 'muhammad.145025.isb@iqra.edu.pk'],
  ['A', '145982', 'Mazhar', 'Ali', 'mazhar.145982.isb@iqra.edu.pk'],
  ['A', '145022', 'Bisma', 'Arshad', 'bisma.145022.isb@iqra.edu.pk'],
  ['A', '145907', 'Hiba', 'Atif', 'hiba.145907.isb@iqra.edu.pk'],
  ['A', '145945', 'Ruhan', 'Bin Zahid', 'ruhan.145945.isb@iqra.edu.pk'],
  ['A', '145497', 'Aroush', 'Bisma Kiani', 'aroush.145497.isb@iqra.edu.pk'],
  ['A', '145308', 'Zainab', 'Choudhery', 'zainab.145308.isb@iqra.edu.pk'],
  ['A', '145721', 'Mohammad', 'Faisal Ghani', 'mohammad.145721.isb@iqra.edu.pk'],
  ['A', '145537', 'Syed', 'Faisal Raza', 'syed.145537.isb@iqra.edu.pk'],
  ['A', '145758', 'Abdullah', 'Farooq', 'abdullah.145758.isb@iqra.edu.pk'],
  ['A', '145666', 'Arzoo', 'Gillani', 'arzoo.145666.isb@iqra.edu.pk'],
  ['A', '043296', 'AWAIS', 'IHSAN', 'awais.43296.isb@iqra.edu.pk'],
  ['A', '145096', 'Amna', 'jamil', 'amna.145096.isb@iqra.edu.pk'],
  ['A', '145299', 'Kashaf', 'Javed', 'kashaf.145299.isb@iqra.edu.pk'],
  ['A', '043204', 'NOOR', 'KARIM KHAN', 'noor.43204.isb@iqra.edu.pk'],
  ['A', '145426', 'Najeebullah', 'Khan', 'najeebullah.145426.isb@iqra.edu.pk'],
  ['A', '145365', 'Muqaddas', 'Latif', 'muqaddas.145365.isb@iqra.edu.pk'],
  ['A', '146009', 'Hafiz', 'Muhammad Taaha Baig', 'hafiz.146009.isb@iqra.edu.pk'],
  ['A', '145182', 'Aleena', 'Naved Shaikh', 'aleena.145182.isb@iqra.edu.pk'],
  ['A', '145066', 'Aqsa', 'Qayyum', 'aqsa.145066.isb@iqra.edu.pk'],
  ['A', '146388', 'Abdul', 'Rafay', 'abdul.146388.isb@iqra.edu.pk'],
  ['A', '145445', 'Ali', 'Raza Shabbir', 'ali.145445.isb@iqra.edu.pk'],
  ['A', '145933', 'Muhammad', 'Samiullah', 'muhammad.145933.isb@iqra.edu.pk'],
  ['A', '145510', 'Anas', 'Shah', 'anas.145510.isb@iqra.edu.pk'],
  ['A', '145607', 'Momin', 'Shahid', 'momin.145607.isb@iqra.edu.pk'],
  ['A', '145952', 'Muhammad', 'Shoaib Subhani', 'muhammad.145952.isb@iqra.edu.pk'],
  ['A', '145867', 'Harram', 'Sohail', 'harram.145867.isb@iqra.edu.pk'],
  ['A', '046224', 'UKASHA', 'UL REHMAN', 'ukasha.46224.isb@iqra.edu.pk'],
  ['A', '148926', 'MUHAMMAD', 'USMAN', 'muhammad.148926.isb@iqra.edu.pk'],
  ['A', '145052', 'Yusra', 'Waseem', 'yusra.145052.isb@iqra.edu.pk'],
  ['A', '145822', 'Dilawaiz', 'Zahir', 'dilawaiz.145822.isb@iqra.edu.pk'],
  ['A', '146391', 'SHAHZAIB', 'ZAHOOR', 'sahzaib.146391.isb@iqra.edu.pk'],
  ['A', '145801', 'Muhammad', 'Zeeshan Rana', 'muhammad.145801.isb@iqra.edu.pk'],
  ['A', '000036', 'MUHAMMAD', 'ZUBAIR', 'MUHAMMAD.ZUBAIR.isb@iqra.edu.pk'],

  // Section B (40 students; the last four rows carry no Sno/Semester/Section)
  ['B', '146130', 'Ummerehman', '-', 'ummerehman.146130.isb@iqra.edu.pk'],
  ['B', '046371', 'Shaiza', 'Abbasi', 'shaiza.46371.isb@iqra.edu.pk'],
  ['B', '146054', 'HAMAYAL', 'ALI', 'hamayal.146054.isb@iqra.edu.pk'],
  ['B', '146386', 'IMTIAZ', 'ALI', 'imtiaz.146386.isb@iqra.edu.pk'],
  ['B', '146162', 'Saim', 'Ali Rajjab', 'saim.146162.isb@iqra.edu.pk'],
  ['B', '146069', 'Laraib', 'Awais', 'laraib.146069.isb@iqra.edu.pk'],
  ['B', '145810', 'Alishba', 'Batool', 'alishba.145810.isb@iqra.edu.pk'],
  ['B', '146080', 'Laiba', 'Choudhary', 'laiba.146080.isb@iqra.edu.pk'],
  ['B', '142671', 'METU', 'CHRISANTUS ALLWELL', 'metu.142671.isb@iqra.edu.pk'],
  ['B', '046373', 'Mehboob', 'Ellahi', 'mehboob.46373.isb@iqra.edu.pk'],
  ['B', '146038', 'Kashaf', 'Fatima', 'kashaf.146038.isb@iqra.edu.pk'],
  ['B', '046223', 'HIZAR', 'HAYAT KHAN', 'hizar.46223.isb@iqra.edu.pk'],
  ['B', '146374', 'UMAR', 'IFTIKHAR', 'umar.146374.isb@iqra.edu.pk'],
  ['B', '146248', 'Aqib', 'Javaid', 'aqib.146248.isb@iqra.edu.pk'],
  ['B', '146389', 'Mehroz', 'Khan', 'mehroz.146389.isb@iqra.edu.pk'],
  ['B', '046309', 'SHAHMEER', 'KHAN', 'shahmeer.46309.isb@iqra.edu.pk'],
  ['B', '146396', 'TAIMOOR', 'KHAN', 'taimoor.146396.isb@iqra.edu.pk'],
  ['B', '146117', 'Ismail', 'Khan Hazrat Jan', 'ismail.146117.isb@iqra.edu.pk'],
  ['B', '046361', 'AQSA', 'LARAIB', 'aqsa.46361.isb@iqra.edu.pk'],
  ['B', '146375', 'ADAN', 'MAINAL', 'adan.146375.isb@iqra.edu.pk'],
  ['B', '146385', 'ZARA', 'MALIK', 'zara.146385.isb@iqra.edu.pk'],
  ['B', '146074', 'Akse', 'Mohaiminmuqeet', 'akse.146074.isb@iqra.edu.pk'],
  ['B', '146236', 'Rafique', 'Mumtaz', 'rafique.146236.isb@iqra.edu.pk'],
  ['B', '146381', 'SYEDA', 'NARJIS KHATOON KAZMI', 'syeda.146381.isb@iqra.edu.pk'],
  ['B', '046307', 'TABEER', 'NIAZ', 'tabeer.46307.isb@iqra.edu.pk'],
  ['B', '146376', 'AYESHA', 'RAFEE', 'ayesha.146376.isb@iqra.edu.pk'],
  ['B', '146387', 'aimen', 'shahid', 'aimen.146387.isb@iqra.edu.pk'],
  ['B', '146390', 'KASHAF', 'SHAKEEL', 'kashaf.146390.isb@iqra.edu.pk'],
  ['B', '146377', 'MUHAMMAD', 'SUHAIB MIAN', 'muhammad.146377.isb@iqra.edu.pk'],
  ['B', '046365', 'IQRA', 'SYED', 'iqra.46365.isb@iqra.edu.pk'],
  ['B', '145021', 'Noman', 'Tariq', 'noman.145021.isb@iqra.edu.pk'],
  ['B', '146380', 'IMAD', 'UDDIN', 'imad.146380.isb@iqra.edu.pk'],
  ['B', '146232', 'Zain', 'Ul Abideen', 'zain.146232.isb@iqra.edu.pk'],
  ['B', '046314', 'FARHAD', 'ULLAH', 'farhad.46314.isb@iqra.edu.pk'],
  ['B', '046222', 'SHAUKAT', 'ULLAH', 'shaukat.46222.isb@iqra.edu.pk'],
  ['B', '146260', 'Muhammad', 'Umair Khan', 'muhammad.146260.isb@iqra.edu.pk'],
  ['B', '145348', 'Sajeel', 'Ur Rahman', 'sajeel.145348.isb@iqra.edu.pk'],
  ['B', '046157', 'MINAHIL', 'WAHEED', 'minahil.46157.isb@iqra.edu.pk'],
  ['B', '046337', 'MUHAMMAD', 'YASEEN', 'muhammad.46337.isb@iqra.edu.pk'],
  ['B', '046362', 'IQRA', 'ZAHID', 'iqra.46362.isb@iqra.edu.pk'],
];

export const IQRA_STUDENTS = Object.freeze(STUDENT_ROWS.map(([section, roll, firstName, rawLastName, email]) => {
  const lastName = rawLastName === '-' ? '' : rawLastName;
  return {
    id: roll,
    roll,
    firstName,
    lastName,
    name: [firstName, lastName].filter(Boolean).join(' '),
    gender: null,
    classId: IQRA_CLASS_IDS[section],
    section,
    semester: IQRA_SEMESTER,
    programme: IQRA_PROGRAMME,
    institutionId: IQRA_INSTITUTION_ID,
    cohortId: IQRA_COHORT_ID,
    academicSession: IQRA_ACADEMIC_SESSION,
    email,
    guardianEmail: email,
    status: 'active',
    provenance: IQRA_PROVENANCE,
    source: IQRA_SOURCE,
  };
}));

export const IQRA_STUDENT_IDS = Object.freeze(IQRA_STUDENTS.map((student) => student.id));
