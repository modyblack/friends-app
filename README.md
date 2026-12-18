# 🎉 هدية السنة الجديدة — السيرفر

الفولدر ده فيه كل حاجة: صفحتك زي ما هي، وسيرفر صغير بيحفظ الأسماء، وصفحة تشوف فيها الأسماء اللي اتسجلت.

## إيه اللي جوه الفولدر؟

```
friends-app/
├── server.js          ← السيرفر كله هنا (معلّق بالعربي سطر سطر)
├── package.json       ← قائمة المكتبات
├── .env.example       ← نموذج الإعدادات السرية (تنسخه وتسميه .env)
├── .gitignore         ← بيقول لـ git ما يرفعش .env ولا node_modules
├── PATCH.md           ← التعديل الصغير اللي في صفحة HTML (لو حبيت تعيده)
└── public/
    └── index.html     ← صفحتك (هي هي، بس فيها ١٤ سطر بيبعتوا الاسم للسيرفر)
```

---

## قبل ما تبدأ

- نزّل **Node.js** (نسخة LTS) من [nodejs.org](https://nodejs.org) — دوس Next Next وخلاص.
- افتح Terminal (ماك/لينكس) أو CMD (ويندوز) جوه مجلد `friends-app`.
  - على ويندوز: افتح المجلد في الفايل إكسبلورر، اكتب `cmd` في شريط العنوان، ودوس Enter.

---

## الخطوة ١ — نزّل المكتبات

```bash
npm install
```

الأمر ده بيقرا `package.json` وينزّل المكتبات التلاتة في مجلد `node_modules`. هتاخد نص دقيقة أول مرة بس.

---

## الخطوة ٢ — اعمل حساب MongoDB Atlas (مجاني)

1. افتح <https://www.mongodb.com/cloud/atlas/register> واعمل حساب (بجوجل أو بالإيميل).
2. هيطلب منك تعمل **Cluster** أول ما تدخل:
   - اختار **Free** (اسمها دلوقتي "Free"، وكان اسمها **M0** قبل كده).
   - سيبها على **AWS** والمنطقة الأقرب لك (مثلاً `Frankfurt` أو `Ireland`).
   - دوس **Create** واستنى ١–٣ دقايق لحد ما تعمل.
   - لو سألك عن "Sample dataset" اختار **No** (إحنا مش محتاجينه).
3. من القايمة اللي على الشمال: **Security → Database Access**
   - دوس **Add New Database User**.
   - **Authentication Method:** Password.
   - اكتب **Username** (مثلاً `mohab`) و **Password** — دوس **Autogenerate** وانسخ الباسورد واحفظه عندك.
     > مهم: خلي الباسورد حروف وأرقام إنجليزي بس. لو فيه رموز زي `@` أو `:` أو `?` هتحتاج تشفيرها في اللينك، وده وجع دماغ مش محتاجه.
   - **Database User Privileges:** سيبها زي ما هي (**Read and write to any database**).
   - دوس **Add User**.
4. من نفس القايمة: **Security → Network Access**
   - دوس **Add IP Address**.
   - اختار **Allow Access from Anywhere** (هيحط `0.0.0.0/0` لوحده).
   - دوس **Confirm**.
   > ليه "من أي مكان"؟ لأن Render بيغيّر عنوان السيرفر بتاعه، فلو قفلتها على IP واحد، الموقع هيتقفل في وشك بعد النشر.
5. ارجع لصفحة الـ Cluster، دوس **Connect** → اختار **Drivers** → هتلاقي لينك شكله كده:

   ```
   mongodb+srv://mohab:<db_password>@cluster0.ab1cd.mongodb.net/?retryWrites=true&w=majority
   ```

   انسخه. ده هو الـ **connection string**.

6. عدّل اللينك حاجة واحدة بس: بدّل `<db_password>` بالباسورد الحقيقي (من غير الأقواس `<>`).

   النتيجة النهائية شبه كده:

   ```
   mongodb+srv://mohab:MyPass12345@cluster0.ab1cd.mongodb.net/?retryWrites=true&w=majority
   ```

   > اسم الداتابيز (`friends2027`) مش لازم تحطه في اللينك — الكود نفسه هو اللي بيختاره، وانت تقدر تغيّره من `server.js` (المتغير `DB_NAME`). وعمرك ما محتاج تعمل الداتابيز بنفسك: MongoDB بتعملها أول ما تحفظ أول اسم.

---

## الخطوة ٣ — اعمل ملف `.env`

1. في مجلد المشروع، اعمل نسخة من `.env.example` وسميها `.env` (بالنقطة في الأول، ومن غير `.example`).
   - على ويندوز: كليك يمين → New → Text Document → سميه `.env.` (بالنقطة في الآخر، ويندوز هيشيلها).
   - أو من الـ Terminal: `copy .env.example .env` (ويندوز) / `cp .env.example .env` (ماك ولينكس).
2. افتحه بأي محرر (Notepad أو VS Code) واملأه:

   ```env
   MONGODB_URI=mongodb+srv://mohab:MyPass12345@cluster0.ab1cd.mongodb.net/?retryWrites=true&w=majority
   ADMIN_PASSWORD=كلمة-سر-من-عندك
   PORT=3000
   ```

   > ملف `.env` ده فيه أسرارك. عشان كده `.gitignore` بيمنع رفعه على GitHub. عمرك ما تحطه في رسالة أو صورة.

---

## الخطوة ٤ — شغّل السيرفر على جهازك

```bash
node server.js
```

المفروض تشوف:

```
🚀 السيرفر شغال على البورت 3000
   الصفحة:      http://localhost:3000/
   صفحة الأسماء: http://localhost:3000/admin
✅ اتصلنا بـ MongoDB — الداتابيز: friends2027
```

- لو ظهرت `⚠️ MONGODB_URI مش موجود` يبقى ملف `.env` مش موجود أو مش مظبوط (اتأكد إنه جنب `server.js` بالظبط).
- لو ظهرت `⚠️ الاسم ما اتحفظش` مع أول اسم، شوف قسم **مشاكل شائعة** تحت.

---

## الخطوة ٥ — جرّب الفورم

1. افتح <http://localhost:3000> — الصفحة بتاعتك هتظهر زي ما هي.
2. اكتب اسمك ودوس **يلا بينا** → الكارت بيظهر على طول، والاسم بيتبعت للسيرفر في الخلفية.
3. في الـ Terminal هتلاقي سطر: `📥 اتسجل اسم جديد: ...`

> جرّب تقفل السيرفر (Ctrl + C) وتفتح الصفحة تاني وتكتب اسم: **الكارت هيظهر عادي**، والاسم بس هو اللي مش هيتسجل. الصفحة عمرها ما هتقف بسبب السيرفر.

---

## الخطوة ٦ — صفحة الأسماء `/admin`

افتح <http://localhost:3000/admin> → المتصفح هيطلب **يوزر وباسورد**:

- **اليوزر:** أي حاجة (مثلاً `admin` أو سيبها فاضية).
- **الباسورد:** اللي كتبته في `ADMIN_PASSWORD`.

هتلاقي الأسماء كلها، الأحدث الأول، ومعاها التاريخ بتوقيت القاهرة، والعدد الإجمالي فوق.

---

## الخطوة ٧ — ارفع الكود على GitHub

```bash
git init
git add .
git commit -m "أول نسخة"
```

بعدين اعمل Repository جديد على GitHub وارفع:

```bash
git remote add origin https://github.com/USERNAME/friends-app.git
git branch -M main
git push -u origin main
```

> اتأكد إن `.env` مش ظاهر في GitHub. لو ظهر، يبقى `.gitignore` مش موجود — وقّف وامسح الملف من الـ repo قبل ما تكمل.

---

## الخطوة ٨ — ارفع على Render

1. افتح <https://render.com> واعمل حساب بجوجل أو GitHub.
2. دوس **New +** → **Web Service**.
3. اختار **Build and deploy from a Git repository** → اربط حساب GitHub → اختار الـ repo بتاعك.
4. املأ البيانات:
   - **Name:** أي اسم (هيبقى جزء من اللينك، مثلاً `ny2027-mohab`).
   - **Region:** أقرب منطقة (Frankfurt).
   - **Branch:** `main`.
   - **Root Directory:** سيبها فاضية (لو المشروع كله في الـ repo).
   - **Runtime:** `Node`.
   - **Build Command:** `npm install`
   - **Start Command:** `node server.js`
   - **Instance Type:** `Free`.
5. انزل تحت عند **Environment Variables** وضيف اتنين (نفس اللي في `.env`، بس **من غير** PORT — Render بيحدده لوحده):
   - `MONGODB_URI` = اللينك الكامل
   - `ADMIN_PASSWORD` = كلمة السر
6. دوس **Create Web Service** واستنى الـ deploy يخلص (٢–٤ دقايق أول مرة).
7. هيديك لينك شكله `https://ny2027-mohab.onrender.com` — ده اللينك اللي تبعته لأصحابك.

> **ملاحظة مهمة عن النسخة المجانية:** السيرفر بينام بعد **١٥ دقيقة** من غير زيارات. أول واحد يفتح اللينك بعد النوم هيستنى من ٣٠ لـ ٦٠ ثانية لحد ما يصحى، وبعد كده بيبقى سريع. عشان كده قبل ما تبعته لحد، افتح اللينك انت الأول وصحّيه.

> **ملاحظة عن الباسورد:** صفحة `/admin` بتستخدم HTTP Basic auth. على Render اللينك `https` فالباسورد مش بيتشاف. على جهازك (http) عادي، دي تجربة محلية بس.

---

## مشاكل شائعة

| المشكلة | السبب | الحل |
| --- | --- | --- |
| `Cannot find module 'express'` | المكتبات مش منزّلة | `npm install` جوه مجلد المشروع |
| `⚠️ MONGODB_URI مش موجود` | ملف `.env` مش موجود أو الاسم غلط | اتأكد إن الملف اسمه `.env` بالظبط وجنب `server.js` |
| `Authentication failed` | الباسورد في اللينك غلط | بدّل `<db_password>` بالباسورد الحقيقي، ولو فيه رموز غيّر الباسورد لحروف وأرقام |
| `Could not connect to any servers` / timeout | الـ IP مش مسموح | Network Access → Allow Access from Anywhere |
| `/admin` بيرجّع "محتاج الباسورد" ومش بيفتح | `ADMIN_PASSWORD` فاضي | حطه في `.env` وشغّل السيرفر تاني |
| الأسماء بتتسجل على جهازك ومش على Render | المتغيرات مش متضافة | Render → Environment → ضيف `MONGODB_URI` و `ADMIN_PASSWORD` → Save (بيعمل deploy لوحده) |
| صفحة قديمة ظاهرة | كاش المتصفح | `Ctrl + Shift + R` |

---

## ليه استخدمنا `mongodb` ومش `mongoose`؟

- `mongoose` بيضيف طبقة فوق الداتابيز (Schemas و Models). حلو لما المشروع يكبر، بس هنا هتتعلم **إيه اللي بيحصل فعلاً** لما تحفظ حاجة.
- مع `mongodb` (المكتبة الرسمية) بتشوف كل خطوة: `connect` → `db` → `collection` → `insertOne`. مفيش حاجة سحرية.
- ودي نفس المكتبة اللي MongoDB نفسها بتوريك كودها في **Connect → Drivers**، فاللي هتقراه في الدوكيومنتيشن هو هو اللي في `server.js`.

---

## فين تعدّل الكلام العربي؟

في `public/index.html`، أول الـ `<script>` فيه بلوك معلّم:

```
✏️ الكلام العربي اللي بتعدّله — كله من هنا وبس
```

فيه ٤ ثوابت: `GREET_TITLE` و `SPECIAL_NAMES` و `SPECIAL_LINE` و `GENERIC_LINE`.
عدّلهم واعمل refresh — مش محتاج تلمس أي حاجة تانية.
