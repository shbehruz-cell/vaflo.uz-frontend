# Chek muharriri va chek chop etish

Bu hujjat Vaflo’dagi **chek muharriri** (Boshqaruv → Chek muharriri) va **Xprinter / termoprinterga chop etish** qanday ishlashini tushuntiradi: bloklar, o‘zgaruvchilar, shablon tili, HTML/CSS bilan dizayn qilish va kassa kompyuterini sozlash.

---

## 1. Umumiy tuzilish

```
Chek shabloni (do‘kon sozlamasi, bitta)  ─┐
Sotuv ma’lumotlari (chek)                 ├─► HTML ─► qora-oq rasm ─► ESC/POS ─► Vaflo Print ─► Xprinter
Printer sozlamasi (har kassa kompyuterida) ┘
```

* **Shablon** do‘kon uchun bitta. Faqat do‘kon egasi o‘zgartira oladi, saqlangach barcha kassalarda ishlaydi.
  Backend: `GET/PUT /api/v1/stores/current/receipt-template` (`store.settings.receiptTemplate`, 1 MB gacha).
* **Printer sozlamasi** (printer nomi, qog‘oz eni, avtomatik chop etish, kesish, pul qutisi, nusxa soni) har kompyuterning
  o‘zida saqlanadi: Kassa → **Printer** tugmasi.
* Chek **rasm sifatida** bosiladi. Shuning uchun o‘zbek harflari (o‘, g‘, ‘), logolar, QR-kodlar va istalgan dizayn printerdagi
  kodlash jadvaliga bog‘liq bo‘lmaydi, muharrirdagi namuna esa printerdan chiqadigan chekning aynan o‘zi.

| Qog‘oz | Bosiladigan eni | Nuqtalar (203 dpi) |
|---|---|---|
| 80 mm (XP-80, XP-80C, XP-Q800…) | 72 mm | **576** |
| 58 mm (XP-58, XP-58IIH…) | 48 mm | **384** |

Shablondagi o‘lchamlar (px) 80 mm uchun yoziladi. 58 mm da shrift va bo‘shliqlar avtomatik **75%** ga kichrayadi.

---

## 2. Muharrir

* **Chap panel**
  * *Bloklar* — chek qismlari ro‘yxati. Sudrab yoki ⋯ menyusidan tartibini o‘zgartirish, nusxa olish, o‘chirish, 👁 yashirish.
    “Blok qo‘shish” — oddiy bloklar va tayyor bo‘laklar (fiskal ma’lumotlar, aksiya kuponi, ijtimoiy tarmoqlar, Wi‑Fi, qaytarish qoidasi, fikr bildirish).
  * *Umumiy* — do‘kon ma’lumotlari (nomi, manzil, telefon, STIR, sayt, Instagram, Telegram), shrift, o‘lcham, qator oralig‘i, chetdan bo‘shliq,
    sana formati, qoralik chegarasi, butun chekni nuqtali (dither) usulda chiqarish, qo‘shimcha CSS.
  * *Kod* — to‘liq HTML/CSS shablon rejimi.
* **O‘rtada** — chek namunasi: 80/58 mm, “Naqd / Karta / Xaridorsiz” namuna sotuvlari (shartli bloklarni tekshirish uchun), kattalashtirish.
* **O‘ng panel** — tanlangan blok sozlamalari: mazmun, tekislash, qalin/kursiv/tagiga chizilgan, shrift o‘lchami, yuqori/pastki bo‘shliq,
  KATTA HARFLAR, qora fonda oq matn, **“Ko‘rsatish” sharti**.
* **Yuqorida** — Qo‘llanma, JSON’ga eksport/import, o‘zgarishlarni bekor qilish, standart shablonga qaytarish, Sinov cheki, Saqlash.

### Bloklar

| Blok | Nima qiladi |
|---|---|
| Matn | Istalgan matn, o‘zgaruvchilar bilan. Yangi qator — Enter. |
| Logo / rasm | PNG/JPG/SVG/WebP yuklanadi, 576 nuqtagacha kichraytiriladi va kulrangga o‘tkaziladi. Eni — chekning %. |
| Do‘kon ma’lumotlari | Nomi, manzil, telefon, STIR, sayt, ijtimoiy tarmoqlar (qaysilari ko‘rinishini tanlash). |
| Chek ma’lumotlari | Chek №, sana, vaqt, kassir, kassa, xaridor, xaridor telefoni, smena, sotuv ID. Ikki ustun yoki bir qator. |
| Mahsulotlar | Ikki qator / bir qator / jadval. Tartib raqami, birlik, dona narxi, satr chegirmasi, artikul. |
| Jami | Oraliq summa, chegirma, mahsulotlar soni, JAMI (yozuvi va o‘lchami sozlanadi). |
| To‘lovlar | To‘lov turlari, karta turi (Uzcard, Humo…), naqd berilgan summa, qaytim, terminal chek raqami. |
| Ajratgich chiziq | Uzuq, yaxlit, nuqtali, ikki chiziq, yulduzcha, tenglik; qalinligi. |
| Bo‘sh joy | Belgilangan balandlikdagi bo‘shliq. |
| QR-kod | Havola/matn/o‘zgaruvchi, o‘lchami (% eni), ostidagi yozuv. UTF-8. |
| Shtrix-kod | Code 128 (raqamlar uchun ixcham C to‘plami). Masalan `{{receipt.no}}` — qaytarishda chekni skaner bilan topish uchun. |
| HTML blok | Erkin HTML + shablon tili. Uslublar — *Umumiy → Qo‘shimcha CSS*. |

### “Ko‘rsatish” sharti

Har blok faqat kerakli holatda chiqishi mumkin: **Doim**, **Naqd to‘lovda**, **Karta to‘lovida**, **Xaridor tanlanganda**,
**Xaridor tanlanmaganda**, **Chegirma bo‘lsa**, **Qaytim bo‘lsa**.

---

## 3. O‘zgaruvchilar

Matn, QR, shtrix-kod, HTML bloklari va kod rejimida `{{ ... }}` ichida yoziladi.

### Do‘kon
| O‘zgaruvchi | Qiymat |
|---|---|
| `{{store.name}}` | Do‘kon nomi (Umumiy’da bo‘sh bo‘lsa — tizimdagi nom) |
| `{{store.address}}` | Manzil |
| `{{store.phone}}` | Telefon |
| `{{store.inn}}` | STIR (INN) |
| `{{store.website}}` | Sayt |
| `{{store.instagram}}`, `{{store.telegram}}` | Ijtimoiy tarmoqlar |

### Chek
| O‘zgaruvchi | Misol |
|---|---|
| `{{receipt.no}}` | 000124 |
| `{{receipt.date}}` | 10.12.2026 |
| `{{receipt.time}}` | 16:21 |
| `{{receipt.datetime}}` | *Umumiy → Sana formati* bo‘yicha |
| `{{receipt.weekday}}` | Payshanba |
| `{{receipt.id}}` | Sotuv ID (UUID) |
| `{{cashier.name}}` | Kassir |
| `{{register.name}}`, `{{register.code}}` | Kassa |
| `{{customer.name}}`, `{{customer.phone}}` | Xaridor (bo‘lmasa — bo‘sh) |
| `{{shift.no}}` | Smena |
| `{{now.date}}`, `{{now.time}}` | Chop etilgan payt |

### Summalar
Pul qiymatlari formatlangan holda keladi (`70 000`), “so‘m” so‘zini o‘zingiz yozasiz.

| O‘zgaruvchi | Qiymat |
|---|---|
| `{{totals.subtotal}}` | Oraliq summa |
| `{{totals.discount}}` | Chegirma (bo‘lmasa — bo‘sh) |
| `{{totals.total}}` | Jami |
| `{{totals.paid}}` | To‘langan |
| `{{totals.change}}` | Qaytim (bo‘lmasa — bo‘sh) |
| `{{totals.itemCount}}` | Mahsulot turlari soni |
| `{{totals.qtyTotal}}` | Umumiy miqdor |

### Belgilar (shartlar uchun)
`flags.cash`, `flags.card`, `flags.customer`, `flags.discount`, `flags.change` — `true`/`false`.

### Ro‘yxatlar
* `items` — har birida: `index` (1 dan), `name`, `sku`, `qty`, `unit`, `price`, `discount`, `total`.
* `payments` — har birida: `method` (Naqd/Karta), `cardType`, `amount`, `tendered`, `change`, `reference`, `isCash`, `isCard`.

---

## 4. Shablon tili

Handlebars’ga o‘xshash, lekin **kod bajarilmaydi** (xavfsiz).

| Yozuv | Ma’nosi |
|---|---|
| `{{path}}` | Qiymat, HTML belgilardan tozalangan |
| `{{{path}}}` | Qiymat xom HTML sifatida |
| `{{#if path}} … {{else}} … {{/if}}` | Shart (bo‘sh satr, 0, false, bo‘sh ro‘yxat — yolg‘on) |
| `{{#unless path}} … {{/unless}}` | Teskari shart |
| `{{#each items}} … {{else}} … {{/each}}` | Ro‘yxat (bo‘sh bo‘lsa — `else` qismi) |
| `{{@index}}`, `{{@first}}`, `{{@last}}` | `each` ichida: 0 dan indeks, birinchi/oxirgi |
| `{{../store.name}}` | `each` ichida tashqi qiymat (oddiy `{{store.name}}` ham topiladi) |
| `{{! izoh }}` | Izoh, chiqmaydi |

### Yordamchilar
| Yozuv | Natija |
|---|---|
| `{{qr store.website}}` | QR-kod, chek enining 45% |
| `{{qr "https://t.me/dokon" 30}}` | QR-kod, 30% |
| `{{barcode receipt.no}}` | Code 128 shtrix-kod (60 px) |
| `{{barcode receipt.no 80}}` | Balandligi 80 px |
| `{{date "D MMMM YYYY, dddd"}}` | 10 dekabr 2026, Payshanba |
| `{{upper store.name}}`, `{{lower …}}` | Katta / kichik harflar |

Sana formati belgilari: `YYYY` `YY` `MMMM` (dekabr) `MM` `DD` `D` `HH` `mm` `ss` `dddd` (Payshanba). Vaqt — Toshkent.

---

## 5. HTML va CSS

### Blok rejimida
Har blok `<div class="rb rb-<turi>">` ichida chiqadi (`rb-text`, `rb-items`, `rb-totals`, `rb-qr` …). Butun chek — `.rc`.
Tayyor klasslar:

| Klass | Qayerda |
|---|---|
| `.r-row`, `.r-l`, `.r-r` | Chap–o‘ng qatorlar (nomi … summa) |
| `.r-item`, `.r-item-name` | Mahsulot va uning nomi |
| `.r-table` | Jadval ko‘rinishidagi mahsulotlar |
| `.r-total`, `.r-change` | JAMI va Qaytim qatorlari |
| `.r-qr`, `.r-caption` | QR-kod va ostidagi yozuv |
| `.r-barcode`, `.r-barcode-text` | Shtrix-kod |

Misol (*Umumiy → Qo‘shimcha CSS*):
```css
.rb-items .r-item-name { text-transform: uppercase; }
.r-total { border-top: 3px double #000; padding-top: 4px; }
.promo { border: 3px solid #000; border-radius: 12px; padding: 8px; text-align: center; font-size: 26px; }
```
HTML blok:
```html
<div class="promo"><b>AKSIYA!</b> Har 5-non bepul</div>
```

### Kod rejimi
*Kod* bo‘limida “Kod rejimi”ni yoqing — chek butunlay sizning HTML/CSS’ingizdan chiqadi. Boshlang‘ich namuna:

```html
<div class="center big bold">{{store.name}}</div>
{{#if store.address}}<div class="center">{{store.address}}</div>{{/if}}
<hr>
<div class="row"><span>Chek №</span><span>{{receipt.no}}</span></div>
<div class="row"><span>Sana</span><span>{{receipt.datetime}}</span></div>
<hr>
{{#each items}}
  <div class="bold">{{index}}. {{name}}</div>
  <div class="row"><span>{{qty}} × {{price}}</span><span>{{total}}</span></div>
{{/each}}
<hr>
<div class="row big bold"><span>JAMI</span><span>{{totals.total}} so‘m</span></div>
{{#each payments}}<div class="row"><span>{{method}}</span><span>{{amount}}</span></div>{{/each}}
{{#if totals.change}}<div class="row"><span>Qaytim</span><span>{{totals.change}}</span></div>{{/if}}
<div class="center">{{qr store.website}}</div>
```
```css
.center { text-align: center; }
.big { font-size: 32px; }
.bold { font-weight: 700; }
.row { display: flex; justify-content: space-between; gap: 12px; }
hr { border: 0; border-top: 2px dashed #000; margin: 8px 0; }
```

Jadval misoli:
```html
<table style="width:100%">
  <tr><th align="left">Nomi</th><th>Soni</th><th align="right">Summa</th></tr>
  {{#each items}}<tr><td>{{name}}</td><td align="center">{{qty}}</td><td align="right">{{total}}</td></tr>{{/each}}
</table>
```

### Cheklovlar
* `<script>`, `on…` hodisalari, `javascript:` havolalar, iframe, forma elementlari **olib tashlanadi**.
* Internetdagi rasm va shriftlar yuklanmaydi (chek rasmga aylantirilganda tashqi resurslarga murojaat qilinmaydi).
  Rasmlarni “Logo / rasm” bloki orqali yuklang; HTML ichida faqat `data:` URL rasmlar ishlaydi.
  Shriftlar — kassa kompyuterida o‘rnatilganlari (Arial, Tahoma, Verdana, Segoe UI, Courier New, Consolas…).
* Rang yo‘q: hamma narsa qora yoki oq. Matn, chiziq va fonlar “Qoralik chegarasi”ga qarab qora yoki oq bo‘ladi.
  Rasmlar (`<img>`, logo) esa doim nuqtali (dither) usulda chiqadi — rangli logo ham qora to‘rtburchak bo‘lib qolmaydi.
  Kulrang fon yoki ramkalarni ham nuqtali qilish uchun *Butun chek nuqtali usulda*ni yoqing.
* Chek balandligi 30 000 nuqtagacha (taxminan 3,7 m).

---

## 6. Fiskal chek haqida

Vaflo — CRM/POS tizimi, **fiskal kassa (onlayn-NKM) emas**. O‘zbekistonda soliq uchun fiskal chek fiskal modul / virtual kassa orqali
beriladi va unda STIR, fiskal modul raqami (FM), fiskal belgi (FP) va soliq qo‘mitasi tekshiruv QR-kodi bo‘ladi.
“Fiskal ma’lumotlar” tayyor bo‘lagi bu qiymatlarni chekda ko‘rsatish uchun joy beradi; ularni fiskal provayderingiz bergan qiymatlar bilan to‘ldiring.

---

## 7. Kassa kompyuterini sozlash (Windows + Xprinter)

1. Xprinter drayverini (masalan **v7.77**) o‘rnating. *Boshqaruv paneli → Qurilmalar va printerlar*da printer ko‘rinishi va
   “Sinov sahifasi” chiqishini tekshiring.
2. Vaflo’da **Kassa → Printer** ni oching, “Chop etish usuli”: **Vaflo Print orqali**.
3. **“Vaflo Print’ni yuklab olish”** → `vaflo-print-install.cmd` faylini ikki marta bosing.
   Windows SmartScreen ogohlantirsa: *Подробнее / More info → Выполнить в любом случае / Run anyway*.
   O‘rnatuvchi `%LOCALAPPDATA%\VafloPrint\vaflo-print.ps1` ni yuklab oladi va Windows ishga tushganda yashirin ishga tushadigan qiladi
   (`Startup\VafloPrint.vbs`). Administrator huquqi kerak emas.
4. Saytda **Tekshirish**. Chrome “mahalliy tarmoqdagi qurilmalarga ruxsat” so‘rasa — **Ruxsat berish**.
5. Printer va qog‘oz enini tanlang, **Sinov cheki**. Kerak bo‘lsa: *Avtomatik chop etish*, *Qog‘ozni kesish*, *Pul qutisini ochish*.

### Vaflo Print qanday ishlaydi
* Faqat `127.0.0.1:17841` da tinglaydi (tarmoqdan kirib bo‘lmaydi) va faqat o‘rnatilgan saytdan (`-Origins`) so‘rov qabul qiladi.
* `GET /status` — versiya, printerlar ro‘yxati, standart printer.
* `POST /print?printer=<nom>&job=<nom>` — tanadagi ESC/POS baytlarni Windows spuleriga **RAW** holda yuboradi.
* Chek: `ESC @` (boshlash) → `ESC p` (pul qutisi, ixtiyoriy) → `GS v 0` rastr (255 qatorli bo‘laklar) → `GS V B` (surib kesish) yoki 4 qator surish.

### Muammolar
| Belgisi | Yechim |
|---|---|
| “Yordamchi topilmadi” | O‘rnatuvchini qayta ishga tushiring yoki kompyuterni qayta yoqing. Port band bo‘lsa — boshqa dastur 17841 ni ishlatyapti. |
| “Bu sayt uchun ruxsat yo‘q” | Sayt manzili o‘zgargan — o‘rnatuvchini yangi manzildan qayta yuklab ishga tushiring. |
| Chek chiqmaydi, xato yo‘q | Printer nomi to‘g‘rimi; drayver “RAW” ma’lumotni qabul qiladimi (Xprinter drayverlari qabul qiladi). |
| Chek juda och / qora | *Umumiy → Qoralik chegarasi* (kattaroq — qoraroq). |
| Qog‘oz kesilmaydi | Printerda avtokesgich yo‘q — “Qog‘ozni kesish”ni o‘chiring (unda qog‘oz surib beriladi). |
| Vaflo Print o‘rnatib bo‘lmaydi | Kassa → Printer → “Brauzer orqali”. Chrome’ni `--kiosk-printing` bilan ochsangiz oyna ham chiqmaydi. |

O‘chirish: `%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup\VafloPrint.vbs` va `%LOCALAPPDATA%\VafloPrint` ni o‘chiring.

---

## 8. Dasturchilar uchun

| Fayl | Vazifa |
|---|---|
| `src/lib/receipt/template.ts` | Shablon turlari, standart shablon, bloklar |
| `src/lib/receipt/context.ts` | Chek → o‘zgaruvchilar |
| `src/lib/receipt/engine.ts` | Shablon tili |
| `src/lib/receipt/html.ts` | Bloklar → HTML, tozalash (sanitize) |
| `src/lib/receipt/rasterize.ts` | HTML → SVG foreignObject → kanvas → qora-oq |
| `src/lib/receipt/qr.ts`, `barcode.ts` | QR (qrcode-generator), Code 128 |
| `src/lib/printer/*` | Printer sozlamasi, ESC/POS, Vaflo Print bilan aloqa, chop etish |
| `src/components/receipt-editor/*` | Muharrir |
| `public/print-agent/vaflo-print.ps1` | Windows yordamchisi |

Yangi blok qo‘shish: `template.ts` dagi `Block` turiga va `newBlock`/`BLOCK_LABELS` ga qo‘shing, `html.ts` dagi `blockBody` ga
chizishni, `block-props.tsx` dagi `Content` ga sozlamalarni yozing.
