
import { apiRequest } from "./api";

export interface Driver {
  driver_id: number;
  user_id: number;
  name: string;
  email: string;
  role: string;
  license_number: string;
  phone: string;
  created_at: string;
}

interface DriversResponse {
  success: boolean;
  message: string;
  total: number;
  data: Driver[];
}

export async function getAllDrivers(): Promise<DriversResponse> {
  const token = sessionStorage.getItem("token");

  if (!token) {
    throw new Error("Admin authentication required. Please login again.");
  }

  return apiRequest<DriversResponse>("/api/admin/drivers", {
    method: "GET",
    token,
  });
}
