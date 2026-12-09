# Backend arxitekturasi

> 2026-12-09 da taklif qilingan va o'sha kuni [o'tish rejasi](#otish-rejasi)ning hamma
> 6 bosqichi bajarilgan. Kod shu hujjatga mos. Qayta qurishdan oldingi holat va uning
> muammolari oxirida, [Eski kodning muammolari va yechimlar](#eski-kodning-muammolari-va-yechimlar)
> bo'limida. Hali qilinmagan ishlar: [Ochiq qolganlar](#ochiq-qolganlar).

## Tamoyillar

1. **Modul = domen.** Kod `controllers/`, `services/`, `models/` kabi texnik qatlamlar
   bo'yicha emas, `products/`, `categories/` kabi domenlar bo'yicha guruhlanadi. Bitta
   funksiyani o'zgartirish uchun bitta papkani ochasiz.
2. **Qatlamlar qat'iy.** `routes → controller → service → model`. Controller faqat HTTP
   bilan ishlaydi, service faqat biznes mantiq va DB bilan. Hech kim qatlamdan sakramaydi.
3. **Ishonch chegarasida tekshiruv.** Har bir kiruvchi body, params va query validator'dan
   o'tadi. Service faqat tekshirilgan va oq ro'yxatdan o'tgan maydonlarni oladi.
4. **Qoidani DB ushlaydi.** Unikallik, majburiy maydon va TTL — kodda emas, Mongo
   indeksida bo'ladi.
5. **Stek o'zgarmaydi, ortiqcha qatlam qo'shilmaydi.** JS (ESM), Express va Mongoose
   qoladi. Faqat Express 4 → 5 ga ko'tariladi. Nimalar ataylab qo'shilmasligi
   [oxirida](#ataylab-qoshilmaydigan-narsalar) yozilgan.

## Umumiy ko'rinish

```mermaid
flowchart LR
  FE["Vue SPA"] -->|"JSON · Bearer access<br/>httpOnly refresh cookie"| APP

  subgraph APP["Express 5 — src/app.js"]
    direction TB
    GM["common/middlewares<br/>cors · json · cookieParser"]
    subgraph MODS["modules/"]
      direction LR
      AUTH["auth"]
      PROD["products"]
      CAT["categories"]
      IMG["images"]
      STAT["stats"]
    end
    ERR["common/middlewares/error<br/>notFound + errorHandler"]
    GM --> MODS --> ERR
  end

  CFG["config/env.js<br/>(bitta joyda, start'da tekshiriladi)"] -.-> APP
  MODS --> DB[("MongoDB")]
  IMG --> ST["integrations/storage<br/>node-appwrite"] --> AW[("Appwrite Storage")]
  AUTH --> ML["integrations/mailer"] --> SMTP[("SMTP")]
```

## Papka tuzilmasi

```
backend/
├─ src/
│  ├─ server.js              # config → mongoose.connect → listen; SIGTERM'da yopish
│  ├─ app.js                 # express app'ni yig'adi, listen qilmaydi (test va Vercel uchun)
│  ├─ config/
│  │  └─ env.js              # process.env'ni bir marta o'qiydi, tekshiradi, freeze qiladi
│  ├─ common/
│  │  ├─ http-error.js       # HttpError (hozirgi BaseError)
│  │  ├─ pagination.js       # page/limit'ni o'qish, limit ≤ 100
│  │  ├─ created-stats.js    # { total, last24h, last3d } istalgan model uchun
│  │  └─ middlewares/
│  │     ├─ auth.js          # requireAuth, requirePermission(code)
│  │     ├─ validate.js      # express-validator natijasi → 400
│  │     ├─ upload.js        # multer: 5 MB, faqat rasm mimetype
│  │     ├─ rate-limit.js    # auth endpointlari uchun
│  │     └─ error.js         # notFound, errorHandler
│  ├─ integrations/
│  │  ├─ storage.js          # upload(buffer, name) · remove(fileId) · viewUrl(fileId)
│  │  └─ mailer.js           # send(to, subject, html)
│  └─ modules/
│     ├─ auth/
│     │  ├─ auth.routes.js
│     │  ├─ auth.controller.js
│     │  ├─ auth.service.js
│     │  ├─ auth.validators.js
│     │  ├─ user.model.js
│     │  └─ session.model.js
│     ├─ products/           # product.routes · controller · service · validators · model
│     ├─ categories/         # category.*
│     ├─ images/             # image.*
│     └─ stats/              # stats.routes · stats.service (model yo'q)
├─ scripts/
│  └─ create-user.js         # birinchi foydalanuvchini yaratish (npm run create-user)
├─ test/                     # node:test
└─ .env.example
```

Har bir modul ichida fayl vazifalari:

| Fayl | Nima qiladi | Nima qilmaydi |
|---|---|---|
| `*.routes.js` | URL, metod, middleware zanjiri | mantiq |
| `*.validators.js` | body, params va query qoidalari | DB'ga murojaat |
| `*.controller.js` | `matchedData(req)` ni service'ga beradi, status kod va javob | DB, try/catch |
| `*.service.js` | biznes qoidalari, DB, integratsiyalar | `req`/`res` ni bilmaydi |
| `*.model.js` | sxema, indekslar, `toJSON` transform | mantiq |

Modullar bir-birining **service**'ini chaqira oladi, masalan `categories` o'chirishdan oldin
`products.service.countByCategory()` ni chaqiradi. Boshqa modulning model'iga to'g'ridan
murojaat qilinmaydi.

## So'rov qanday o'tadi

Express 5 `async` handler'dagi xatoni o'zi `next(err)` ga beradi, shuning uchun controller'larda
`try/catch` kerak emas.

```mermaid
sequenceDiagram
  autonumber
  participant FE as Vue SPA
  participant RT as images.routes
  participant MW as requireAuth · upload · validate
  participant C as image.controller
  participant S as image.service
  participant SG as integrations/storage
  participant DB as MongoDB
  participant EH as errorHandler

  FE->>RT: POST /api/images (multipart)
  RT->>MW: token · fayl (≤5 MB, image/*) · maydonlar
  MW-->>RT: req.user, req.file
  RT->>C: create
  C->>S: create(req.file)
  S->>SG: upload(buffer, name)
  SG-->>S: fileId
  S->>DB: Image.create({ fileId })
  alt DB yozuvi yiqilsa
    S->>SG: remove(fileId)  (kompensatsiya)
  end
  S-->>C: image
  C-->>FE: 201 { _id, fileId, url, createdAt }
  Note over MW,EH: Istalgan joyda throw → errorHandler → { message, details? }
```

Fayl diskka yozilmaydi: `multer.memoryStorage()` → `InputFile.fromBuffer()`.
`url` DB'da saqlanmaydi, `toJSON` da `fileId` dan hisoblanadi. Endpoint yoki bucket
o'zgarsa, eski yozuvlar singan havolaga aylanmaydi.

## API

REST nomlash, ko'plikdagi resurslar, bitta javob shakli.

| Metod | Yo'l | Himoya | Javob |
|---|---|---|---|
| POST | `/api/auth/login` | rate-limit | `200 { user, accessToken }` + refresh cookie |
| POST | `/api/auth/refresh` | cookie | `200 { user, accessToken }` + yangi cookie |
| POST | `/api/auth/logout` | cookie | `204` |
| GET | `/api/auth/me` | auth | `200 user` |
| POST | `/api/auth/forgot-password` | rate-limit | `204` (email bor-yo'qligini oshkor qilmaydi) |
| POST | `/api/auth/reset-password` | bir martalik token | `204` |
| GET | `/api/products?page&limit&category&q` | — | `200 { items, total, page, limit }` |
| GET | `/api/products/:id` | — | `200 product` |
| POST | `/api/products` | auth | `201 product` |
| PATCH | `/api/products/:id` | auth | `200 product` |
| DELETE | `/api/products/:id` | auth | `204` |
| GET | `/api/categories` | — | `200 [category]` |
| POST · PATCH · DELETE | `/api/categories[/:id]` | auth | `201` · `200` · `204`, mahsulotlari bo'lsa `409` |
| GET | `/api/images?page&limit` | — | `200 { items, total, page, limit }` |
| POST | `/api/images` | auth | `201 image` |
| DELETE | `/api/images/:id` | auth | `204`, mahsulotda ishlatilayotgan bo'lsa `409` |
| GET | `/api/stats` | auth | `200 { products, categories, images }`, har biri `{ total, last24h, last3d }` |

Qoidalar:

- **Muvaffaqiyatli javob** — resursning o'zi. `{ message, data }` o'rami yo'q.
- **Xato** — har doim `{ message, details? }`. Kodlar: `400` validatsiya, `401` token,
  `404` topilmadi, `409` ziddiyat (unique, bog'langan ma'lumot), `429` rate-limit.
  `500` da faqat umumiy xabar qaytadi, tafsilot logga yoziladi.
- **Mongoose xatolari** markazda tarjima qilinadi: `CastError` → `400`, duplicate key
  `11000` → `409`, `ValidationError` → `400`.
- **Statistika** bitta endpoint'da, `Promise.all` bilan parallel hisoblanadi.

## Autentifikatsiya

```mermaid
sequenceDiagram
  participant FE as Vue SPA
  participant A as /api/auth
  participant DB as sessions

  FE->>A: POST /login
  A->>DB: session yaratish { user, tokenHash, expiresAt }
  A-->>FE: accessToken (body) + refresh cookie (httpOnly, path=/api/auth)

  FE->>A: POST /refresh (cookie)
  A->>DB: tokenHash bo'yicha topish
  alt topildi va muddati o'tmagan
    A->>DB: eski session o'chiriladi, yangisi yoziladi (rotation)
    A-->>FE: yangi accessToken + yangi cookie
  else topilmadi (qayta ishlatilgan yoki o'g'irlangan)
    A->>DB: shu foydalanuvchining hamma session'lari o'chiriladi
    A-->>FE: 401
  end

  FE->>A: POST /logout (cookie)
  A->>DB: faqat shu session o'chiriladi
  A-->>FE: 204 + cookie tozalanadi
```

| Qaror | Sababi |
|---|---|
| Public register yo'q. Foydalanuvchini `scripts/create-user.js` yoki keyinchalik `/api/users` yaratadi | Admin panelga begona kirmasin. Email tasdiqlash ham kerak bo'lmay qoladi. |
| Hamma kirgan foydalanuvchi teng huquqli, `role` maydoni hozircha yo'q | Register yopilgach, kirganlarning hammasi ishonchli. Ikkinchi turdagi foydalanuvchi paydo bo'lganda `role` + `requireRole()` qo'shiladi. |
| Access token: JWT, 15 daqiqa, frontend xotirasida | — |
| Refresh token: tasodifiy 32 bayt, JWT emas. DB'da faqat sha256 hash'i saqlanadi | DB sizib chiqsa ham token'lar ishlamaydi. |
| `sessions` kolleksiyasi, TTL indeks `expiresAt` | Bir necha qurilmadan kirish mumkin, eskirganlarni Mongo o'zi tozalaydi. |
| Refresh rotation va qayta ishlatishni aniqlash | O'g'irlangan refresh token bir marta ishlatilsa, hamma session'lar yopiladi. |
| Parol tiklash: tasodifiy token, hash + `expiresAt` (15 daq), bir martalik | Access token bilan aralashmaydi. Ishlatilgach o'chadi. |
| Parol validatsiyada o'zgartirilmaydi (`.escape()` yo'q), bcrypt cost 12 | — |
| `user.password` sxemada `select: false` | Parol hash'i tasodifan ham javobga tushmaydi. |
| Login va forgot-password'da rate-limit | Parol tanlash (brute-force) va xat bilan spam qilishga qarshi. |

## Ma'lumotlar modeli

```mermaid
erDiagram
  USER ||--o{ SESSION : "kirishlar"
  USER ||--o{ PRODUCT : "createdBy"
  CATEGORY ||--o{ PRODUCT : "category"
  IMAGE ||--o{ PRODUCT : "image"

  USER {
    string userName
    string email "unique, lowercase"
    string password "bcrypt, select:false"
    string resetTokenHash "select:false"
    date resetTokenExpires
  }
  SESSION {
    ObjectId user "index"
    string tokenHash "unique"
    date expiresAt "TTL index"
    string userAgent
  }
  PRODUCT {
    ObjectId category "index"
    ObjectId image
    ObjectId createdBy
    string title
    string description
    number price "min 0"
    string size
    number stock "min 0"
    bool isActive
    number discountPercent "0..100"
    date discountStart
    date discountEnd
  }
  CATEGORY {
    string name "unique"
  }
  IMAGE {
    string fileId "unique"
    ObjectId uploadedBy
  }
```

O'zgarishlar:

- **`Product.pictureUrl` (matn) → `Product.image` (ref).** Ishlatilayotgan rasmni o'chirib
  bo'lmaydi (`409`), mahsulot javobida `image.url` populate bilan keladi.
- **`discountedPrice` saqlanmaydi.** U `price`, `discountPercent` va sanalardan hisoblanadigan
  virtual maydon bo'ladi. Saqlangan qiymat eskirib qolardi.
- **`author` → `createdBy`.** Endi bu ruxsat emas, faqat audit maydoni. Mahsulotni
  tahrirlash huquqi hamma kirgan foydalanuvchida bor.
- **Kategoriya nomi unikalligi** — `unique` indeks. Kodda `findOne` bilan tekshirish
  kerak emas, ikki parallel so'rov ham dublikat yarata olmaydi.
- **Barcha modellar** `timestamps` va `toJSON` transform bilan: `__v`, maxfiy maydonlar olib
  tashlanadi, `url` kabi hisoblangan maydonlar qo'shiladi.

## Konfiguratsiya

1-bosqichda joriy qilingan: [src/config/env.js](src/config/env.js).

- **`.env` ni yuklash.** `dotenv` o'rniga Node'ning o'z flaglari ishlatiladi:
  - `npm run dev` → `node --watch --env-file=.env src/server.js`;
  - `npm run create-user` → `node --env-file=.env …`;
  - `npm start` → `node --env-file-if-exists=.env …`. Prod'da `.env` bo'lmasa, o'zgaruvchilar muhitdan olinadi.
- **Node ≥ 20.20** kerak (`--env-file-if-exists` uchun), u `engines` da yozilgan.
- **`.env` o'zgarsa, serverni qayta ishga tushirish kerak.** `--watch` faqat import qilingan
  `.js` fayllarni kuzatadi.
- **`process.env` ga murojaat** faqat `env.js` da. Boshqa fayllar `config` ni import qiladi.
- **Majburiy o'zgaruvchilar** start'da tekshiriladi. Yetishmasa, server ro'yxat bilan aniq xato
  beradi va to'xtaydi.
- **SMTP dev'da ixtiyoriy.** `SMTP_HOST` bo'sh bo'lsa, xat konsolga yoziladi. Prod'da
  (`NODE_ENV=production`) `SMTP_*` majburiy.

## Bog'liqliklar

| Olib tashlanadi | Sababi |
|---|---|
| ✅ `appwrite` | 1-bosqichda: yuklash va o'chirish baribir REST orqali edi, `getFileView`/`updateFile` ishlatilmasdi |
| ✅ `dotenv`, `nodemon` | 1-bosqichda: Node 20: `--env-file`, `--watch` |
| ✅ `express-fileupload`, `uploadthing`, `uuid`, `rimraf`, `stream` | 1-bosqichda: ishlatilmasdi |
| ✅ `axios`, `form-data` | 3-bosqichda: `node-appwrite` hammasini qiladi |

| Qo'shiladi | Sababi |
|---|---|
| ✅ `node-appwrite` | 3-bosqichda: server SDK, `InputFile.fromBuffer` |
| `express-rate-limit` | auth endpointlarini himoyalash |

| Yangilanadi | |
|---|---|
| ✅ `express` 4 → 5 | async xatolar. Controller'lardagi `try/catch` modullar ko'chirilganda (2–5) olib tashlanadi |
| ✅ `multer` 1 → 2 | 3-bosqichda: 1.x dagi DoS zaifliklari |
| ✅ `mongoose` 8 → 9, `nodemailer` 6 → 10, `bcrypt` 5 → 6 | 2026-12-09: `npm audit` → 0 zaiflik. Mongoose 9 Node ≥ 20.19 talab qiladi; `findByIdAndUpdate` da `new: true` o'rniga `returnDocument: "after"`. bcrypt 6 prebuilt, kompilyator kerak emas; bcrypt 5 hash'lari o'zgarishsiz tekshiriladi |

Qoladi: `mongoose`, `express-validator`, `multer`, `jsonwebtoken`, `bcrypt`, `cookie-parser`,
`cors`, `nodemailer`. Qo'shilgan: `express-rate-limit` (5-bosqich).

## Test

`npm test` — [test/api.test.js](test/api.test.js). Yangi paket yo'q: Node'ning o'z
`node:test` moduli va `fetch`. `app.js` `listen` qilmagani uchun test uni `app.listen(0)`
bilan tasodifiy portda ko'taradi.

- **Baza:** `DB_URL` dagi baza nomiga `-test` qo'shiladi (`admin-panel` → `admin-panel-test`)
  yoki `TEST_DB_URL` olinadi. Test bazasi boshida va oxirida tashlanadi (drop). Nomi `-test`
  bilan tugamasa, test ishlamaydi, shuning uchun asosiy baza tasodifan o'chmaydi.
- **Appwrite'ga murojaat qilinmaydi:** rasm yozuvi to'g'ridan DB'ga qo'yiladi.

Hamma narsani emas, singanda zarar katta bo'ladigan joylarni test qilamiz (7 ta test):

- himoyalangan endpointlar token'siz → `401`;
- noto'g'ri parol va noma'lum email bir xil `401`;
- login → `/me` → refresh (token almashadi) → logout → refresh `401`; refresh token tanada yo'q;
- almashtirilgan token grace'dan keyin qayta kelsa, joriy sessiya ham yopiladi;
- takror kategoriya nomi → `409`;
- validator `createdBy` va `_id` ni o'tkazmaydi (`POST` va `PATCH`);
- ishlatilayotgan kategoriya yoki rasmni o'chirish → `409`;
- mavjud bo'lmagan `category` va teskari chegirma sanalari → `400`.

## Ataylab qo'shilmaydigan narsalar

| Qo'shilmaydi | Nega | Qachon qo'shiladi |
|---|---|---|
| TypeScript | 5 ta kichik modul uchun build zanjiri ortiqcha | jamoa kattalashsa yoki modullar 10+ bo'lsa |
| Repository qatlami | Mongoose model'ining o'zi repository | DB almashtirilsa |
| DI konteyner | ES modullar va singleton yetarli | hech qachon, ehtimol |
| DTO class'lari | `toJSON` transform va `select: false` shu ishni qiladi | — |
| Logger kutubxonasi | `console.error` yetarli | prod'da log yig'ish tizimi ulanganda (`pino`) |

## O'tish rejasi

Har bir bosqich alohida chiqadi va ishlaydigan holatda qoladi.

| # | Bosqich | Frontend'ga ta'siri |
|---|---|---|
| 0 ✅ | **Shoshilinch tuzatishlar, eski kodda (2026-12-09):** `GET /auth/get-user` olib tashlandi (frontend ishlatmasdi), `product.edit` endi `author` ni o'zgartirmaydi, `POST /auth/register` yopildi, uning o'rniga `npm run create-user` skripti | register rejimi login sahifasidan olib tashlandi |
| 1 ✅ | **Skelet (2026-12-09):** `src/app.js` + `src/server.js`, `src/config/env.js`, `src/common/` (`HttpError`, `auth`, `validate`, `notFound` + `errorHandler`), Express 5, o'lik kod, 8 ta paket, `vercel.json` va `README.md` olib tashlandi, `npm audit fix`. Domen papkalari (`routes/`, `controllers/`, `services/`, `models/`, `dtos/`, `validators/`, `middlewares/author`) o'z moduli ko'chirilguncha `backend/` ildizida qoladi | yo'q. Faqat noma'lum yo'l endi HTML emas, JSON `404` qaytaradi; noto'g'ri ID va JSON `500` emas, `400` |
| 2 ✅ | **`categories` va `stats` (2026-12-09):** `src/modules/categories` (model `categoryName` → `name`, unique indeks, validator, `409` mahsuloti bor kategoriyada), `src/modules/stats` (`GET /api/stats`, auth bilan). Eski `/api/category/*` va uchta `/statistics` olib tashlandi. Statistikani har bir modul service'i `createdStats()` orqali beradi | yo'q: frontend'da bu endpointlarni ishlatadigan sahifa hali yo'q |
| 3 ✅ | **`images` (2026-12-09):** `src/modules/images` + `src/integrations/storage.js` (`node-appwrite`), `common/middlewares/upload.js` (5 MB, rasm turlari, `413`/`415`), `common/pagination.js`. Fayl diskka yozilmaydi; `url` saqlanmaydi, `fileId` dan hisoblanadi; DB yozuvi yiqilsa fayl bucket'dan o'chiriladi. `GET/POST /api/images`, `DELETE /api/images/:id` (`204`; mahsulotda ishlatilsa `409`, hozircha `pictureUrl` matni bo'yicha). `file.service.js`, `image.dto.js`, `axios`, `form-data` olib tashlandi | yo'q: frontend'da rasmlar sahifasi hali yo'q |
| 4 ✅ | **`products` (2026-12-09):** `src/modules/products`. REST: `GET /api/products?page&limit&category&q`, `GET/PATCH/DELETE /api/products/:id`, `POST /api/products`. `pictureUrl` → `image` (ref), `author` → `createdBy` (faqat audit, `author.middleware` olib tashlandi), `status` → `isActive`, `discount` → `discountPercent`, `discountedPrice` virtual. Validatorlar + `matchedData`; `category` va `image` mavjudligi tekshiriladi; rasm va kategoriya o'chirishdagi `409` endi ref bo'yicha. Migratsiya skripti kerak bo'lmadi: `products` kolleksiyasi bo'sh edi. Validatsiya xatolari endi bir xil `{ path, msg }` shaklida, har maydonga bitta | yo'q: frontend'da mahsulotlar sahifasi hali yo'q |
| 5 ✅ | **`auth` (2026-12-09):** `src/modules/auth` + `common/access-token.js`, `integrations/mailer.js`, `common/middlewares/rate-limit.js`. Refresh token — tasodifiy 32 bayt, DB'da sha256, cookie `path=/api/auth`, javob tanasida yo'q; `sessions` (TTL), rotation va 10 s dan keyingi qayta ishlatishda hamma sessiyalar yopiladi. Parol tiklash: bir martalik token, 15 daq, javob doim `204`; yangi parol hamma sessiyalarni yopadi. Login xatosi bitta xabar bilan `401`. Rate-limit: muvaffaqiyatsiz login 10 / 15 daq, parol tiklash 5 / 15 daq. Parol `trim`/`escape` siz, bcrypt 12; eski (`escape` qilingan) hash'lar birinchi login'da yangilanadi. `normalizeEmail` o'rniga faqat `lowercase`. `JWT_REFRESH_SECRET_KEY`, `/activation`, `/recovery-account`, `isActivated`, `tokens` kolleksiyasi ishlatilmaydi. Ildizdagi eski papkalar butunlay yo'qoldi | `POST /auth/refresh`, `POST /auth/reset-password`, `AuthResponse` dan `refreshToken`, `IUser` dan `isActivated` olib tashlandi. Eski cookie bilan kirganlar bir marta qayta login qiladi |
| 6 ✅ | **Testlar (2026-12-09):** `test/api.test.js`, `npm test`, alohida `-test` bazasi. `.env.example` 5-bosqichda yangilangan | — |

2–5-bosqichlar bitta repo ichida bo'lgani uchun frontend shu commit'ning o'zida moslashtiriladi.
Eski va yangi API'ni yonma-yon saqlash shart emas.

## Qabul qilingan qarorlar

2026-12-09 da tasdiqlandi.

1. **Register yopiq.** Foydalanuvchini `npm run create-user` qo'shadi. Kelajakda register
   qaytsa, u bilan birga `role` va email tasdiqlash ham qaytadi.
2. ~~Vercel'ga deploy qilinmaydi.~~ 2026-12-09 da qayta ko'rib chiqildi: loyiha portfolio uchun
   Vercel'da public demo sifatida chiqadi, pastdagi [Deploy](#deploy-vercel) bo'limiga qarang.
3. **Mahsulotni yaratuvchisidan boshqa odam ham tahrirlay oladi, hamma teng.**
   `author.middleware` 4-bosqichda olib tashlanadi. 0-bosqichda u hali turibdi.

---

## Deploy (Vercel)

Bitta Vercel loyihasi, bitta domen (`admin.sultonovdev.uz`):

- **Frontend** — `frontend/dist` statik fayllar. `VITE_API_URL` bo'sh, API shu domenning `/api` ida.
- **Backend** — `api/index.js` serverless funksiya, u `backend/src/serverless.js` ni chaqiradi.
  `vercel.json` hamma `/api/*` so'rovlarini unga, qolganini SPA'ning `index.html` iga yo'naltiradi.
  Bir domen bo'lgani uchun refresh cookie (`SameSite=Lax`, `Secure`) cross-site muammosiz ishlaydi.
- **MongoDB ulanishi** har "issiq" funksiya nusxasida bir marta ochiladi va qayta ishlatiladi.
- **`trust proxy`** Vercel'da (`VERCEL=1`) avtomatik yoqiladi, rate-limit haqiqiy IP bo'yicha ishlaydi.
- **Yuklash limiti 4 MB**: Vercel funksiyalari 4.5 MB dan katta so'rov tanasini o'zi rad etadi.
- **Parol tiklash** prod'da SMTP'siz `503` qaytaradi; havolalar log'ga yozilmaydi.
- **Demo:** `DEMO_EMAIL` / `DEMO_PASSWORD` berilsa, login sahifasi `GET /api/demo/account` dan
  akkauntni ko'rsatadi. Vercel Cron har kuni 03:00 (UTC) da `GET /api/demo/reset` ni
  `CRON_SECRET` bilan chaqiradi: katalog o'chiriladi va `src/modules/demo/demo.data.js` dagi
  namunalar (SVG rasmlar bilan) qayta yoziladi. Shuning uchun demo **alohida bazada** ishlaydi.
  Birinchi to'ldirish: `npm run seed-demo`.
- **Atlas IP ro'yxati:** Vercel funksiyalarining IP manzili doimiy emas, shuning uchun
  `0.0.0.0/0` ochiladi; himoyani DB foydalanuvchisining paroli ushlaydi.
- **Frontend build'i** `vite build` (typecheck'siz): kit'dagi eski `TS6133` ogohlantirishlari
  `npm run build` ni to'xtatadi.

## Ochiq qolganlar

- **Eski parolni qabul qilish yo'li:** `auth.service.js` dagi `legacyEscape`. Hamma foydalanuvchi
  bir marta login qilgach olib tashlanadi. Shu bilan birga `auth.controller.js` dagi eski
  `path=/` cookie'ni tozalash qatori ham ketadi.
- **Frontend mobil ko'rinishi yo'q:** layout faqat desktop uchun.
- **Rasm preview yo'q:** Appwrite bepul tarifi `/preview` ni `403` bilan yopadi; asl rasmlar
  ishlatiladi. Sekinlashsa — yuklashda `sharp` bilan thumbnail.
- **Eski `tokens` kolleksiyasi** Atlas'da hali turibdi, kod uni ishlatmaydi.

## Eski kodning muammolari va yechimlar

Qayta qurishdan oldingi kod klassik qatlamli tuzilishda (`controllers/`, `services/`, `models/`, `routes/`),
qatlamlar esa ko'p joyda buzilgan.

| Eski kodda | Yangi arxitekturada |
|---|---|
| `GET /auth/get-user` hamma foydalanuvchini parol hash'i bilan qaytaradi | endpoint yo'q, `password` `select: false` |
| Register ochiq, rollar yo'q: har kim admin | public register yo'q, `create-user` skripti |
| Aktivatsiya xati yuborilmaydi, `isActivated` tekshirilmaydi, `/activation/:id` xom id oladi | register yo'q, demak aktivatsiya ham kerak emas |
| Parol tiklash token'i = access token, bir martalik emas | alohida tasodifiy token: hash, 15 daq, bir martalik |
| Bitta foydalanuvchiga bitta refresh token (ikkinchi qurilma birinchisini chiqaradi) | `sessions`, rotation, TTL |
| Kategoriya va rasmda ruxsat tekshiruvi yo'q, mahsulotda bor | o'qish `requireAuth`, yozish `requirePermission("<resurs>.write")` ortida; rollar `common/permissions.js` da (admin · editor · viewer), rol access token ichida |
| Product/category body to'g'ridan DB'ga (`author` ni almashtirish mumkin) | validator + `matchedData`, oq ro'yxat |
| 500 da `err.message` mijozga ketadi | umumiy xabar, tafsilot logda |
| Parolga `.escape()` qo'llanadi | olib tashlanadi (migratsiya: eski parollar `escape` qilib tekshiriladi va qayta hash'lanadi) |
| Multer'da limit yo'q | `upload.js`: 5 MB, `image/*` |
| Statistika 3 controller'da takrorlanadi, modelga to'g'ridan murojaat | `stats` moduli, bitta endpoint, `Promise.all` |
| `author.middleware` modelga to'g'ridan murojaat qiladi | olib tashlanadi |
| Controller'lar javob va xatoni o'zi yozadi, har joyda `try/catch` | Express 5 + markaziy `errorHandler` |
| `file.service`: brauzer SDK + axios aralash, diskka vaqtinchalik fayl | `integrations/storage.js`, `node-appwrite`, buffer'dan |
| `dotenv.config()` 6 joyda, env tekshirilmaydi, Appwrite import paytida crash beradi | `config/env.js`, start'da aniq xabar bilan tekshiruv |
| `/get`, `/create`, `/edit` va `/update` aralash, birlik va ko'plik aralash | REST, ko'plik |
| Javob shakli har xil, yaratishda `200` | resursning o'zi, `201`/`204` |
| `pictureUrl` matni: rasm o'chirilsa havola sinadi. Kategoriya o'chirilsa mahsulotlar osilib qoladi | ref + `409` |
| `if (!find())` hech qachon ishlamaydi, `catch (e) { throw e }` | yo'qoladi |
| `limit` ga chegara yo'q | `pagination.js`, `limit ≤ 100` |
| 5 ta ishlatilmaydigan paket, `module/appwrite.js`, `author.dto.js`, `*.js~`, `public/` | 1-bosqichda tozalanadi |
| Test yo'q | `node:test`, eng xavfli oqimlar |
