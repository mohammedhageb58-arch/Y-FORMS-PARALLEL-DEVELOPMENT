/** Fictional synthetic data for the S7 demo. No real people, Yemenia records, courses, requirements or rules. */
export const SYNTHETIC = true as const;
export const DEMO_TODAY = '2027-01-05';
export const DEMO_WEEK_ANCHOR = '2027-01-05';

export type RoleId = 'captain' | 'firstOfficer' | 'instructor' | 'cabin';
export type PersonStatus = 'active' | 'training' | 'leave';

export interface Person { id: string; nameEn: string; nameAr: string; role: RoleId; status: PersonStatus; base: 'ADE' | 'SAH' }
export interface Room { id: string; en: string; ar: string }
export interface Session { id: string; titleEn: string; titleAr: string; date: string; start: string; end: string; room: string; cat: 1 | 2 | 3 | 4; people: string[] }
export interface Notice { id: string; fromEn: string; fromAr: string; subjectEn: string; subjectAr: string; bodyEn: string; bodyAr: string; date: string; unread: boolean; flagged: boolean; archived: boolean }
export interface TaskItem { id: string; en: string; ar: string; due: string | null; done: boolean }

export const PEOPLE: Person[] = [
  { id: 'SYN-001', nameEn: 'Amal Saleh', nameAr: 'أمل صالح', role: 'captain', status: 'active', base: 'ADE' },
  { id: 'SYN-002', nameEn: 'Karim Nasser', nameAr: 'كريم ناصر', role: 'firstOfficer', status: 'training', base: 'ADE' },
  { id: 'SYN-003', nameEn: 'Layla Hadi', nameAr: 'ليلى هادي', role: 'instructor', status: 'active', base: 'SAH' },
  { id: 'SYN-004', nameEn: 'Omar Fadel', nameAr: 'عمر فاضل', role: 'cabin', status: 'active', base: 'ADE' },
  { id: 'SYN-005', nameEn: 'Nour Qasim', nameAr: 'نور قاسم', role: 'firstOfficer', status: 'active', base: 'SAH' },
  { id: 'SYN-006', nameEn: 'Yusuf Anis', nameAr: 'يوسف أنيس', role: 'captain', status: 'leave', base: 'ADE' },
  { id: 'SYN-007', nameEn: 'Huda Mansour', nameAr: 'هدى منصور', role: 'cabin', status: 'training', base: 'SAH' },
  { id: 'SYN-008', nameEn: 'Samir Jabr', nameAr: 'سمير جبر', role: 'instructor', status: 'active', base: 'ADE' },
  { id: 'SYN-009', nameEn: 'Rania Othman', nameAr: 'رانيا عثمان', role: 'cabin', status: 'active', base: 'ADE' },
  { id: 'SYN-010', nameEn: 'Tariq Bakr', nameAr: 'طارق بكر', role: 'firstOfficer', status: 'active', base: 'SAH' },
  { id: 'SYN-011', nameEn: 'Dina Hakim', nameAr: 'دينا حكيم', role: 'captain', status: 'training', base: 'ADE' },
  { id: 'SYN-012', nameEn: 'Walid Zaid', nameAr: 'وليد زيد', role: 'cabin', status: 'leave', base: 'SAH' },
];

export const ROOMS: Room[] = [
  { id: 'rA', en: 'Room A', ar: 'القاعة أ' },
  { id: 'rB', en: 'Room B', ar: 'القاعة ب' },
  { id: 'sim', en: 'Simulator bay', ar: 'قاعة المحاكي' },
];

export const SESSIONS: Session[] = [
  { id: 'se1', titleEn: 'Sample Course A, day 1', titleAr: 'دورة تجريبية أ، اليوم 1', date: '2027-01-03', start: '09:00', end: '12:00', room: 'rA', cat: 1, people: ['SYN-002', 'SYN-005', 'SYN-010'] },
  { id: 'se2', titleEn: 'Sample Course B briefing', titleAr: 'إحاطة الدورة التجريبية ب', date: '2027-01-04', start: '10:00', end: '11:30', room: 'rB', cat: 2, people: ['SYN-004', 'SYN-007', 'SYN-009'] },
  { id: 'se3', titleEn: 'Sample Course A, day 2', titleAr: 'دورة تجريبية أ، اليوم 2', date: '2027-01-05', start: '09:00', end: '12:00', room: 'rA', cat: 1, people: ['SYN-002', 'SYN-005', 'SYN-010'] },
  { id: 'se4', titleEn: 'Simulator practice (sample)', titleAr: 'تدريب المحاكي (مثال)', date: '2027-01-05', start: '10:30', end: '13:00', room: 'sim', cat: 3, people: ['SYN-011', 'SYN-001'] },
  { id: 'se5', titleEn: 'Sample workshop', titleAr: 'ورشة تجريبية', date: '2027-01-05', start: '11:00', end: '12:30', room: 'rB', cat: 4, people: ['SYN-004', 'SYN-009'] },
  { id: 'se6', titleEn: 'Sample Course B, part 1', titleAr: 'الدورة التجريبية ب، الجزء 1', date: '2027-01-05', start: '14:00', end: '16:00', room: 'rA', cat: 2, people: ['SYN-007', 'SYN-009'] },
  { id: 'se7', titleEn: 'Instructor sync (sample)', titleAr: 'اجتماع المدرّبين (مثال)', date: '2027-01-06', start: '08:30', end: '09:30', room: 'rB', cat: 4, people: ['SYN-003', 'SYN-008'] },
  { id: 'se8', titleEn: 'Simulator practice (sample)', titleAr: 'تدريب المحاكي (مثال)', date: '2027-01-06', start: '13:00', end: '16:00', room: 'sim', cat: 3, people: ['SYN-001', 'SYN-011'] },
  { id: 'se9', titleEn: 'Sample Course B, part 2', titleAr: 'الدورة التجريبية ب، الجزء 2', date: '2027-01-07', start: '09:30', end: '12:00', room: 'rA', cat: 2, people: ['SYN-007', 'SYN-009', 'SYN-004'] },
  { id: 'se10', titleEn: 'Sample review session', titleAr: 'جلسة مراجعة تجريبية', date: '2027-01-07', start: '11:00', end: '12:30', room: 'rA', cat: 1, people: ['SYN-005'] },
];

export const NOTICES: Notice[] = [
  { id: 'n1', fromEn: 'Training office (sample)', fromAr: 'مكتب التدريب (مثال)', subjectEn: 'Sample: schedule update for next week', subjectAr: 'مثال: تحديث جدول الأسبوع القادم', bodyEn: 'This is a fictional notice used to demonstrate the reading pane. It contains no real schedule or policy.\n\nThe layout, spacing and reading direction are what this screen shows.', bodyAr: 'هذا إشعار وهمي يُستخدم لعرض لوحة القراءة. لا يتضمن أي جدول أو سياسة حقيقية.\n\nما تعرضه هذه الشاشة هو التخطيط والمسافات واتجاه القراءة.', date: '2027-01-05', unread: true, flagged: false, archived: false },
  { id: 'n2', fromEn: 'Records desk (sample)', fromAr: 'مكتب السجلات (مثال)', subjectEn: 'Sample: document check reminder', subjectAr: 'مثال: تذكير بمراجعة المستندات', bodyEn: 'Fictional text for layout testing. Lines wrap, long words break, and numbers such as 2027-01-14 keep their own direction inside Arabic text.', bodyAr: 'نص وهمي لاختبار التخطيط. تلتف الأسطر، وتنكسر الكلمات الطويلة، وتحتفظ الأرقام مثل 2027-01-14 باتجاهها داخل النص العربي.', date: '2027-01-04', unread: true, flagged: true, archived: false },
  { id: 'n3', fromEn: 'Facilities (sample)', fromAr: 'المرافق (مثال)', subjectEn: 'Sample: room availability note', subjectAr: 'مثال: ملاحظة عن توفر القاعات', bodyEn: 'Fictional message about a room. No real facility data is used.', bodyAr: 'رسالة وهمية عن إحدى القاعات. لا تُستخدم أي بيانات حقيقية للمرافق.', date: '2027-01-03', unread: false, flagged: false, archived: false },
  { id: 'n4', fromEn: 'Training office (sample)', fromAr: 'مكتب التدريب (مثال)', subjectEn: 'Sample: welcome to the demo', subjectAr: 'مثال: مرحبًا بكم في العرض التجريبي', bodyEn: 'Use the toolbar to switch language and the inspector button to open the details panel.', bodyAr: 'استخدم شريط الأدوات لتبديل اللغة وزر اللوحة لفتح لوحة التفاصيل.', date: '2027-01-02', unread: false, flagged: false, archived: false },
  { id: 'n5', fromEn: 'Records desk (sample)', fromAr: 'مكتب السجلات (مثال)', subjectEn: 'Sample: monthly summary', subjectAr: 'مثال: ملخص شهري', bodyEn: 'A fictional summary used for scrolling and truncation tests with a deliberately long subject line that should truncate gracefully in the list.', bodyAr: 'ملخص وهمي يُستخدم لاختبار التمرير والاقتطاع مع سطر موضوع طويل عمدًا يجب أن يُقتطع بشكل سليم في القائمة.', date: '2026-12-30', unread: false, flagged: false, archived: false },
];

export const TASKS: TaskItem[] = [
  { id: 't1', en: 'Review the sample schedule', ar: 'مراجعة الجدول التجريبي', due: '2027-01-05', done: false },
  { id: 't2', en: 'Reply to a sample notice', ar: 'الرد على إشعار تجريبي', due: '2027-01-05', done: false },
  { id: 't3', en: 'Check the sample room list', ar: 'فحص قائمة القاعات التجريبية', due: '2027-01-06', done: false },
  { id: 't4', en: 'Prepare sample handout', ar: 'إعداد نشرة تجريبية', due: '2027-01-07', done: false },
  { id: 't5', en: 'Archive old sample notes', ar: 'أرشفة الملاحظات التجريبية القديمة', due: null, done: false },
  { id: 't6', en: 'Update sample directory entry', ar: 'تحديث عنصر في الدليل التجريبي', due: '2027-01-04', done: true },
];

export const SEED_INDEX = { people: PEOPLE.length, sessions: SESSIONS.length, notices: NOTICES.length, tasks: TASKS.length } as const;
