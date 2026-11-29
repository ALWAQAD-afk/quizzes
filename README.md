# quizzes

مستودع ثابت للاختبارات القصيرة وبنوك الأسئلة لمختلف المواد، منشور على GitHub Pages.

## الروابط

- فهرس الاختبارات: `https://alwaqad-afk.github.io/quizzes/`
- اختبار الحضارة الإسلامية — المنتصف: `https://alwaqad-afk.github.io/quizzes/hadara-midterm/`
- اختبار فقه المعاوضات: `https://alwaqad-afk.github.io/quizzes/fiqh-muawadat/`
- اختبار فقه المعاوضات — النسخة التجريبية: `https://alwaqad-afk.github.io/quizzes/fiqh-muawadat-v2/`
- دليل الاستخدام والمشاركة: `https://alwaqad-afk.github.io/quizzes/guide.html`
- المستودع: `https://github.com/ALWAQAD-afk/quizzes`

## البنية

```text
quizzes/
├── index.html
├── catalog.css
├── catalog.js
├── guide.html
├── .nojekyll
├── README.md
├── CONTRIBUTING.md
├── CHANGELOG.md
├── LICENSE
├── LICENSE-CONTENT
├── .github/
│   ├── PULL_REQUEST_TEMPLATE.md
│   └── ISSUE_TEMPLATE/
│       ├── quiz-error.yml
│       └── config.yml
├── shared/
│   ├── styles.css
│   ├── app.js
│   ├── styles-v2.css
│   └── app-v2.js
├── hadara-midterm/
│   ├── index.html
│   └── questions.js
├── fiqh-muawadat/
│   ├── index.html
│   └── questions.js
└── fiqh-muawadat-v2/
    ├── index.html
    └── questions.js
```

## الاستخدام السريع

1. افتح رابط الفهرس.
2. اختر الاختبار المطلوب.
3. أجب عن الأسئلة ثم اضغط «تسليم الاختبار».
4. راجع النتيجة والتعليلات، واستخدم «عرض الأخطاء فقط» عند الحاجة.
5. اضغط «إعادة الاختبار» لبدء محاولة جديدة.

تُحفظ الإجابات في `localStorage` داخل متصفح المستخدم، ولا تُرسل إلى أي خادم.

## النسخة التجريبية

الاختبار `fiqh-muawadat-v2/` نسخة معزولة لتجربة تحسينات الواجهة قبل اعتمادها في الاختبارات الأخرى:

- خريطة أسئلة للتنقل والتصفية.
- نمط تدريب ونمط اختبار، واختيار 20 أو 50 أو 100 سؤال بترتيب عشوائي.
- شريط تقدم وحفظ تلقائي ظاهر وتعليم الأسئلة للمراجعة.
- نتائج بنسبة مئوية وتقدير وتفصيل حسب الوحدة، وإعادة الأسئلة الخاطئة فقط.
- نسخ النتيجة وتنزيلها وطباعتها.
- وضع ليلي وتكبير للخط واختصارات لوحة مفاتيح.
- رابط للإبلاغ عن خطأ في السؤال.

تستخدم النسخة الملفين `shared/app-v2.js` و`shared/styles-v2.css`، بينما تبقى الاختبارات المعتمدة على `shared/app.js` و`shared/styles.css` دون تغيير في التجربة.

## إضافة اختبار جديد

1. أنشئ مجلدًا جديدًا في جذر المستودع باسم مميز، مثل `subject-exam/`.
2. ضع داخل المجلد ملفين فقط:
   - `index.html`
   - `questions.js`
3. اربط الملفات المشتركة بمسارات نسبية:

```html
<link rel="stylesheet" href="../shared/styles.css">
<script src="./questions.js"></script>
<script src="../shared/app.js"></script>
```

4. استخدم مفتاح تخزين فريدًا داخل `questions.js`، مثل:

```js
window.QUIZ_META = {
  title: "اسم الاختبار",
  storageKey: "quiz_subject_exam_v1",
  total: 100
};
```

5. أضف عنصرًا جديدًا في `index.html` الرئيسي داخل قائمة الاختبارات، مع `data-storage-key` و`data-total` إذا أردت ظهور شارة المتابعة وآخر نتيجة.

`shared/app.js` لم يعد يفرض عددًا محددًا من الأسئلة، ويقبل أي عدد صحيح ابتداءً من سؤال واحد.

التفاصيل الكاملة في [دليل المساهمة](./CONTRIBUTING.md) و[دليل الاستخدام والمشاركة](./guide.html).

## الحوكمة والمساهمة

- [دليل المساهمة](./CONTRIBUTING.md): طريقة إضافة اختبار، قواعد البيانات، والتحقق المحلي.
- [قالب طلب السحب](./.github/PULL_REQUEST_TEMPLATE.md): قائمة تحقق قبل الإرسال.
- [قالب بلاغ خطأ في سؤال](./.github/ISSUE_TEMPLATE/quiz-error.yml): لتحديد السؤال والإجابة المقترحة والدليل.
- [سجل التغييرات](./CHANGELOG.md): ملخص التغييرات المهمة.

## الترخيص

- الكود المصدري (HTML وCSS وJavaScript): [MIT](./LICENSE).
- المحتوى التعليمي (الأسئلة والخيارات والإجابات والتعليلات): [CC BY-NC-SA 4.0](./LICENSE-CONTENT).

## ملاحظات

- جميع المسارات الداخلية نسبية لتعمل محليًا وعلى GitHub Pages.
- لا تُرفع نسخ JSON مكررة أو ملفات مسودات أو ملفات PDF.
- عند فتح الفهرس محليًا قد يعرض المتصفح محتويات المجلد عند النقر على رابط الاختبار؛ افتح `index.html` داخل المجلد. على GitHub Pages يعمل رابط المجلد مباشرة.
- النتائج محلية لكل متصفح، ولا يراها المعلم تلقائيًا.
