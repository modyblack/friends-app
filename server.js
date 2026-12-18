/* ============================================================
   server.js
   السيرفر بتاع صفحة هدية السنة الجديدة.

   بيعمل ٣ حاجات:
   1) بيقدّم صفحة الهدية نفسها (public/index.html) على /
   2) بياخد الاسم من الفورم ويحفظه في MongoDB على /api/name
   3) بيعرضلك كل الأسماء اللي اتسجلت على /admin (بباسورد)
   ============================================================ */

/* ------------------------------------------------------------
   1) المكتبات اللي هنستخدمها
   ------------------------------------------------------------ */

// dotenv: بيقرا ملف .env ويحط اللي جواه في process.env
// (عشان الباسورد ولينك الداتابيز ما يبقوش مكتوبين في الكود)
require("dotenv").config();

// express: المكتبة اللي بتعمل السيرفر والمسارات (routes)
const express = require("express");

// MongoClient: الباب اللي بندخل بيه على الداتابيز
const { MongoClient } = require("mongodb");

// path: بيساعدنا نجيب مسار مجلد public صح على ويندوز وماك ولينكس
const path = require("path");

/* ------------------------------------------------------------
   2) الإعدادات (أرقام وأسماء ثابتة)
   ------------------------------------------------------------ */

// بنعمل "تطبيق" express — كل حاجة هنتعلمها هتتضاف على المتغير ده
const app = express();

// البورت: على Render بيتحدد لوحده، وعلى جهازك هيبقى 3000
const PORT = process.env.PORT || 3000;

// لينك الداتابيز — جاي من ملف .env
const MONGODB_URI = process.env.MONGODB_URI || "";

// باسورد صفحة /admin — جاي من ملف .env
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "";

// اسم الداتابيز اللي هنشتغل عليها جوه الـ cluster
// (أي اسم تحبه، مش لازم تعمله بنفسك — MongoDB بتعمله أول ما تكتب فيه)
const DB_NAME = "friends2027";

// اسم الـ collection اللي الأسماء هتتحفظ جواها
// (فكّرها زي "جدول" جوه الداتابيز)
const COLLECTION_NAME = "names";

// أقصى طول للاسم — نفس الرقم اللي في الفورم (maxlength="40")
const MAX_NAME_LENGTH = 40;

/* ------------------------------------------------------------
   3) حاجات express اللي بتشتغل على كل طلب
   ------------------------------------------------------------ */

// بيخلي السيرفر يفهم الـ JSON اللي جاي في body الطلبات
// من غيره req.body هيفضل فاضي
app.use(express.json());

// بيقدّم أي ملف جوه مجلد public زي ما هو
// يعني public/index.html بيبقى على / ، وأي صورة تحطها هتشتغل على طول
app.use(express.static(path.join(__dirname, "public")));

/* ------------------------------------------------------------
   4) الاتصال بالداتابيز
   ------------------------------------------------------------ */

// هنا بنحفظ الاتصال بعد ما يتفتح أول مرة، عشان نستخدمه كل مرة
let client = null; // الاتصال نفسه
let namesCollection = null; // الـ collection اللي فيها الأسماء

// الدالة دي بترجّع لنا الـ collection
// أول مرة بتفتح الاتصال، وبعد كده بترجّع اللي محفوظ على طول
async function getCollection() {
  // لو متصلين خلاص، مفيش داعي نعيد الاتصال
  if (namesCollection) return namesCollection;

  // لو مفيش لينك في .env، مش هنعرف نتصل — بنوقف ونقول السبب
  if (!MONGODB_URI) {
    throw new Error("MONGODB_URI مش موجود — حطه في ملف .env");
  }

  // بنجهز الاتصال بالـ cluster
  // serverSelectionTimeoutMS = لو الداتابيز مردتش في 8 ثواني، بلّغني بخطأ
  // (من غيرها ممكن الطلب يستنى 30 ثانية وده بيخلي الصفحة تعلّق)
  const newClient = new MongoClient(MONGODB_URI, {
    serverSelectionTimeoutMS: 8000,
  });

  try {
    // بنفتح الاتصال فعلاً
    await newClient.connect();
  } catch (error) {
    // المحاولة فشلت: بنقفلها عشان ما نسيبش اتصالات مفتوحة
    // وبنرمي الخطأ برة عشان اللي نادى الدالة يعرف إن فيه مشكلة
    await newClient.close().catch(function () {});
    throw error;
  }

  // وصلنا — بنحفظ الاتصال والـ collection عشان نستخدمهم المرة الجاية
  client = newClient;

  // بنختار الداتابيز، وبعدين الـ collection اللي جواها
  namesCollection = client.db(DB_NAME).collection(COLLECTION_NAME);

  console.log("✅ اتصلنا بـ MongoDB — الداتابيز:", DB_NAME);

  return namesCollection;
}

/* ------------------------------------------------------------
   5) أدوات صغيرة بنستخدمها في صفحة /admin
   ------------------------------------------------------------ */

// بنحوّل التاريخ لشكل مقروء بتوقيت القاهرة
// مثال: 2026-12-18, 05:03 م
function formatDate(value) {
  // لو مفيش تاريخ، بنرجع شرطة
  if (!value) return "-";

  const date = new Date(value);

  // لو التاريخ بايظ لأي سبب، برضه شرطة
  if (isNaN(date.getTime())) return "-";

  // ar-EG-u-nu-latn = عربي بأرقام إنجليزية (1234 مش ١٢٣٤)
  return date.toLocaleString("ar-EG-u-nu-latn", {
    timeZone: "Africa/Cairo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// بنأمّن الاسم قبل ما نحطه في صفحة HTML
// (لو حد كتب <script> في اسمه، لازم يظهر كنص عادي مش كود)
function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;") // لازم يكون أول واحد
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// بنشيك هل اللي فاتح /admin معاه الباسورد الصح
function isAdmin(req) {
  // مفيش باسورد في .env؟ يبقى محدش يدخل
  if (!ADMIN_PASSWORD) return false;

  // المتصفح بيبعت الهيدر بالشكل: Basic base64(اسم:باسورد)
  const header = req.headers.authorization || "";
  const parts = header.split(" ");

  // لازم يبقى كلمتين: Basic و بعدها الشفرة
  if (parts.length !== 2 || parts[0] !== "Basic") return false;

  // بنفك الشفرة عشان نقرا الاسم والباسورد
  const decoded = Buffer.from(parts[1], "base64").toString("utf8");

  // بنشيل الاسم ونسيب الباسورد بس (اللي بعد أول :)
  const password = decoded.slice(decoded.indexOf(":") + 1);

  // مقارنة بسيطة — كفاية لصفحة صغيرة زي دي
  return password === ADMIN_PASSWORD;
}

// بنطلب من المتصفح يفتح نافذة الباسورد
function askForPassword(res) {
  // السطر ده هو اللي بيخلي المتصفح يطلّع نافذة الباسورد
  res.set("WWW-Authenticate", 'Basic realm="admin", charset="UTF-8"');
  res.status(401).send("محتاج الباسورد عشان تفتح الصفحة دي.");
}

/* ------------------------------------------------------------
   6) المسار الأول: استقبال الاسم من الفورم
   ------------------------------------------------------------ */

// app.post = الطلبات من نوع POST على المسار /api/name
// async = عشان نقدر نستخدم await جوه (الداتابيز بتاخد وقت)
app.post("/api/name", async (req, res) => {
  // بناخد الاسم اللي جاي من الفورم
  const raw = req.body && req.body.name;

  // (١) لازم يكون نص — لو حد بعت رقم أو حاجة تانية بنرفض
  if (typeof raw !== "string") {
    return res
      .status(400)
      .json({ ok: false, saved: false, error: "الاسم لازم يكون نص" });
  }

  // (٢) بنشيل المسافات من الأول والآخر
  const name = raw.trim();

  // (٣) لازم ما يكونش فاضي
  if (!name) {
    return res
      .status(400)
      .json({ ok: false, saved: false, error: "الاسم فاضي" });
  }

  // (٤) ما يعديش أقصى طول
  if (name.length > MAX_NAME_LENGTH) {
    return res.status(400).json({
      ok: false,
      saved: false,
      error: "الاسم طويل أوي (الحد " + MAX_NAME_LENGTH + " حرف)",
    });
  }

  // (٥) ده الشكل اللي هيتحفظ في الداتابيز
  const document = {
    name: name, // الاسم بعد التنضيف
    createdAt: new Date(), // وقت التسجيل (بيتحفظ كـ Date)
  };

  // (٦) بنحاول نحفظ
  try {
    const collection = await getCollection();
    await collection.insertOne(document);

    console.log("📥 اتسجل اسم جديد:", name);

    // الرد: نجحنا
    return res.json({ ok: true, saved: true });
  } catch (error) {
    // (٧) الحفظ فشل (الداتابيز مقفولة أو اللينك غلط)
    // الكارت على الصفحة بيظهر عادي، إحنا بس اللي مش عارفين نسجل
    console.error("⚠️ الاسم ما اتحفظش:", error.message);

    return res.status(503).json({
      ok: false,
      saved: false,
      error: "الداتابيز مش متاحة دلوقتي",
    });
  }
});

/* ------------------------------------------------------------
   7) المسار التاني: صفحة /admin
   ------------------------------------------------------------ */

app.get("/admin", async (req, res) => {
  // أول حاجة: الباسورد
  if (!isAdmin(req)) return askForPassword(res);

  // بنجهز المتغيرات اللي الصفحة محتاجاها
  let names = []; // الأسماء اللي هنعرضها
  let dbError = ""; // لو الداتابيز وقعت، الخطأ بيتحط هنا

  // بنجيب الأسماء
  try {
    const collection = await getCollection();

    // find({}) = هات كل حاجة
    // sort({ createdAt: -1 }) = الأحدث الأول (-1 يعني من الكبير للصغير)
    // toArray() = حوّل النتيجة لمصفوفة عشان نقدر نلف عليها
    names = await collection.find({}).sort({ createdAt: -1 }).toArray();
  } catch (error) {
    dbError = error.message;
  }

  // بنبني الصفوف بتاعة الجدول
  // لو مفيش أسماء، بنطلع صف واحد بيقول كده
  const rows = names.length
    ? names
        .map(function (item, index) {
          // رقم الصف (بيبدأ من 1 بدل 0)
          const number = index + 1;

          return (
            "<tr>" +
            "<td>" +
            number +
            "</td>" +
            "<td class='nm'>" +
            escapeHtml(item.name) +
            "</td>" +
            "<td>" +
            escapeHtml(formatDate(item.createdAt)) +
            "</td>" +
            "</tr>"
          );
        })
        .join("")
    : "<tr><td colspan='3' class='empty'>لسه مفيش أسماء متسجلة</td></tr>";

  // لو حصل خطأ في الداتابيز، بنطلع تنبيه أحمر فوق الجدول
  const errorBox = dbError
    ? "<p class='error'>مش قادر أجيب الأسماء: " +
      escapeHtml(dbError) +
      "</p>"
    : "";

  // الصفحة كلها كـ نص HTML
  const page =
    "<!doctype html>" +
    "<html lang='ar' dir='rtl'>" +
    "<head>" +
    "<meta charset='utf-8'>" +
    "<meta name='viewport' content='width=device-width,initial-scale=1'>" +
    "<title>الأسماء المسجلة</title>" +
    "<style>" +
    "body{font-family:system-ui,'Segoe UI',Tahoma,Arial,sans-serif;background:#0b1b30;color:#e8eef8;margin:0;padding:24px;}" +
    ".box{max-width:640px;margin:0 auto;background:#12294a;border:1px solid #24446f;border-radius:14px;padding:20px;}" +
    "h1{font-size:20px;margin:0 0 6px;}" +
    ".count{color:#9fb4d4;margin:0 0 16px;font-size:15px;}" +
    "table{width:100%;border-collapse:collapse;}" +
    "th,td{padding:9px 8px;text-align:right;border-bottom:1px solid #24446f;font-size:15px;}" +
    "th{color:#9fb4d4;font-weight:600;font-size:13px;}" +
    "td.nm{font-weight:700;}" +
    ".empty{text-align:center;color:#9fb4d4;padding:24px 0;}" +
    ".error{background:#4a1b22;border:1px solid #8a3b45;color:#ffd7db;padding:10px 12px;border-radius:10px;font-size:14px;}" +
    ".foot{margin:18px 0 0;color:#7f96b8;font-size:12px;}" +
    "</style>" +
    "</head>" +
    "<body>" +
    "<div class='box'>" +
    "<h1>الأسماء المسجلة</h1>" +
    // العدد الكلي
    "<p class='count'>الإجمالي: " +
    names.length +
    " اسم</p>" +
    errorBox +
    "<table>" +
    "<thead><tr><th>#</th><th>الاسم</th><th>التاريخ (القاهرة)</th></tr></thead>" +
    "<tbody>" +
    rows +
    "</tbody>" +
    "</table>" +
    "<p class='foot'>آخر تحديث للصفحة: " +
    escapeHtml(formatDate(new Date())) +
    "</p>" +
    "</div>" +
    "</body>" +
    "</html>";

  // بنبعت الصفحة للمتصفح
  res.type("html").send(page);
});

/* ------------------------------------------------------------
   8) تشغيل السيرفر
   ------------------------------------------------------------ */

// app.listen = افتح الباب واقعد اسمع على البورت
app.listen(PORT, function () {
  console.log("🚀 السيرفر شغال على البورت " + PORT);
  console.log("   الصفحة:      http://localhost:" + PORT + "/");
  console.log("   صفحة الأسماء: http://localhost:" + PORT + "/admin");

  // تنبيه لو ناقص حاجة في .env
  if (!MONGODB_URI) {
    console.log("⚠️ MONGODB_URI مش موجود — الصفحة هتشتغل، بس الأسماء مش هتتحفظ");
  }
  if (!ADMIN_PASSWORD) {
    console.log("⚠️ ADMIN_PASSWORD مش موجود — صفحة /admin مقفولة");
  }
});
