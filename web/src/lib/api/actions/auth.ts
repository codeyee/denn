import { api } from "../api";
import type { Profile } from "@/lib/types";

export const authActions = {
  patchProfile: (data: Partial<Profile>): Promise<Profile> => {
    return api.patch<Profile>("/auth/user/", data, true);
  },

};
