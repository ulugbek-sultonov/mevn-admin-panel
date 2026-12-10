export interface PageQuery {
  page: number;
  limit: number;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export interface ICategory {
  _id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface IImage {
  _id: string;
  fileId: string;
  url: string;
  createdAt: string;
}

export interface IProduct {
  _id: string;
  title: string;
  description: string;
  category: Pick<ICategory, "_id" | "name"> | null;
  image: Pick<IImage, "_id" | "url"> | null;
  price: number;
  size: string;
  stock: number;
  isActive: boolean;
  discountPercent: number;
  discountStart: string | null;
  discountEnd: string | null;
  discountedPrice: number | null;
  createdBy: { id: string; userName: string } | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProductInput {
  title: string;
  description: string;
  category: string;
  image: string;
  price: number;
  size: string;
  stock: number;
  isActive: boolean;
  discountPercent: number;
  discountStart: string | null;
  discountEnd: string | null;
}

export interface CreatedStats {
  total: number;
  last24h: number;
  last3d: number;
}

export interface InventoryStats {
  value: number;
  active: number;
  inactive: number;
  lowStock: number;
  outOfStock: number;
  onDiscount: number;
}

export interface CategoryStats {
  _id: string;
  name: string;
  count: number;
  stock: number;
  value: number;
}

export interface LowStockItem {
  _id: string;
  title: string;
  stock: number;
}

export interface DailyCreatedStats {
  date: string;
  products: number;
  images: number;
}

export interface IStats {
  products: CreatedStats;
  categories: CreatedStats;
  images: CreatedStats;
  inventory: InventoryStats;
  byCategory: CategoryStats[];
  lowStockItems: LowStockItem[];
  createdByDay: DailyCreatedStats[];
}

export interface FieldError {
  path: string;
  msg: string;
}
