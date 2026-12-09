import { api } from "./api.service";
import type { ICategory } from "@/models/catalog";

export const CategoryService = {
  List() {
    return api.get<ICategory[]>("/categories");
  },
  Create(name: string) {
    return api.post<ICategory>("/categories", { name });
  },
  Update(id: string, name: string) {
    return api.patch<ICategory>(`/categories/${id}`, { name });
  },
  Delete(id: string) {
    return api.delete(`/categories/${id}`);
  },
};
