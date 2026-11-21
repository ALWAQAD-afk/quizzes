# quizzes

مستودع ثابت للاختبارات القصيرة وبنوك الأسئلة لمختلف المواد، منشور على GitHub Pages.

## البنية

```text
quizzes/
├── index.html
├── catalog.css
├── .nojekyll
├── shared/
│   ├── styles.css
│   └── app.js
└── hadara-midterm/
    ├── index.html
    └── questions.js
```

## الاختبار الحالي

- الاسم: اختبار الحضارة الإسلامية — المنتصف
- عدد الأسئلة: 100
- الرابط: `https://alwaqad-afk.github.io/quizzes/hadara-midterm/`
- مفتاح التخزين المحلي: `quiz_hadara_midterm_v1`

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

## ملاحظات

- جميع المسارات نسبية لتعمل محليًا وعلى GitHub Pages.
- لا تُرفع نسخ JSON مكررة أو ملفات مسودات أو ملفات PDF.
- عند فتح الفهرس محليًا قد يعرض المتصفح محتويات المجلد عند النقر على رابط الاختبار؛ افتح `index.html` داخل المجلد. على GitHub Pages يعمل رابط المجلد مباشرة.
