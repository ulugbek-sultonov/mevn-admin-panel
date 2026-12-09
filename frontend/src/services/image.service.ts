import { api } from "./api.service";
import type { IImage, PageQuery, Paginated } from "@/models/catalog";

export const ImageService = {
  List(params: PageQuery) {
    return api.get<Paginated<IImage>>("/images", { params });
  },
  Upload(file: File) {
    const form = new FormData();
    form.append("image", file);
    return api.post<IImage>("/images", form);
  },
  Delete(id: string) {
    return api.delete(`/images/${id}`);
  },
};
