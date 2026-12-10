# Admin Panelni Kengaytirish Rejasi (Frontend-only)

> **Asosiy qoida:** Barcha yangi sahifa va bo‘limlar faqat mavjud UI komponentlar (`frontend/src/components/ui/*` va `widgets/*`) yordamida quriladi. Backend API o‘zgartirilmaydi; yangi bo‘limlar uchun mock data (`frontend/src/mocks/` yoki store) ishlatiladi.

## Mavjud UI Komponentlar Ro‘yxati
- **Layout & Container:** `AppCard`, `AppCardHeader`, `AppPageItem`, `AppToolbar`, `AppSidebar`
- **Data Display:** `AppTable`, `AppBadge`, `AppKeyValue`, `AppAlert`, `AppPagination`, `AppTooltip`
- **Forms & Actions:** `AppButton`, `AppButtonGroup`, `AppIconButton`, `AppInput`, `AppSelect`, `AppTextarea`, `AppCheckbox`, `AppSwitch`, `AppFormField`
- **Overlays:** `AppModal`, `AppDialog`, `AppConfirmHost`, `AppToast`, `AppToastHost`
- **Icons:** `AppIcon` (`ui/icons.ts`)

---

## Bosqichma-bosqich Reja

### 1-bosqich: Asosiy Dashboard (`/dashboard`) ni boyitish
- **KPI kartochkalar:** `AppCard` + `AppCardHeader` + `AppBadge` (o‘sish foizlari va holatlar uchun) + `AppIcon`.
- **Tezkor amallar (Quick Actions):** `AppButton` / `AppButtonGroup` (+ Yangi mahsulot, + Kategoriya, + Rasm yuklash).
- **Kategoriyalar taqsimoti va statistika:** `AppCard` ichida `AppKeyValue` va `AppTable` orqali Top kategoriyalar / Top mahsulotlar ro‘yxati.
- **So‘nggi harakatlar (Recent Activity):** `AppCard` + `AppTable` (yoki `AppPageItem`) orqali oxirgi qo‘shilgan/tahrirlangan elementlar.
- **Bildirishnoma / Eslatma:** `AppAlert` orqali tizim holati yoki demo/mock eslatmalar.

### 2-bosqich: Buyurtmalar sahifasi (`/orders`)
- **Filter va qidiruv:** `AppToolbar` + `AppInput` (qidiruv) + `AppSelect` (status: `Yangi`, `Jarayonda`, `Yetkazildi`, `Bekor qilindi`).
- **Buyurtmalar jadvali:** `AppTable` + `AppBadge` (status ranglari) + `AppPagination`.
- **Buyurtma tafsilotlari:** `AppModal` (yoki `AppDialog`) ichida `AppKeyValue` (mijoz, sana, summa) va mahsulotlar ro‘yxati (`AppTable`).
- **Statusni o‘zgartirish:** `AppSelect` + `AppToast` (muvaffaqiyat xabari).

### 3-bosqich: Mijozlar sahifasi (`/customers`)
- **Qidiruv va filter:** `AppToolbar` + `AppInput` + `AppSelect` (faol / nofaol).
- **Mijozlar jadvali:** `AppTable` + `AppBadge` + `AppPagination`.
- **Mijoz profili modali:** `AppModal` ichida `AppKeyValue` va mijozning oxirgi buyurtmalari.

### 4-bosqich: Analitika va Hisobotlar sahifasi (`/analytics`)
- **Davr tanlash:** `AppButtonGroup` (`7 kun`, `30 kun`, `90 kun`) yoki `AppSelect`.
- **Statistik kartochkalar:** `AppCard` + `AppKeyValue` + `AppBadge`.
- **Top mahsulotlar va kategoriyalar jadvali:** `AppTable` + `AppPagination`.
- **Eksport:** `AppButton` (CSV yuklab olish — frontendda) + `AppToast`.

### 5-bosqich: Foydalanuvchilar va Rollar (`/users`)
- **Foydalanuvchilar jadvali:** `AppTable` + `AppBadge` (`admin`, `editor`, `viewer`) + `AppSwitch` (faol/bloklangan).
- **Yangi foydalanuvchi / Rol tahrirlash:** `AppModal` + `AppFormField` + `AppInput` + `AppSelect` + `AppButton`.
- **O‘chirish tasdig‘i:** `AppConfirmHost` / `AppDialog`.

### 6-bosqich: Faoliyat tarixi / Audit Log (`/activity`)
- **Filterlar:** `AppToolbar` + `AppInput` + `AppSelect` (amal turi: `Create`, `Update`, `Delete`, `Login`).
- **Tarix jadvali:** `AppTable` + `AppBadge` + `AppPagination`.

### 7-bosqich: Sozlamalar sahifasi (`/settings`)
- **Bo‘limlar almashinuvi:** `AppButtonGroup` (Profil, Tizim, Bildirishnomalar, Xavfsizlik).
- **Forma elementlari:** `AppCard` + `AppFormField` + `AppInput` + `AppSelect` + `AppSwitch` + `AppTextarea` + `AppButton`.
- **Saqlash xabarnomasi:** `AppToast`.

### 8-bosqich: Mavjud sahifalarni kuchaytirish (`Products`, `Categories`, `Images`)
- **Products:** `AppButtonGroup` (Grid/Table ko‘rinishi), `AppCheckbox` (ko‘p tanlov / bulk actions), `AppModal` (tez ko‘rish).
- **Categories:** `AppKeyValue` / `AppBadge` (har bir kategoriyadagi mahsulotlar soni).
- **Images:** `AppSelect` (format bo‘yicha filter), `AppModal` (rasmni kattalashtirib ko‘rish), `AppIconButton` + `AppToast` (URL nusxalash).

---

## Navigatsiya va I18n
- Har bir yangi sahifa uchun `frontend/src/app/router/` ga route qo‘shiladi.
- `AppSidebar` (`widgets/sidebar.ts`) da guruhlangan menyu bandlari yangilanadi.
- Barcha matnlar `uz.ts`, `en.ts`, `ru.ts` i18n fayllariga qo‘shiladi.
