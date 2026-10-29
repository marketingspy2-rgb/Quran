// اختبار شامل بالمتصفح. الاستخدام: node test/e2e.cjs app.html outdir
const { chromium } = require("playwright");
const fs = require("fs");
const assert = require("assert/strict");
const [, , appPath, outDir] = process.argv;
const FONT = "/home/claude/nakhil/node_modules/@expo-google-fonts/amiri-quran/400Regular/AmiriQuran_400Regular.ttf";

(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 780 }, acceptDownloads: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && !/net::ERR|Failed to load resource/.test(m.text()) && errors.push(m.text()));
  await page.route("**/fonts.googleapis.com/**", (r) => r.fulfill({ contentType: "text/css", body: `@font-face{font-family:"Amiri Quran";src:url(https://fonts.gstatic.com/a.ttf)}` }));
  await page.route("**/fonts.gstatic.com/**", (r) => r.fulfill({ contentType: "font/ttf", headers: { "access-control-allow-origin": "*" }, body: fs.readFileSync(FONT) }));
  const url = "file://" + appPath;
  const shot = (n) => page.screenshot({ path: `${outDir}/${n}.png` });
  const text = () => page.locator("#app").innerText();

  await page.goto(url);
  assert.match(await text(), /كل يوم كلمة من جزء عمّ/);
  await shot("01-welcome");
  await page.getByRole("button", { name: "ابدأ" }).click();

  // اليوم الأول: «الدين» أولًا
  assert.match(await text(), /سورة الماعون · الآية ١/);
  assert.match(await text(), /وش معنى «الدين» هنا؟/);
  assert.equal(await page.locator("mark").count(), 1);
  await shot("02-question");
  await page.getByRole("button", { name: /الإسلام والتدين/ }).click();
  let t = await text();
  assert.match(t, /غير صحيح/); assert.match(t, /يوم الحساب والجزاء/); assert.match(t, /السعدي، تيسير الكريم الرحمن/);
  assert.match(t, /وش العلاقة بين تكذيب الحساب/);
  await shot("03-answer-wrong");

  // المشاركة
  await page.getByRole("button", { name: "مشاركة" }).click();
  await page.waitForFunction(() => document.getElementById("preview")?.src.startsWith("data:image/png"));
  await shot("04-share-q");
  const dl = page.waitForEvent("download");
  await page.getByRole("button", { name: "حفظ الصورة" }).click();
  const d = await dl; const qpath = `${outDir}/share-q.png`; await d.saveAs(qpath);
  await page.getByRole("button", { name: "الجواب", exact: true }).click();
  await page.waitForFunction(() => document.querySelector(".seg .btn.on")?.textContent === "الجواب");
  await page.waitForFunction(() => document.getElementById("preview")?.src.startsWith("data:image/png"));
  const dl2 = page.waitForEvent("download");
  await page.getByRole("button", { name: "حفظ الصورة" }).click();
  await (await dl2).saveAs(`${outDir}/share-a.png`);
  await page.getByRole("button", { name: "إغلاق" }).click();
  await page.waitForFunction(() => /غير صحيح/.test(document.getElementById("app").innerText));

  await page.getByRole("button", { name: "التالي" }).click();
  await page.waitForFunction(() => /خلصت/.test(document.getElementById("app").innerText));
  t = await text();
  assert.match(t, /خلصت كلمة اليوم/); assert.match(t, /عرفت كلمة واحدة من ٨/); assert.match(t, /عرفت كلمة واحدة هذا الأسبوع/);
  assert.doesNotMatch(t, /[!！]/);
  await shot("05-done");

  // إعادة الفتح في اليوم نفسه تبقى على «خلصت»
  await page.reload();
  assert.match(await text(), /خلصت كلمة اليوم/);

  // اليوم الثاني: كلمة جديدة (بطاقة شرح: الإخلاص تأتي بعد الناس)
  await page.goto(url + "#/about");
  await shot("06-about");
  await page.getByRole("button", { name: "اليوم التالي" }).click();
  await page.goto(url + "#/");
  await page.waitForFunction(() => /الناس/.test(document.getElementById("app").innerText));
  t = await text();
  assert.match(t, /الناس/);                       // التسلسل: من الناس
  await shot("07-day2-question");
  await page.getByRole("button", { name: "ما أدري" }).click();
  assert.doesNotMatch(await text(), /صح|غير صحيح/);   // «ما أدري» بلا حكم
  await shot("08-dont-know");
  await page.getByRole("button", { name: "التالي" }).click();

  // اليوم الثالث والرابع: لا مراجعة قبل الموعد، ثم المراجعة قبل كلمة اليوم
  await page.goto(url + "#/about");
  await page.getByRole("button", { name: "اليوم التالي" }).click();
  await page.goto(url + "#/");
  await page.waitForFunction(() => /الإخلاص/.test(document.getElementById("app").innerText));
  assert.doesNotMatch(await text(), /مراجعة/);
  await shot("08b-explain");
  await page.goto(url + "#/about");
  await page.getByRole("button", { name: "اليوم التالي" }).click();
  await page.goto(url + "#/");
  await page.waitForFunction(() => /مراجعة/.test(document.getElementById("app").innerText));
  t = await text();
  assert.match(t, /مراجعة · سورة الإنفطار · الآية ٩/);
  await shot("09-review");
  await page.getByRole("button", { name: /يوم الحساب والجزاء/ }).click();
  assert.match(await text(), /صح/);
  const st = await page.evaluate(() => window.__kalima.state.engine.words["S107-01"]);
  assert.ok(st.masteredDate, "الكلمة ثبتت بعد نجاح المراجعة");
  await shot("10-review-answer");
  await page.getByRole("button", { name: "التالي" }).click();
  await page.waitForFunction(() => /الكوثر/.test(document.getElementById("app").innerText)); // بعد المراجعة تأتي كلمة اليوم
  assert.doesNotMatch(await text(), /مراجعة ·/);

  // رابط كلمة مباشر
  const p2 = await ctx.newPage();
  await p2.goto(url + "#S108-02");
  assert.match(await p2.locator("#app").innerText(), /سورة الكوثر · الآية ٢/);
  await p2.close();

  // قائمة السور وكلمات السورة
  await page.goto(url + "#/surahs");
  t = await text();
  assert.match(t, /سورة الماعون/);
  await shot("11-surahs");
  await page.goto(url + "#/surah/107");
  assert.match(await text(), /ثابتة/);
  await shot("12-surah-words");

  // إيقاف التحفيز يخفي العدّ
  await page.goto(url + "#/about");
  await page.getByLabel("إظهار التقدّم").uncheck();
  await page.goto(url + "#/surahs");
  assert.doesNotMatch(await text(), /عرفت/);

  // الوضع الداكن
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto(url + "#S107-01");
  await shot("13-dark-answer");

  assert.deepEqual(errors, []);
  await browser.close();
  console.log("e2e ok");
})().catch((e) => { console.error(e); process.exit(1); });
