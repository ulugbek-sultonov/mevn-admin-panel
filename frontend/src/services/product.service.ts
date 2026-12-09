import { api } from "./api.service";
import type { IProduct, Paginated, PageQuery, ProductInput } from "@/models/catalog";

export const ProductService = {
  List(params: PageQuery & { q?: string; category?: string }) {
    return api.get<Paginated<IProduct>>("/products", { params });
  },
  Get(id: string) {
    return api.get<IProduct>(`/products/${id}`);
  },
  Create(data: ProductInput) {
    return api.post<IProduct>("/products", data);
  },
  Update(id: string, data: Partial<ProductInput>) {
    return api.patch<IProduct>(`/products/${id}`, data);
  },
  Delete(id: string) {
    return api.delete(`/products/${id}`);
  },
};
