import { api } from "./api.service";
import type { IStats } from "@/models/catalog";

export const StatsService = {
  Get() {
    return api.get<IStats>("/stats");
  },
};
