# بنك الحظ 3D FANTASY PRO — إعادة بناء

## الملفات
- `index.html` واجهة القائمة وشاشة اللعب.
- `style.css` التصميم المتجاوب.
- `src/game.js` مشهد Three.js وقواعد اللعب.
- `assets/menu-reference.png` و`assets/board-reference.png` الصور المرجعية المعتمدة.
- `.github/workflows/build-apk.yml` بناء APK عبر GitHub Actions.

## التشغيل محليًا
يتطلب Node.js واتصال إنترنت لتحميل Three.js من jsDelivr:
```bash
npm install
npm run build
npx cap add android
npx cap sync android
```

## بناء APK
ارفع المشروع إلى GitHub ثم افتح Actions وشغّل `Build Bank Al Hazz Android APK`.
سيظهر APK داخل Artifacts باسم `BANK-AL-HAZZ-ANDROID-APK`.

## ملاحظات النسخة الأولى
هذه حزمة أساس قابلة للتشغيل والتطوير وليست إصدارًا نهائيًا مختبرًا. المجسمات والشخصيات مصنوعة برمجيًا داخل Three.js، والصور المرفقة تستخدم كمرجع بصري وخلفية للقائمة. يلزم اختبار اللعب على جهاز Android فعلي وتحسين النماذج والرسوميات والصوت قبل النشر.
