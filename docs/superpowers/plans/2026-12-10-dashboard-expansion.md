# Admin panelni kengaytirish rejasi

Holat: reja, 2026-12-10. Kod hali yozilmagan.

## Maqsad

Panel hozir uchta CRUD'dan iborat (mahsulot, kategoriya, rasm). Maqsad uni portfolio uchun
"ishlayotgan tizim"dek ko'rsatish: haqiqiy ko'rsatkichlar, grafiklar, buyurtma oqimi, sozlamalar.
Ustuvorlik — **haqiqiy ma'lumot**. Mock faqat backend'da umuman modeli yo'q joyda (buyurtmalar)
ishlatiladi va UI'da shunday deb belgilanadi.

## Qoidalar

- **UI:** avval `frontend/src/components/ui/*` va `components/widgets/*`. Yangi umumiy komponent
  faqat bitta: `AppBarChart` (3-bosqich), kutubxonasiz.
- **Backend:** shu reja doirasida faqat `GET /stats` kengaytiriladi (1-bosqich). Foydalanuvchi va
  rollar backend'i alohida spec bo'yicha qilinadi (pastga qarang).
- **Mock:** `services/<entity>.service.ts` ichida, haqiqiy API bilan bir xil shaklda `Promise`
  qaytaradi. Haqiqiy API'ga o'tish = bitta service faylini almashtirish. Komponent va store mock'ni
  bilmaydi. Mock sahifa sarlavhasida `AppBadge` "Demo ma'lumot".
- **Modul shabloni** (`frontend/AGENTS.md`): `views/<m>/{index.vue, Routes.ts, store/}`,
  `Routes.ts` → `app/config/router/MainRoutes.ts`, menyu bandi → `app/config/layouts/menu.ts`,
  matnlar → `app/config/i18n/locales/{uz,ru,en}.ts` (uchalasiga ham).
- Toast va tasdiqlash oynasi sahifada `useToast()` / `useConfirm()` orqali chaqiriladi
  (`AppToastHost` / `AppConfirmHost` `App.vue` da allaqachon turibdi).

## Bog'liq hujjat: Boshqaruv bo'limi

Foydalanuvchilar, rollar va ruxsatlar —
[spec](../specs/2026-12-09-management-design.md)
va [reja](2026-12-09-management.md). Haqiqiy backend bilan, mock'siz.
Shu rejadagi tartibda **2-bosqich** sifatida turadi.

Unga ta'sir qiladigan joylar:
- Spec'da `GET /stats` — "faqat kirgan bo'lish". Kengaytirilgan `/stats` mahsulot bo'yicha
  agregatlar qaytaradi, shuning uchun Boshqaruv qilinganda `inventory`, `byCategory`,
  `lowStockItems` faqat `products.read` bo'lsa qaytadi (aks holda maydon yo'q, dashboard o'sha
  bloklarni yashiradi).
- Yangi sahifalarning ruxsat kodlari katalogga qo'shiladi: `orders` (read, update),
  `analytics` (read). Settings sahifasi ruxsatsiz — u faqat brauzerdagi sozlamalarni o'zgartiradi.

---

## 1-bosqich: Dashboard — haqiqiy ko'rsatkichlar

### Backend: `GET /stats` kengaytmasi

Mavjud kalitlar (`products`, `categories`, `images`) o'zgarmaydi, yangilari qo'shiladi:

```js
{
  products, categories, images,          // {total, last24h, last3d} — avvalgidek
  inventory: {
    value,       // Σ price × stock (chegirmasiz narx)
    active,      // isActive: true
    inactive,
    lowStock,    // 0 < stock <= LOW_STOCK (5)
    outOfStock,  // stock === 0
    onDiscount,  // discountPercent > 0 va hozir [discountStart, discountEnd] oralig'ida
  },
  byCategory: [{_id, name, count, stock, value}],   // count bo'yicha kamayish tartibida
  lowStockItems: [{_id, title, stock}],             // stock bo'yicha o'sish, 5 ta, stock <= LOW_STOCK
  createdByDay: [{date: "2026-12-01", products, images}], // oxirgi 90 kun, bo'sh kunlar yo'q
}
```

- Joylashuv: `product.service.js` ga `inventoryStats()` (bitta `$facet` aggregate: inventory,
  byCategory `$lookup` bilan, lowStockItems), `common/created-stats.js` ga
  `createdByDay(Model, days)` (`$dateToString`, `timezone: "Asia/Tashkent"`). `stats.service.js`
  ularni `Promise.all` ga qo'shadi.
- `LOW_STOCK = 5` — `product.service.js` dagi konstanta.
- Bo'sh kunlarni 0 bilan to'ldirish frontendda (backend faqat bor kunlarni qaytaradi).
- Test (`backend/test/api.test.js`): stock 0, 3, 10 va faol chegirmali mahsulotlar yaratiladi →
  `inventory` sonlari, `byCategory[0].count`, `lowStockItems` tartibi, `createdByDay` da bugungi
  kun tekshiriladi.
- Frontend: `models/catalog.ts` dagi `IStats` kengaytiriladi.

### Frontend: `views/dashboard/index.vue` (route `/`)

- **KPI qatori** (`AppCard`): ombor qiymati, faol/nofaol mahsulotlar, kam qolgan, tugagan,
  chegirmadagi. Kam qolgan va tugagan — `AppBadge` `warning` / `error` tone bilan.
  O'sish foizi ko'rsatilmaydi (taqqoslash uchun ma'lumot yo'q); o'rniga mavjud
  `last24h` / `last3d`.
- **Tezkor amallar** (`AppButton`): + Mahsulot, + Kategoriya, + Rasm yuklash — mos sahifalarga
  router orqali.
- **Kategoriyalar taqsimoti** (`AppCard` + `AppTable`): nomi, mahsulotlar soni, qoldiq, qiymat.
- **Kam qolgan mahsulotlar** (`AppTable`, `to` bilan mahsulot sahifasiga): `lowStockItems`.
- **So'nggi qo'shilganlar** (`AppTable`): mavjud `GET /products?limit=5` (ro'yxat allaqachon
  `createdAt` bo'yicha kamayish tartibida).
- Xato: mavjud `AppAlert`.

## 2-bosqich: Boshqaruv bo'limi

Alohida spec va reja bo'yicha (yuqoriga qarang). Bu rejada takrorlanmaydi.

## 3-bosqich: Analitika (`/analytics`)

Hammasi haqiqiy ma'lumot: 1-bosqichdagi `/stats`.

- **`AppBarChart`** (`components/ui/`, yangi): ustunli grafik, `<div>` + CSS height yoki inline
  SVG, kutubxonasiz. Props: `items: {label, value}[]`, ixtiyoriy ikkinchi seriya. Tooltip —
  mavjud `AppTooltip`. Ranglar faqat token orqali. Yorug'/qorong'i mavzuda tekshiriladi.
- **Davr tanlash:** `AppToolbar` tab'lari — `7 kun`, `30 kun`, `90 kun` (`createdByDay` frontendda
  kesiladi).
- **Grafiklar:** kunlar bo'yicha qo'shilgan mahsulot va rasmlar; kategoriyalar bo'yicha mahsulot
  soni (`byCategory`).
- **Jadval:** `byCategory` to'liq (`AppTable`, `sortable` ustunlar).
- **CSV eksport:** `AppButton` → `Blob` + `URL.createObjectURL`, joriy jadval ma'lumoti;
  `useToast()` bilan xabar.

## 4-bosqich: Buyurtmalar (`/orders`) — mock

Backend'da buyurtma modeli yo'q, shuning uchun mock. Lekin **haqiqiy mahsulotlardan** yasaladi,
aks holda mavjud bo'lmagan mahsulotlar darhol ko'zga tashlanadi.

- **`services/orders.service.ts`**: `List({page, limit, status, q})`, `Get(id)`,
  `UpdateStatus(id, status)`. Birinchi chaqiruvda mavjud `ProductService.List` dan mahsulotlar
  olinadi va ulardan doimiy seed bilan ~60 ta buyurtma generatsiya qilinadi (mijoz nomi, sana —
  oxirgi 30 kun, 1–4 ta mahsulot, narx — `discountedPrice`). Status o'zgarishlari
  `localStorage` da saqlanadi, F5 dan keyin yo'qolmaydi.
  `// ponytail: mock; haqiqiy orders API kelganda shu fayl almashtiriladi`.
- **Filter:** `AppToolbar` tab'lari soni bilan (`Hammasi`, `Yangi`, `Jarayonda`, `Yetkazildi`,
  `Bekor qilindi`) + qidiruv (mijoz yoki buyurtma raqami).
- **Jadval:** `AppTable` (status ustuni `tone` bilan badge) + `AppPagination`.
- **Tafsilot:** `AppModal` — `AppKeyValue` (mijoz, sana, summa, status) + mahsulotlar `AppTable`.
- **Status o'zgartirish:** modal ichida `AppSelect` → `UpdateStatus` → `useToast()`.
- Sarlavhada "Demo ma'lumot" badge'i.

## 5-bosqich: Sozlamalar (`/settings`) — haqiqiy

Mock kerak emas: `composables/useThemeSettings.ts` da allaqachon bor sozlamalar sahifaga chiqariladi.

- **Ko'rinish:** mavzu (yorug'/qorong'i), accent rang, radius, shrift o'lchami — `AppButtonGroup`
  yoki `AppSelect`, o'zgarish darhol qo'llanadi.
- **Til:** mavjud til almashtirgich bilan bir xil manba.
- **Profil:** ism va email `AppKeyValue` bilan faqat o'qish uchun (`auth.user`). Tahrirlash
  Boshqaruv bo'limi orqali.

---

## Keyinga qoldirilgan

| Nima | Sabab |
|---|---|
| Mijozlar (`/customers`) | Faqat mock bo'lardi, buyurtmalardan keyin ham qo'shimcha signal bermaydi. Kerak bo'lsa 4-bosqich mock'idan (`orders.service.ts` dagi mijozlar) yasaladi. |
| Audit log (`/activity`) | Management spec'da "Maqsad emas, alohida ish". Mock audit log ishonchsiz ko'rinadi. |
| Products: Grid/Table, bulk amallar | Bulk o'chirish `AppTable` ning `selectable` i bilan oson, lekin N ta so'rov ketadi. Asosiy bosqichlardan keyin. |
| Categories: mahsulotlar soni | `byCategory` tayyor bo'lgach bitta ustun — 1-bosqichdan keyin arzon qo'shimcha. |
| Images: format filtri | API'da filtr yo'q; faqat frontendda filtrlash sahifalash bilan noto'g'ri ishlaydi. |
| Images: kattalashtirish, URL nusxalash | `AppModal` + `navigator.clipboard` — kichik, istalgan vaqtda. |
