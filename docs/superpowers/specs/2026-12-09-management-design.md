# Boshqaruv bo'limi: foydalanuvchilar, rollar va sahifa × action ruxsatlari

Holat: dizayn, 2026-12-09. Kod hali yozilmagan.

## Maqsad va sabab

Panelga IHMA loyihalaridagi (`ihma_adm_frontend/views/management`) kabi **Boshqaruv** bo'limi
qo'shiladi: foydalanuvchilarni qo'shish/tahrirlash/bloklash, rollar yaratish va har bir rolga
sahifa bo'yicha action ruxsatlarini berish. Loyiha portfolio: ish beruvchiga korporativ
tizimlardagi ruxsat boshqaruvi tajribasini ko'rsatadi.

Hozirgi holat (`b748df0`): rollar kodda qotirilgan (`backend/src/common/permissions.js`:
admin/editor/viewer), permission'lar resurs darajasida (`products.write`), rol nomi access
token ichida, `User.role` — bitta satr. Bu commit hali push qilinmagan va prod'ga chiqmagan.

## Talablar (foydalanuvchi aytgan)

1. Har bir sahifa action'larga bo'linadi (read, create, update, delete…). Faqat `read` bori
   sahifani ko'radi, hech narsani o'zgartira olmaydi.
2. Boshqaruv sahifalari ham shu qoidada: kimgadir `users.read` berilsa, u foydalanuvchilarni ko'ra oladi.
3. Rollarni **faqat admin** yaratadi va foydalanuvchilarga **faqat admin** biriktiradi.

## Maqsad emas

- Tashkilot/hudud bo'yicha cheklash (IHMA'dagi Organizations/Regions tablari).
- Foydalanuvchi o'zini ro'yxatdan o'tkazishi (register yopiq qoladi).
- Email orqali taklif yuborish.
- Rol nomini ko'p tilda saqlash (IHMA'dagi `translates`).
- Audit log (alohida ish).

## Anti-maqsad (texnik ishlasa ham muvaffaqiyatsizlik)

- Admin bo'lmagan foydalanuvchi o'ziga yoki boshqaga ruxsat qo'sha olsa (privilege escalation).
- Bloklangan foydalanuvchi yoki olib tashlangan ruxsat bir muddat ishlab tursa.
- Admin o'zini bloklab yoki adminlikdan chiqarib, tizimni adminsiz qoldirsa.
- UI tugmani yashirsa-yu, API ruxsatsiz so'rovni qabul qilsa. UI faqat yashiradi, API har doim tekshiradi.

## Yondashuvlar

### Boshqa sahifa kerak bo'lgan ro'yxatlar

Mahsulot sahifasi kategoriya va rasm ro'yxatini ishlatadi. Ikki yo'l ko'rildi:
- **Alohida select API (tanlandi, foydalanuvchi taklifi):** `GET /categories/select-list`,
  `GET /images/select-list`, faqat kirish talab qilinadi va minimal maydonlar qaytadi. Har bir
  endpoint bitta ruxsat bilan ochiladi, modullar ruxsatlari bir-biriga bog'lanmaydi, ortiqcha
  maydon (vaqt, muallif) chiqmaydi. IHMA'dagi `SelectList` shabloni.
- "Birortasi bo'lsa" ruxsati (`categories.read` **yoki** `products.read`): yangi endpoint
  kerak emas, lekin har bir ro'yxat ruxsati boshqa modullarga bog'lanib boradi va to'liq
  ma'lumot chiqib ketadi. Rad etildi.

### Ruxsat har so'rovda qayerdan olinadi

| | Har so'rovda DB'dan (tanlandi) | Permission'lar access token'da |
|---|---|---|
| Bloklash / ruxsat olib tashlash | darhol | 15 daqiqagacha kechikadi |
| Narx | har so'rovga +1 `findById().populate("roles")` | DB'ga murojaat yo'q |
| Token | faqat `{id}` | permission ro'yxati bilan kattalashadi |

Tanlov: **DB'dan** (IHMA'dagi `UserLoader` bilan bir xil). Sabab: bloklash darhol ishlashi kerak,
qo'shimcha so'rov narxi Atlas'da sezilmaydi. Token versiyasi bilan keshlash — bu hajm uchun
ortiqcha, ataylab qilinmaydi.

Permission katalogi qayerda: **kodda** qoladi (uni tekshiradigan ham kod; DB'dagi katalog kod bilan
sinxron saqlashni talab qiladi). **Rollar DB'da** (admin UI'dan tahrirlaydi).

## Ruxsat modeli

### Katalog (kodda, `backend/src/common/permissions.js`)

Sahifa va uning action'lari. Frontend ham shu ro'yxatni `GET /api/roles/catalog` dan oladi
(jadvalni chizish uchun), qo'lda takrorlanmaydi.

| Sahifa (`page`) | Action'lar | Izoh |
|---|---|---|
| `products` | read, create, update, delete | |
| `categories` | read, create, update, delete | |
| `images` | read, create, delete | rasmni tahrirlash yo'q |
| `users` | read, create, update | yozish faqat admin (🔒) |
| `roles` | read, create, update, delete | yozish faqat admin (🔒) |

Kod formati: `<page>.<action>`, masalan `products.update`.

**Faqat admin** action'lar (`users.create`, `users.update`, `roles.create`, `roles.update`,
`roles.delete`) katalogda `adminOnly: true` bilan belgilanadi: ular rolga **berilmaydi** (API rad
etadi, UI'da qulf belgisi), faqat admin rolining egasida bo'ladi.

Foydalanuvchini o'chirish yo'q — faqat bloklash (`users.update` ichida). Sabab: mahsulot va
rasmlarda `createdBy`/`uploadedBy` havolalari bor.

### Rol (`roles` kolleksiyasi)

```
{ name: String (unique, trim, ≤100), description?: String (≤300),
  permissions: [String]  // katalogdagi kodlar, adminOnly'lar emas
  isSystem: Boolean      // faqat "admin" uchun true
  timestamps }
```

- **Admin roli**: `isSystem: true`, nomi `admin`. Uning permission'lari saqlanmaydi — egasi
  **katalogdagi hamma narsaga**, shu jumladan adminOnly'larga ega. Bu rolni tahrirlab ham,
  o'chirib ham bo'lmaydi.
- Admin roli ilova ishga tushganda yo'q bo'lsa yaratiladi (idempotent upsert; serverless'da
  birinchi ulanishda). `create-user` skripti ham uni ishlatadi.
- Rol saqlanganda: noma'lum kod → 400; adminOnly kod → 400; create/update/delete bor bo'lsa
  o'sha sahifaning `read` i server tomonda ham qo'shiladi.
- Foydalanuvchiga biriktirilgan rolni o'chirib bo'lmaydi → 409 (kategoriya/rasmdagi qoida bilan bir xil).

### Foydalanuvchi (`User`)

`role: String` (b748df0 dagi) **olib tashlanadi**, o'rniga:

```
roles: [ObjectId → Role]   // bir nechta bo'lishi mumkin, ruxsatlar yig'indisi
isActive: Boolean, default true
```

Samarali ruxsatlar = barcha rollaridagi `permissions` birlashmasi; rollardan biri admin bo'lsa —
katalogning hammasi. Bloklangan (`isActive: false`) foydalanuvchi: login 401. Avval parol tekshiriladi;
parol to'g'ri bo'lsagina "Foydalanuvchi bloklangan" deyiladi, aks holda odatdagi "Email yoki parol
noto'g'ri" — bloklangan holat parolni bilmaganga oshkor bo'lmaydi *(builder'ning qarori)*, refresh 401, har qanday himoyalangan so'rov 401. Bloklashda uning
barcha sessiyalari o'chiriladi.

Rolsiz foydalanuvchi faqat dashboard'ni ko'radi.

## API

`requireAuth`: tokendan `id` → `User.findById(id).populate("roles")` (lean) → bloklangan yoki
topilmasa 401 → `req.user = {id, isAdmin, permissions: Set}`.
`requirePermission(code)`: requireAuth + `permissions.has(code)` aks holda 403. Bitta endpoint
hech qachon ikki xil ruxsat bilan ochilmaydi: boshqa sahifa formasi uchun kerak bo'lgan ro'yxatlar
alohida **select API**'dan olinadi (IHMA'dagi `…SelectList` endpointlari kabi).
Access token'dan `role` olib tashlanadi (yana faqat `{id}`).

| Endpoint | Ruxsat |
|---|---|
| `GET /products`, `GET /products/:id` | `products.read` |
| `POST/PATCH/DELETE /products…` | `products.create/update/delete` |
| `GET /categories` | `categories.read` |
| `GET /categories/select-list` → `[{_id, name}]` | faqat kirgan bo'lish (mahsulot filtri va formasi uchun) |
| `POST/PATCH/DELETE /categories…` | `categories.create/update/delete` |
| `GET /images` | `images.read` |
| `GET /images/select-list` (`?page&limit`) → `{items: [{_id, url}], total, page, limit}` | faqat kirgan bo'lish (mahsulot formasidagi rasm tanlagich uchun) |
| `POST/DELETE /images…` | `images.create/delete` |
| `GET /stats` | faqat kirgan bo'lish |
| `GET /users` (`?page&limit&q`), `GET /users/:id` | `users.read` |
| `POST /users` `{userName, email, password, roles[], isActive}` | `users.create` (admin) |
| `PATCH /users/:id` `{userName?, email?, password?, roles?, isActive?}` | `users.update` (admin) |
| `GET /roles`, `GET /roles/:id`, `GET /roles/catalog` | `roles.read` (catalog — `roles.read`) |
| `POST/PATCH/DELETE /roles…` | `roles.create/update/delete` (admin) |

`/auth/me` va login/refresh javobidagi `user`: `{id, userName, email, isAdmin, roles: [{id, name}], permissions: string[]}`
(`roles` — header badge'i uchun) *(builder'ning qarori)*
(`role` maydoni ketadi).

Himoya qoidalari (API'da):
- Admin o'zini bloklay olmaydi va o'zidan admin rolini olib tashlay olmaydi (400).
- Sessiyalar **faqat** parol o'zgarganda va bloklashda yopiladi. Rollar o'zgarishi yoki blokdan
  chiqarish sessiyalarga tegmaydi: ruxsat har so'rovda DB'dan o'qilgani uchun rol o'zgarishi
  keyingi so'rovdayoq kuchga kiradi, chiqarib yuborish xavfsizlikka hech narsa qo'shmaydi.
- Faol admin qolmaydigan har qanday o'zgarish (oxirgi faol adminni bloklash yoki undan admin rolini
  olish, shu jumladan ikki admin bir vaqtda bir-birini) → 400. *(builder'ning qarori)*
- `users` javoblarida parol, reset token hech qachon chiqmaydi (`select: false` saqlanadi).

## Frontend

Menyuga yangi bo'lim (sidebar section) **Boshqaruv**: Foydalanuvchilar, Rollar. Modullar:
`views/users/`, `views/roles/` (mavjud modul shabloni: `Routes.ts`, `index.vue`, `edit.vue`, `store/`).

- `auth.can(code)` saqlanadi; `isAdmin` qo'shiladi. Router `meta.permission` — sahifaning `read`
  kodi (masalan `users.read`); yo'q bo'lsa `/` ga. Menyu elementlari ham `read` bo'yicha yashiriladi.
- **Foydalanuvchilar ro'yxati**: jadval (ism, email, rollar badge'lari, holat badge'i, yaratilgan),
  qidiruv, sahifalash. "Qo'shish" va tahrirlash faqat admin'da.
- **Foydalanuvchi formasi** (`/users/new`, `/users/:id`): ism, email, parol (yangida majburiy,
  tahrirda ixtiyoriy "yangi parol"), rollar (`AppSelect multiple`), faol/bloklangan (`AppSwitch`).
  `users.read` bo'lib admin bo'lmasa — o'sha sahifa faqat o'qish uchun (maydonlar `disabled`, saqlash yo'q).
- **Rollar ro'yxati**: nomi, tavsif, nechta foydalanuvchida, admin roli "tizim" badge'i bilan.
- **Rol formasi** (`/roles/new`, `/roles/:id`): nomi, tavsif va ruxsat jadvali:

```
┌──────────────────┬──────┬────────┬────────┬────────┐
│ Sahifa           │ Read │ Create │ Update │ Delete │
├──────────────────┼──────┼────────┼────────┼────────┤
│ Mahsulotlar      │  ☑   │   ☑    │   ☑    │   ☐    │
│ Kategoriyalar    │  ☑   │   ☐    │   ☐    │   ☐    │
│ Rasmlar          │  ☑   │   ☑    │   —    │   ☐    │
│ Foydalanuvchilar │  ☑   │   🔒   │   🔒   │   —    │
│ Rollar           │  ☐   │   🔒   │   🔒   │   🔒   │
└──────────────────┴──────┴────────┴────────┴────────┘
— sahifada bunday action yo'q    🔒 faqat admin (tooltip bilan)
```
  Create/update/delete belgilansa `read` o'zi belgilanadi; `read` olinsa o'sha qatordagi hammasi
  olinadi. Admin roli ochilsa — jadval hammasi belgilangan va qulflangan, saqlash yo'q.
- **Katalog sahifalari** (`products`, `categories`, `images`): hozirgi `*.write` tekshiruvlari
  action'larga bo'linadi (qo'shish → `create`, qalam → `update`, savat → `delete`). Mahsulot sahifasi
  (`/products/:id`) `products.read` bilan ochiladi; `products.update` bo'lmasa maydonlar `disabled`,
  "Saqlash" yo'q. `/products/new` — `products.create`.
- Mahsulot sahifalari (`views/products/store/index.ts`, `store/edit.ts`) kategoriya va rasmlarni
  `CategoryService.SelectList()` / `ImageService.SelectList()` orqali oladi, `List()` orqali emas.
- Header'dagi rol badge'i: admin bo'lsa "Administrator", aks holda rollar nomlari (birinchisi + "+N").
- Hamma matn i18n (uz/ru/en).

## Migratsiya va demo

- `b748df0` push qilinmagan, shuning uchun eski `role` satrini ko'chirish kodi yozilmaydi; maydon
  shunchaki olib tashlanadi. Bazada `roles` maydoni yo'q foydalanuvchi = rolsiz.
- `npm run create-user -- <email> <name> [admin]`: `admin` berilsa admin rolini biriktiradi;
  berilmasa yangi foydalanuvchi rolsiz, mavjudining rollari o'zgarmaydi. Boshqa rollar UI'dan.
- **Demo** (`resetDemo`): "Kontent menejeri" rolini upsert qiladi (mahsulot: hammasi; rasm: hammasi;
  kategoriya: faqat read) va demo foydalanuvchiga faqat shu rolni beradi. Demo foydalanuvchi
  Boshqaruvni ko'rmaydi (foydalanuvchi tasdiqlagan: Boshqaruv portfolio'da skrinshotlar orqali
  ko'rsatiladi; shu bilan haqiqiy foydalanuvchilarning email'lari mehmonlarga ochilmaydi). Reset boshqa rollar va foydalanuvchilarga tegmaydi.
- Prod'ga chiqqach: `seed-demo` va egasi uchun `create-user … admin`.

## Testlar (backend, `node:test`)

- Rolning permission'lari bo'yicha 200/403 (bitta katalog sahifasi + boshqaruv).
- adminOnly kodni rolga yozish → 400; admin bo'lmagan `users.read` egasi `POST /users` → 403.
- Bloklangan foydalanuvchining mavjud access token'i keyingi so'rovda 401 (darhol ishlashni isbotlaydi).
- Rol o'zgarishi keyingi so'rovda kuchga kirishi.
- Admin o'zini bloklay olmaydi; biriktirilgan rolni o'chirish → 409; admin rolini tahrirlash/o'chirish → 400.

## Builder'ga qoldirilgan

- Fayl joylashuvi: `backend/src/modules/users/`, `backend/src/modules/roles/` (mavjud modul shabloni).
- UI tafsilotlari mavjud UI kit doirasida (`AppTable`, `AppSelect`, `AppSwitch`, `AppCheckbox`, `AppBadge`).
- Sahifalash va qidiruv parametrlarining standart qiymatlari (`common/pagination.js`).
