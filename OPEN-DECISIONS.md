# التعديلات والقرارات المفتوحة — 10 ديسمبر 2026

الملف ده بيوثّق التعديلات التقنية اللي اتعملت على الفرع، والحاجات اللي **محتاجة قرارك** قبل ما تنشرها.

---

## ١. اللي اتعمل فعلاً (تقني، جاهز للـ push)

| # | البند | الملفات |
|---|-------|---------|
| 1 | رقم الواتساب والـ schema بقوا `+20 101 522 0163` / `wa.me/201015220163` | `index.html`, `ar.html` |
| 2 | زر PHONE بقى `<a href="tel:+201015220163">` بدل زر بيكشف الرقم بـ JS | `index.html`, `ar.html`, `index.js` |
| 3 | على الموبايل: الاسم والمسمى والأزرار قبل صورة البورتريه، والصورة أصغر (190–250px) | `index.css` |
| 4 | رقم الشهادات اتوحّد: **20 شهادة** + 9 تدريب + 5 دراسة ذاتية + 1 مسار سريع = **35 اعتماد**، في الهيرو والسكشن والنسخة العربية | `index.html`, `ar.html` |
| 5 | كارت المشاركة (OG) اتغيّر: صورة بورتريه نظيفة 1200×630، من غير واترمارك ومن غير أي أرقام شهادات. وفي نسخة عربية للصفحة العربية | `images/og-card-v2.jpg`, `images/og-card-ar.jpg` |
| 6 | صورة الهيرو بقت WebP/AVIF بحجم 560×700 (من 814 كيلوبايت لـ 21–58 كيلوبايت) مع PNG خفيف كـ fallback | `images/portrait-560.*` |
| 7 | `canonical` و `hreflang` و `og:url` للنسخة العربية بقوا `/ar`، والـ sitemap اتظبط | `ar.html`, `index.html`, `sitemap.xml` |
| 8 | سطر "Hover over any skill..." اتشال من النسختين (مفيش tooltip أصلاً) | `index.html`, `ar.html` |
| 9 | صف تواصل نصي في سكشن Contact فيه الإيميل والتليفون وزر COPY، وسطر تواصل في الفوتر (إيميل · تليفون · واتساب · CV) | `index.html`, `ar.html`, `index.css`, `index.js` |

---

## ٢. قرارات محتاجة منك

### أ) قسم المشاريع — أهم قرار
المعروض دلوقتي: bookstore بلغة C (يونيو 2021) ولعبة Memory Match (ديسمبر 2021). مش أمن، ومش حديثين.
اللي موجود على جيتهاب ومش معروض: `Splunk_Queries`، `Blue_team_cheat_sheet`، `DNS-Filtering-solutions`، `Cisco-devices_commands`.
**محتاج منك:** أختار ٣ مشاريع SOC/شبكات، أضيف لكل واحد README قصير، وأستبدل الكروت. مفيش حاجة اتعملت هنا لأنها محتاجة وصف حقيقي منك لكل مشروع.

### ب) كلام الهيرو
السطر التعريفي والـ tagline زي ما هما (زي ما طلبت). المقترح في المراجعة:
`Network and security engineer at Co-brand Solution: Palo Alto and FortiGate policy work, segmentation, and Splunk monitoring for enterprise clients. Based in Egypt, open to SOC analyst and network security roles, on-site or remote.`
**محتاج منك:** موافق على الصيغة دي؟ وهل أضيف `Egypt · UTC+2 · open to remote and relocation` تحت الأزرار؟

### ج) كلمة "Verified" في سكشن الشهادات
شلت الرقم الغلط (28) وخليته 20، لكن اسم السكشن لسه `Certifications & Badges`، والنسخة العربية فيها legend بيقول "شهادة موثّقة". المشكلة إن CompTIA Security+ وSANS SEC450 وPalo Alto Firewall مش شهادات باختبار معتمد.
**محتاج منك:** أوحّد التسمية لـ `Certifications & training` وأقسّم الكروت certified / training؟ ده تعديل نصي واسع ومحتاج موافقتك.

### د) زر PHONE
بقى `tel:` زي ما طلبت، وده بيلغي قرار قديم في الـ CHANGELOG اسمه "Anti-Scraping Phone Obfuscation". لو رجعك تاني، أقدر أخلي الرقم يتجمّع في JS ويظهر عند الضغط بس الـ href يفضل موجود (وسط بين الاتنين).

### هـ) ملفات قديمة
- `images/og-card.jpg`: استبدلت محتواه بالكارت الجديد، والـ meta بيشاور على `og-card-v2.jpg`. الملف القديم مش مستخدم بس سايبه عشان لو حد عنده اللينك القديم متخزّن.
- `images/portrait-transparent.png` (814 كيلوبايت): مش مستخدم دلوقتي. تقدر تمسحه بأمان، أو أمسحه أنا في كوميت منفصل.
- `images/picblack.jpeg` و `picwhite.jpeg`: مش مستخدمين في أي مكان.

### و) حاجات من المراجعة مش اتعملت (محتاجة قرار أو شغل أكبر)
1. شهادة CompTIA Security+ وSANS مصنّفين تحت `certs` ومحتاجين يتحركوا لـ `training`.
2. ترتيب كروت الشهادات مش على ترتيب هدف SOC.
3. اسم ملف الـ CV فيه مسافات (`Mohamed-Qurtam_Network security engineer.pdf`) — يتحوّل لـ `Mohamed-Qurtam-Network-Security-Engineer.pdf` وأحدّث كل اللينكات.
4. مفيش مكان ولا `remote` مكتوب في أي حتة في الصفحة.
5. مفيش لينك Upwork/Mostaql.
6. `content/site.json` فيه بيانات قديمة (إيميل تاني، `Cairo, Egypt`، `30+ Security Credentials`). مش بيتنشر (مستثنى في `.vercelignore`) بس بيغذّي `build.js`.
7. الخطوط ١٢ ملف و٢٢٠ كيلوبايت، والـ CSS فيه جزء مكرر — تحسين أداء إضافي لو تحب.

---

## ٣. إزاي تطبّق التعديلات

```bash
# من جوه الريبو على main
git checkout main
# فكّ الـ zip فوق الملفات (نسخ واستبدال)
unzip -o ~/Downloads/portfolio-fixed.zip
git status          # راجع الملفات المتغيّرة
git diff --stat
npm test            # سكريبت التحقق (scratch/validate.js)
git add -A && git commit -m "Fix contact number, mobile hero order, credential count, OG card, portrait format, AR canonical"
git push
```

Vercel هيعمل deploy تلقائي من `main`. بعد النشر، جرّب لينك الصفحة على واتساب عشان تشوف كارت المشاركة الجديد (لو ظهر القديم، ده كاش من واتساب، بيفك بعد شوية).
