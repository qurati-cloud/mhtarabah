# تدقيق المشروع — حالة فعلية من المستودع

آخر تحديث: 2026-12-09 (الحزمة 1). المرجع هو الكود في `main` لا تقارير المحادثات.
تشغيل الفحوص: `npm test` (فحص بناء جملة كل السكربتات + كل الاختبارات). لا توجد خطوة بناء؛ الموقع ملفات ثابتة على GitHub Pages.

## خريطة الأقسام والمسارات الفعلية

| القسم | الصفحة | الملفات | الحفظ |
|---|---|---|---|
| القرآن الكريم | `quran-menu.html`، `quran.html`، `quran-listen.html`، `quran-live.html`، `quran-quiz.html` | `quran-quiz/` | `mushaf-*` محليًا؛ اختبار الحفظ عبر `auth/progress.js` |
| الألعاب (قائمة) | `games.html` | — | — |
| سباق النجوم (Runner) + الكاراج | `runner.html`، `runner-online.html` | `runner/` | `mh_runner_record_v1` سحابيًا لكل طفل؛ إعدادات الكاراج `siteContent/runner-garage` |
| ألوان المرفأ (فرز الماء) | `colors.html` | `colors/` | `mh-colors-v1` محليًا **لكل طفل** (منذ الحزمة 1) |
| مدينة محمد وحبيبة (رحّالة) | `city.html`، `city-characters.html` | `city/` | `mh-city-save-v1` سحابيًا مع نسخة محلية وكشف تعارض (`city/save.mjs`) |
| بناء (نبني حارتنا) | `neighborhood.html` | `neighborhood/` | `mh-neighborhood-*` محليًا **لكل طفل** (منذ الحزمة 1) |
| طائرة | `flight.html` | `arcade/` | `mh_flight_endless_record_v1` سحابيًا |
| غواصة | `submarine.html` | `arcade/` | `mh_submarine_endless_record_v1` سحابيًا |
| مغامرات ١ | `jump.html` | — | `mh_platform_hurdles_v1` / `mh_obstacles_v1` |
| مغامرات ٢ (3D) | `adventure-preview.html` | `adventure/` | `mh_adventure_3d_v1` |
| عمليات / مسائل / عواصم | `math.html`، `word-problems.html`، `games.html` | `*.json` | مفاتيح `mh_*_v1` سحابيًا |
| المكتبة | `library.html`، `library-admin.html` | `library-assets.js` | `mh-library-v1` |
| التلفزيون والإذاعة | `radio.html`، `videos.html` | — | إعدادات في `siteContent` |
| الصلاة، الأوراد، اليوميات | `prayer.html`، `awrad.html`، `daily.html` | — | سحابيًا |
| الحسابات | `login.html`، `parental.html`، `delete-account.html`، `admin.html` | `auth/`، `release/deletion-worker.mjs` | Firestore |

## ما ثبت بالفحص في هذه الحزمة
- كل الصفحات الـ36 تُحمَّل في Chromium دون أخطاء JavaScript (خدمات Google/Firebase الخارجية محجوبة في بيئة الفحص فلم تُختبر).
- كل مراحل فرز الماء الألف قابلة للحل: الحل المخزن لكل مرحلة يُعاد تشغيله آليًا وينهي اللغز (`tests/water-sort-levels.test.mjs`).
- قواعد Firestore تفصل بيانات كل أسرة (`ownsFamily`) وتقصر الأدوار على `admin/editor/user`، ولا يكتب المحرر إعدادات المكتبة والمغامرات.

## فجوات معروفة (غير مكتملة حتى يثبت العكس)
1. **فرز الماء والبناء لا يُزامنان سحابيًا**: صار الحفظ مستقلًا لكل طفل على الجهاز، لكن المزامنة عبر الأجهزة تحتاج إضافة المفاتيح إلى `firestore.rules` **ونشر القواعد** من Firebase Console (لا تملك هذه البيئة صلاحية النشر).
2. مراحل البناء الألف: الأهداف مولّدة بصيغة (`stageGoal`) ضمن 5 أنواع و6 بيئات؛ لا يوجد بعد اختبار قابلية إنجاز يحاكي البناء بالموارد المتاحة.
3. صور مرجعية مفقودة لها بدائل تلقائية: `runner/featured-hurdles.png`، `habiba-run/jump/duck.png`، `arcade/*-submarine-full.png`.
4. لا اختبارات آلية بعد لـ: Runner، الغواصة، الطائرة، المغامرات، القرآن، المكتبة، الإذاعة، قواعد Firestore (تحتاج محاكي Firebase).
5. النسخ الاحتياطي اليومي والاستعادة، اختبار جهازين، اختبار Android فعلي، Google Play: لم تُختبر في هذه البيئة.
6. طلب الدمج المفتوح `codex/quran-memorization` (رقم 2) لم يُدمج؛ لم يُتخذ قرار بشأنه.

## الحزمة 2 — اختبار قواعد Firestore (2026-12-10)
- أضيف `tests/rules/firestore.rules.test.mjs`: تسع حالات على محاكي Firestore المحلي (لا يلمس بيانات حقيقية): عزل الأسر، منع غير الموثّقين، قائمة مفاتيح التقدم، ملفات الأطفال وحذفها، الأدوار، محتوى الموقع للمحرر، طلبات حذف الحساب، أرقام Runner القياسية. النتيجة: 9/9 ناجحة.
- أضيفت مفاتيح فرز الماء والبناء إلى قائمة المفاتيح المسموحة في `firestore.rules`. **تحتاج نشر القواعد من Firebase Console** قبل وصل اللعبتين بالمزامنة السحابية.
- التشغيل: `npm install` ثم `npm run test:rules` (يتطلب Java).
