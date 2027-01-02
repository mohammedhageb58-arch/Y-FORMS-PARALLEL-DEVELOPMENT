export type Lang = 'en' | 'ar';
export type Digits = 'latn' | 'arab';

export const DICT = {
  en: {
    app: 'Y-FORMS', appSub: 'Design System Demo', synthetic: 'Fictional synthetic data. Not Yemenia records.',
    'nav.overview': 'Overview', 'nav.schedule': 'Schedule', 'nav.directory': 'Directory', 'nav.notices': 'Notices', 'nav.tasks': 'Tasks', 'nav.settings': 'Settings', 'nav.components': 'Components', 'nav.more': 'More',
    'toolbar.search': 'Search', 'toolbar.language': 'Switch language', 'toolbar.notifications': 'Notifications', 'toolbar.inspector': 'Details panel', 'toolbar.back': 'Back', 'toolbar.menu': 'Menu',
    'common.skip': 'Skip to content', 'common.close': 'Close', 'common.cancel': 'Cancel', 'common.save': 'Save', 'common.delete': 'Delete', 'common.add': 'Add', 'common.none': 'Nothing selected', 'common.select': 'Select an item to see its details.', 'common.required': 'This field is required.', 'common.all': 'All', 'common.today': 'Today', 'common.empty': 'No items to show.', 'common.more': 'More actions',
    'overview.title': 'Overview', 'overview.sessions': 'Sessions this week', 'overview.unread': 'Unread notices', 'overview.tasks': 'Open tasks', 'overview.crew': 'Directory entries', 'overview.next': 'Next sessions', 'overview.open': 'Open',
    'sched.title': 'Schedule', 'sched.week': 'Week', 'sched.day': 'Day', 'sched.agenda': 'Agenda', 'sched.new': 'New session', 'sched.prev': 'Previous', 'sched.next': 'Next', 'sched.room': 'Room', 'sched.date': 'Date', 'sched.start': 'Start', 'sched.end': 'End', 'sched.titleField': 'Title', 'sched.overlap': 'Room overlap', 'sched.rangeError': 'End time must be after start time.', 'sched.dateError': 'Enter a valid date.', 'sched.timeError': 'Enter a valid time (HH:MM).', 'sched.created': 'Session added to the schedule.', 'sched.trainees': 'Participants', 'sched.course': 'Course', 'sched.noEvents': 'No sessions on this day.', 'sched.hours': 'Hours',
    'dir.title': 'Directory', 'dir.favorites': 'Favourites', 'dir.tags': 'Status', 'dir.all': 'Everyone', 'dir.instructors': 'Instructors', 'dir.recent': 'Recently viewed', 'dir.list': 'List', 'dir.grid': 'Icons', 'dir.name': 'Name', 'dir.id': 'ID', 'dir.role': 'Role', 'dir.status': 'Status', 'dir.base': 'Base', 'dir.filter': 'Filter by name or ID', 'dir.results': '{n} items',
    'role.captain': 'Captain', 'role.firstOfficer': 'First Officer', 'role.instructor': 'Instructor', 'role.cabin': 'Cabin Crew',
    'status.active': 'Active', 'status.training': 'In training', 'status.leave': 'On leave',
    'mail.title': 'Notices', 'mail.inbox': 'Inbox', 'mail.flagged': 'Flagged', 'mail.archive': 'Archive', 'mail.from': 'From', 'mail.flag': 'Flag', 'mail.unflag': 'Remove flag', 'mail.markUnread': 'Mark as unread', 'mail.archiveAct': 'Archive', 'mail.archived': 'Notice archived.', 'mail.flaggedToast': 'Notice flagged.', 'mail.pick': 'Select a notice to read it.', 'mail.unreadCount': '{n} unread',
    'task.title': 'Tasks', 'task.today': 'Today', 'task.scheduled': 'Scheduled', 'task.all': 'All', 'task.done': 'Completed', 'task.add': 'New task', 'task.placeholder': 'Add a task', 'task.due': 'Due {d}', 'task.added': 'Task added.', 'task.remaining': '{n} remaining',
    'set.title': 'Settings', 'set.general': 'General', 'set.appearance': 'Appearance', 'set.language': 'Language & Region', 'set.notifications': 'Notifications', 'set.accessibility': 'Accessibility',
    'set.theme': 'Theme', 'set.themeLight': 'Light', 'set.themeDark': 'Dark', 'set.themeAuto': 'Automatic', 'set.density': 'Density', 'set.densityComfortable': 'Comfortable', 'set.densityCompact': 'Compact',
    'set.lang': 'Language', 'set.digits': 'Numerals', 'set.digitsLatn': 'Western (0-9)', 'set.digitsArab': 'Arabic-Indic', 'set.firstDow': 'First day of week', 'dow.0': 'Sunday', 'dow.1': 'Monday', 'dow.2': 'Tuesday', 'dow.3': 'Wednesday', 'dow.4': 'Thursday', 'dow.5': 'Friday', 'dow.6': 'Saturday',
    'set.notifyTasks': 'Task reminders', 'set.notifySchedule': 'Schedule changes', 'set.notifyNotices': 'New notices', 'set.textSize': 'Text size', 'set.reduceMotion': 'Reduce motion', 'set.reset': 'Reset to defaults', 'set.resetDone': 'Settings restored to defaults.', 'set.previewNote': 'Display preferences are stored on this device only.',
    'gal.title': 'Components', 'gal.buttons': 'Buttons', 'gal.forms': 'Form controls', 'gal.badges': 'Status badges', 'gal.cards': 'Cards', 'gal.table': 'Table', 'gal.overlays': 'Dialogs, menus and notifications', 'gal.tokens': 'Design tokens', 'gal.primary': 'Primary', 'gal.secondary': 'Secondary', 'gal.plain': 'Plain', 'gal.destructive': 'Destructive', 'gal.disabled': 'Disabled', 'gal.openDialog': 'Open dialog', 'gal.openMenu': 'Open menu', 'gal.showToast': 'Show notification', 'gal.dialogTitle': 'Confirm action', 'gal.dialogBody': 'This dialog traps focus, closes with Escape and returns focus to the button that opened it.', 'gal.toast': 'Notification shown.', 'gal.text': 'Text field', 'gal.select': 'Select', 'gal.check': 'Checkbox', 'gal.switch': 'Switch', 'gal.seg': 'Segmented control', 'gal.error': 'Field with an error', 'gal.hint': 'Helper text appears here.', 'gal.cardTitle': 'Card title', 'gal.cardBody': 'Cards group related content with a subtle border and radius.', 'gal.ok': 'Valid', 'gal.warn': 'Attention', 'gal.err': 'Problem', 'gal.info': 'Information', 'gal.neutral': 'Neutral',
    'menu.item1': 'First action', 'menu.item2': 'Second action', 'menu.item3': 'Remove',
    'notif.none': 'No new notifications.', 'notif.a': 'Sample: a session was added to Thursday.', 'notif.b': 'Sample: a notice needs your attention.',
    'inspector.title': 'Details',
  },
  ar: {
    app: 'Y-FORMS', appSub: 'عرض نظام التصميم', synthetic: 'بيانات وهمية تجريبية. ليست سجلات اليمنية.',
    'nav.overview': 'نظرة عامة', 'nav.schedule': 'الجدول', 'nav.directory': 'الدليل', 'nav.notices': 'الإشعارات', 'nav.tasks': 'المهام', 'nav.settings': 'الإعدادات', 'nav.components': 'المكوّنات', 'nav.more': 'المزيد',
    'toolbar.search': 'بحث', 'toolbar.language': 'تبديل اللغة', 'toolbar.notifications': 'التنبيهات', 'toolbar.inspector': 'لوحة التفاصيل', 'toolbar.back': 'رجوع', 'toolbar.menu': 'القائمة',
    'common.skip': 'تخطي إلى المحتوى', 'common.close': 'إغلاق', 'common.cancel': 'إلغاء', 'common.save': 'حفظ', 'common.delete': 'حذف', 'common.add': 'إضافة', 'common.none': 'لا يوجد عنصر محدد', 'common.select': 'اختر عنصرًا لعرض تفاصيله.', 'common.required': 'هذا الحقل مطلوب.', 'common.all': 'الكل', 'common.today': 'اليوم', 'common.empty': 'لا توجد عناصر للعرض.', 'common.more': 'المزيد من الإجراءات',
    'overview.title': 'نظرة عامة', 'overview.sessions': 'جلسات هذا الأسبوع', 'overview.unread': 'إشعارات غير مقروءة', 'overview.tasks': 'مهام مفتوحة', 'overview.crew': 'عناصر الدليل', 'overview.next': 'الجلسات القادمة', 'overview.open': 'فتح',
    'sched.title': 'الجدول', 'sched.week': 'أسبوع', 'sched.day': 'يوم', 'sched.agenda': 'قائمة', 'sched.new': 'جلسة جديدة', 'sched.prev': 'السابق', 'sched.next': 'التالي', 'sched.room': 'القاعة', 'sched.date': 'التاريخ', 'sched.start': 'البداية', 'sched.end': 'النهاية', 'sched.titleField': 'العنوان', 'sched.overlap': 'تداخل في القاعة', 'sched.rangeError': 'يجب أن يكون وقت النهاية بعد وقت البداية.', 'sched.dateError': 'أدخل تاريخًا صحيحًا.', 'sched.timeError': 'أدخل وقتًا صحيحًا (س:د).', 'sched.created': 'تمت إضافة الجلسة إلى الجدول.', 'sched.trainees': 'المشاركون', 'sched.course': 'الدورة', 'sched.noEvents': 'لا توجد جلسات في هذا اليوم.', 'sched.hours': 'الساعات',
    'dir.title': 'الدليل', 'dir.favorites': 'المفضلة', 'dir.tags': 'الحالة', 'dir.all': 'الجميع', 'dir.instructors': 'المدرّبون', 'dir.recent': 'المعروضة مؤخرًا', 'dir.list': 'قائمة', 'dir.grid': 'أيقونات', 'dir.name': 'الاسم', 'dir.id': 'الرقم', 'dir.role': 'الدور', 'dir.status': 'الحالة', 'dir.base': 'القاعدة', 'dir.filter': 'تصفية بالاسم أو الرقم', 'dir.results': '{n} عنصر',
    'role.captain': 'كابتن', 'role.firstOfficer': 'مساعد طيار', 'role.instructor': 'مدرّب', 'role.cabin': 'طاقم الضيافة',
    'status.active': 'نشط', 'status.training': 'قيد التدريب', 'status.leave': 'في إجازة',
    'mail.title': 'الإشعارات', 'mail.inbox': 'الوارد', 'mail.flagged': 'مميّزة', 'mail.archive': 'الأرشيف', 'mail.from': 'من', 'mail.flag': 'تمييز', 'mail.unflag': 'إزالة التمييز', 'mail.markUnread': 'تعيين كغير مقروء', 'mail.archiveAct': 'أرشفة', 'mail.archived': 'تمت أرشفة الإشعار.', 'mail.flaggedToast': 'تم تمييز الإشعار.', 'mail.pick': 'اختر إشعارًا لقراءته.', 'mail.unreadCount': '{n} غير مقروء',
    'task.title': 'المهام', 'task.today': 'اليوم', 'task.scheduled': 'مجدولة', 'task.all': 'الكل', 'task.done': 'مكتملة', 'task.add': 'مهمة جديدة', 'task.placeholder': 'إضافة مهمة', 'task.due': 'الاستحقاق {d}', 'task.added': 'تمت إضافة المهمة.', 'task.remaining': 'المتبقي {n}',
    'set.title': 'الإعدادات', 'set.general': 'عام', 'set.appearance': 'المظهر', 'set.language': 'اللغة والمنطقة', 'set.notifications': 'التنبيهات', 'set.accessibility': 'إمكانية الوصول',
    'set.theme': 'السمة', 'set.themeLight': 'فاتح', 'set.themeDark': 'داكن', 'set.themeAuto': 'تلقائي', 'set.density': 'الكثافة', 'set.densityComfortable': 'مريحة', 'set.densityCompact': 'مضغوطة',
    'set.lang': 'اللغة', 'set.digits': 'الأرقام', 'set.digitsLatn': 'غربية (0-9)', 'set.digitsArab': 'هندية عربية', 'set.firstDow': 'أول يوم في الأسبوع', 'dow.0': 'الأحد', 'dow.1': 'الاثنين', 'dow.2': 'الثلاثاء', 'dow.3': 'الأربعاء', 'dow.4': 'الخميس', 'dow.5': 'الجمعة', 'dow.6': 'السبت',
    'set.notifyTasks': 'تذكيرات المهام', 'set.notifySchedule': 'تغييرات الجدول', 'set.notifyNotices': 'الإشعارات الجديدة', 'set.textSize': 'حجم النص', 'set.reduceMotion': 'تقليل الحركة', 'set.reset': 'استعادة الإعدادات الافتراضية', 'set.resetDone': 'تمت استعادة الإعدادات الافتراضية.', 'set.previewNote': 'تُحفظ تفضيلات العرض على هذا الجهاز فقط.',
    'gal.title': 'المكوّنات', 'gal.buttons': 'الأزرار', 'gal.forms': 'عناصر النماذج', 'gal.badges': 'شارات الحالة', 'gal.cards': 'البطاقات', 'gal.table': 'الجدول', 'gal.overlays': 'النوافذ والقوائم والتنبيهات', 'gal.tokens': 'رموز التصميم', 'gal.primary': 'أساسي', 'gal.secondary': 'ثانوي', 'gal.plain': 'عادي', 'gal.destructive': 'حذف', 'gal.disabled': 'معطّل', 'gal.openDialog': 'فتح نافذة', 'gal.openMenu': 'فتح قائمة', 'gal.showToast': 'عرض تنبيه', 'gal.dialogTitle': 'تأكيد الإجراء', 'gal.dialogBody': 'تحصر هذه النافذة التركيز داخلها، وتُغلق بمفتاح Escape، وتعيد التركيز إلى الزر الذي فتحها.', 'gal.toast': 'تم عرض التنبيه.', 'gal.text': 'حقل نصي', 'gal.select': 'قائمة اختيار', 'gal.check': 'مربع اختيار', 'gal.switch': 'مفتاح تبديل', 'gal.seg': 'تحكم مقسّم', 'gal.error': 'حقل يحتوي على خطأ', 'gal.hint': 'يظهر النص المساعد هنا.', 'gal.cardTitle': 'عنوان البطاقة', 'gal.cardBody': 'تجمع البطاقات المحتوى المترابط بحد خفيف وزوايا مستديرة.', 'gal.ok': 'صالح', 'gal.warn': 'انتباه', 'gal.err': 'مشكلة', 'gal.info': 'معلومة', 'gal.neutral': 'محايد',
    'menu.item1': 'الإجراء الأول', 'menu.item2': 'الإجراء الثاني', 'menu.item3': 'إزالة',
    'notif.none': 'لا توجد تنبيهات جديدة.', 'notif.a': 'مثال: تمت إضافة جلسة إلى يوم الخميس.', 'notif.b': 'مثال: أحد الإشعارات يحتاج إلى انتباهك.',
    'inspector.title': 'التفاصيل',
  },
} as const;

export type MsgKey = keyof typeof DICT.en;

export function translate(lang: Lang, key: MsgKey, params?: Record<string, string | number>): string {
  let s: string = DICT[lang][key] ?? DICT.en[key] ?? key;
  if (params) for (const k of Object.keys(params)) s = s.replace(`{${k}}`, String(params[k]));
  return s;
}

export function localeFor(lang: Lang, digits: Digits): string {
  return lang === 'ar' ? `ar-u-ca-gregory-nu-${digits}` : `en-GB-u-ca-gregory-nu-${digits}`;
}

export function formatDate(iso: string, lang: Lang, digits: Digits, style: 'short' | 'long' | 'weekday' | 'day' = 'short'): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const opts: Intl.DateTimeFormatOptions =
    style === 'long' ? { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }
    : style === 'weekday' ? { weekday: 'short' }
    : style === 'day' ? { day: 'numeric' }
    : { day: 'numeric', month: 'short' };
  return new Intl.DateTimeFormat(localeFor(lang, digits), { ...opts, timeZone: 'UTC' }).format(dt);
}

export function formatTime(hhmm: string, lang: Lang, digits: Digits): string {
  const [h, m] = hhmm.split(':').map(Number);
  return new Intl.DateTimeFormat(localeFor(lang, digits), { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'UTC' }).format(new Date(Date.UTC(2027, 0, 1, h, m)));
}

export function formatNumber(n: number, lang: Lang, digits: Digits): string {
  return new Intl.NumberFormat(localeFor(lang, digits)).format(n);
}
