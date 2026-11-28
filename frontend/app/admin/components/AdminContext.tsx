"use client";
import { createContext, useContext } from "react";
import type { AdminUser } from "../types/admin";
export const AdminContext = createContext<AdminUser | null>(null);
export const useAdmin = () => useContext(AdminContext);
export const useCanManage = () => ["SUPER_ADMIN", "MANAGER"].includes(useAdmin()?.role || "");
