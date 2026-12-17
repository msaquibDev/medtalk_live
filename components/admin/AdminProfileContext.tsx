"use client";

import { createContext, useContext } from "react";

export type AdminProfile = {
  id: string;
  name: string;
  email: string;
  phoneCode: string;
  mobile: string;
  affiliation: string;
  specialityId: string;
  profileImage: string | null;
  role: "admin";
};

export const defaultAdminProfile: AdminProfile = {
  id: "",
  name: "",
  email: "",
  phoneCode: "+91",
  mobile: "",
  affiliation: "",
  specialityId: "",
  profileImage: null,
  role: "admin",
};

type AdminProfileContextValue = {
  profile: AdminProfile;
  updateProfile: (profile: AdminProfile) => void;
};

export const AdminProfileContext = createContext<AdminProfileContextValue | null>(null);

export function useAdminProfile() {
  const context = useContext(AdminProfileContext);
  if (!context) throw new Error("useAdminProfile must be used within AdminProfileContext");
  return context;
}
