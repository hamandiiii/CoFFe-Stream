# CoFFe House — Build & Install Guide
# دليل البناء والتثبيت

هذا الملف يشرح طريقة تثبيت التطبيق على المنصات الموجودة في السورس، وطريقة بنائه من المصدر.

> الاسم في السورس: `CoFFe House` (Expo / React Native)  
> رابط الإصدارات الرسمية: https://github.com/hamandiiii/CoFFe-Stream/releases  
> صفحة الهبوط: https://coffe-house-stream.pages.dev/

---

## 1) المنصات المتوفرة في السورس

| المنصة | الحالة في السورس | طريقة التثبيت للمستخدم | طريقة البناء |
|---|---|---|---|
| Android | ✅ (Expo + مجلد `android/`) | تثبيت ملف `APK` | `npm run android:apk` أو Gradle |
| iOS | ✅ (Expo + مجلد `ios/`) | تثبيت ملف `IPA` غير موقّع عبر Sideload | `npm run ios:ipa` (macOS) |
| Windows | ✅ (Electron داخل `desktop/`) | تثبيت `MSI/NSIS` | `npm run dist:msi` داخل `desktop` |
| Web (تطبيق الويب) | ✅ (Expo Web) | فتح نسخة الويب | `npx expo export --platform web ...` |
| Landing Page | ✅ (مجلد `landing/`) | موقع ثابت | `npm run build:landing` |
| macOS | ⚠️ سكربتات موجودة في السورس | Build من المصدر | `npm run macos` / `npm run macos:dmg` |

---

## 2) تحميل النسخ الجاهزة (الأسهل)

1. افتح صفحة الإصدارات:
   - https://github.com/hamandiiii/CoFFe-Stream/releases
2. حمّل الملف المناسب لجهازك:
   - Android: ملف `.apk`
   - iOS: ملف `.ipa` (غير موقّع)
   - Windows: ملف `.msi` أو `.exe` (حسب الإصدار المنشور)

---

## 3) تثبيت Android APK

### على الجوال (الطريقة العادية)
1. حمّل ملف `APK` من صفحة Releases.
2. افتح الملف من مدير الملفات/المتصفح.
3. إذا ظهرت رسالة أمان:
   - فعّل **Install unknown apps** / **السماح من هذا المصدر** للمتصفح أو مدير الملفات.
4. اضغط **Install** ثم **Open**.

### تحديث نسخة قديمة
- ثبّت النسخة الجديدة فوق القديمة (عادة بدون حذف البيانات) طالما نفس توقيع/نفس حزمة التطبيق.
- إذا فشل التحديث بسبب توقيع مختلف: خذ نسخة احتياطية من بياناتك ثم احذف النسخة القديمة وثبّت الجديدة.

### ملاحظات
- قد يحتاج Android صلاحية الإشعارات (للتذكيرات) وصلاحية التخزين/الوصول للملفات حسب إصدار النظام.
- إذا كان ملف APK تالف/لم يكتمل تحميله: أعد التحميل وتأكد من الحجم.

---

## 4) تثبيت iOS (IPA غير موقّع / Sideload)

ملف iOS في هذا المشروع يتم بناؤه كـ **IPA غير موقّع** (unsigned) للاستخدام عبر أدوات sideload.

### المتطلبات
- جهاز iPhone/iPad.
- كمبيوتر (Windows/macOS) أو أداة توقيع مناسبة.
- أداة مثل:
  - **AltStore** (شائع)
  - **Sideloadly** (شائع على Windows)
  - **SideStore** (حسب الإعداد)

> أسماء الأدوات قد تختلف حسب طريقتك، لكن الفكرة نفسها: إعادة توقيع + تثبيت.

### خطوات عامة (AltStore / Sideloadly)
1. حمّل ملف `CoFFeHouse-<version>.ipa` من Releases.
2. ثبّت أداة sideload على الكمبيوتر وسجّل دخول Apple ID داخل الأداة (حساب Apple مجاني يكفي عادة).
3. وصّل الجهاز بالكابل (أو حسب طريقة الأداة).
4. اختر ملف IPA وقم بتثبيته.
5. على iPhone:
   - اذهب إلى **Settings > General > VPN & Device Management** (أو Device Management)
   - اضغط **Trust** لحساب المطور/التوقيع.
6. افتح التطبيق.

### قيود مهمة على iOS
- نسخة Apple ID مجانية عادة تحتاج **إعادة توقيع كل 7 أيام**.
- بعض الميزات قد تختلف عن نسخة متجر App Store بسبب قيود iOS.
- هذا المشروع لا يقدّم توقيع App Store/Enterprise ضمن السورس نفسه.

---

## 5) تثبيت Windows (Desktop)

نسخة Windows مبنية باستخدام **Electron** وتحمّل واجهة الويب المصدّرة (`dist-web`) داخل التطبيق.

### تثبيت نسخة جاهزة
1. حمّل ملف التثبيت من Releases (`.msi` أو `.exe`).
2. شغّل المثبّت.
3. أكمل خطوات التثبيت ثم افتح **CoFFe House** من قائمة Start أو سطح المكتب.

### ملاحظات Windows
- إذا ظهر SmartScreen: اضغط **More info** ثم **Run anyway** (فقط إذا الملف من مصدر رسمي).
- إعدادات/بيانات التطبيق تُحفظ محليًا على الجهاز.

---

## 6) Web / PWA / Landing

### للمستخدم
- صفحة الهبوط: https://coffe-house-stream.pages.dev/
- المعاينة (Demo): https://coffe-house-stream.pages.dev/demo/
- صفحة التنزيل: https://coffe-house-stream.pages.dev/download/

### ملاحظة
- نسخة الويب/المعاينة ليست بديلًا كاملًا عن تطبيق الجوال في كل الميزات (مثل بعض ميزات التذكيرات/التشغيل المحلي حسب المنصة).

---

## 7) البناء من المصدر (للمطورين)

## المتطلبات الأساسية
- **Node.js 22+** (موصى به، نفس CI)
- **npm**
- **Git**
- ملف بيئة `.env` (انسخ من `.env.example`)

### إعداد المشروع
```bash
git clone https://github.com/hamandiiii/CoFFe-Stream.git
cd CoFFe-Stream
npm ci
cp .env.example .env   # على Windows PowerShell: Copy-Item .env.example .env
```

> عدّل قيم `.env` (خصوصًا `EXPO_PUBLIC_TMDB_API_KEY` / `TMDB_API_KEY`) قبل البناء.

---

## 8) أوامر التشغيل/البناء السريعة

### تشغيل المشروع (Dev)
```bash
npm run start         # Expo dev server
npm run web           # Expo web dev
npm run android       # تشغيل على Android (جهاز/محاكي)
npm run ios           # تشغيل على iOS (macOS فقط)
```

### بناء Android (APK Release محلي)
```bash
npm run android:apk
```
- هذا الأمر يشغّل: `expo run:android --variant release`
- يتطلب Android SDK + JDK + جهاز/محاكي أو بيئة Android جاهزة.
- مسار الـ APK عادة يكون داخل:
  - `android/app/build/outputs/apk/release/`

### بناء iOS IPA (غير موقّع، macOS فقط)
```bash
npm run ios:ipa
```
- هذا الأمر يشغّل السكربت: `scripts/build-ios-ipa.sh`
- المخرجات المتوقعة:
  - `build/CoFFeHouse.ipa`
- المتطلبات:
  - macOS + Xcode + CocoaPods
  - إعدادات iOS في `ios/`
  - ملف `.env` يحتوي مفاتيح TMDB المطلوبة

### بناء Web Export (لنسخة الويب/سطح المكتب)
```bash
npx expo export --platform web --output-dir dist-web --clear
```

### بناء صفحة الهبوط (Landing)
```bash
npm run build:landing
npm run check:landing
```

### بناء Windows Desktop (MSI / NSIS)
> يجب أولاً إنشاء `dist-web` لأن نسخة سطح المكتب تعتمد عليه.

```bash
# 1) تصدير الويب
npx expo export --platform web --output-dir dist-web --clear

# 2) بناء تطبيق سطح المكتب
cd desktop
npm ci
npm run dist:msi      # MSI
# أو
npm run dist:nsis     # NSIS EXE installer
```

مخرجات البناء تكون عادة داخل:
- `desktop/release/`

### macOS (من السورس)
يوجد سكربتات في المشروع:
```bash
npm run macos
npm run macos:dmg
```
> قد تحتاج بيئة macOS مناسبة (Xcode/أدوات Apple) حسب جهازك.

---

## 9) GitHub Actions (بناء تلقائي)

داخل `.github/workflows/` توجد workflows للبناء، منها:
- `build.yml`
- `build-ios.yml`
- `ios-ipa.yml`
- `ci.yml`

استخدامها يكون عادة عبر:
- `workflow_dispatch` (تشغيل يدوي من GitHub Actions)
- أو عند Push/Tag حسب إعداد كل workflow

### أسرار مطلوبة (Secrets) للبناء في CI
غالبًا ستحتاج:
- `TMDB_API_KEY`
- (اختياري) `EXPO_PUBLIC_WYZIE_API_KEY`

---

## 10) استكشاف الأخطاء (مشاكل شائعة)

### Android
- **فشل التثبيت**: تأكد من تفعيل "Install unknown apps".
- **Package conflict / signature mismatch**: احذف النسخة القديمة (بعد أخذ نسخة احتياطية) إذا كانت موقعة بتوقيع مختلف.
- **Build فشل محليًا**: تأكد من Android Studio / SDK / JDK ومسارات البيئة.

### iOS
- **Untrusted Developer**: فعّل Trust من إعدادات الجهاز.
- **التطبيق توقف بعد أيام**: طبيعي مع توقيع مجاني (7 أيام)؛ أعد التثبيت/التوقيع.
- **فشل build**: تأكد من Xcode/CocoaPods وإصدار macOS المناسب.

### Windows
- **SmartScreen منع التشغيل**: تحقق أن الملف من Releases الرسمية.
- **شاشة فارغة بعد build**: تأكد أنك صدّرت `dist-web` قبل بناء `desktop`.

---

## 11) ملاحظات أمان مهمة

- لا ترفع ملف `.env` إلى GitHub.
- لا تشارك مفاتيح API الخاصة بك.
- حمّل ملفات التثبيت فقط من المصادر الرسمية للمشروع (GitHub Releases / موقع المشروع).
