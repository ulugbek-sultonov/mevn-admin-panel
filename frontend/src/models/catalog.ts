// Shapes returned by the backend API (backend/ARCHITECTURE.md, "API").

export interface PageQuery {
  page: number;
  limit: number;
}

/** `GET` lists with `?page&limit`. */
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
  /** Public view URL, computed by the backend. */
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
  /** Price with the discount applied while it is running, otherwise `null`. */
  discountedPrice: number | null;
  createdBy: { id: string; userName: string } | null;
  createdAt: string;
  updatedAt: string;
}

/** Body of `POST /products` and `PATCH /products/:id`. */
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

export interface IStats {
  products: CreatedStats;
  categories: CreatedStats;
  images: CreatedStats;
}

/** `details.errors` of a 400 response: one message per field. */
export interface FieldError {
  path: string;
  msg: string;
}
