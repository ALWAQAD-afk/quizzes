# quizzes

مستودع ثابت للاختبارات القصيرة وبنوك الأسئلة لمختلف المواد، منشور على GitHub Pages.

## الروابط

- فهرس الاختبارات: `https://alwaqad-afk.github.io/quizzes/`
- اختبار الحضارة الإسلامية — المنتصف: `https://alwaqad-afk.github.io/quizzes/hadara-midterm/`
- اختبار فقه المعاوضات: `https://alwaqad-afk.github.io/quizzes/fiqh-muawadat/`
- دليل الاستخدام والمشاركة: `https://alwaqad-afk.github.io/quizzes/guide.html`
- المستودع: `https://github.com/ALWAQAD-afk/quizzes`

## البنية

```text
quizzes/
├── index.html
├── catalog.css
├── guide.html
├── .nojekyll
├── shared/
│   ├── styles.css
│   └── app.js
├── hadara-midterm/
│   ├── index.html
│   └── questions.js
└── fiqh-muawadat/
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
  storageKey: "quiz_subject_exam_v1"
};
```

5. أضف عنصرًا جديدًا في `index.html` الرئيسي داخل قائمة الاختبارات.

التفاصيل الكاملة في [دليل الاستخدام والمشاركة](./guide.html).

## ملاحظات

- جميع المسارات الداخلية نسبية لتعمل محليًا وعلى GitHub Pages.
- لا تُرفع نسخ JSON مكررة أو ملفات مسودات أو ملفات PDF.
- عند فتح الفهرس محليًا قد يعرض المتصفح محتويات المجلد عند النقر على رابط الاختبار؛ افتح `index.html` داخل المجلد. على GitHub Pages يعمل رابط المجلد مباشرة.
- النتائج محلية لكل متصفح، ولا يراها المعلم تلقائيًا.
