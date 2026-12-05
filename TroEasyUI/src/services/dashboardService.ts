import { apiClient } from "./apiclient.ts";
import type {
    DashboardFilterParams,
    DashboardOverviewResponse,
} from "../types/dashboard.ts";

export type { DashboardFilterParams, DashboardOverviewResponse };

// Lấy dữ liệu thống kê tổng quan
export const getDashboardOverview = async (
    params?: DashboardFilterParams
): Promise<DashboardOverviewResponse> => {
    const response: any = await apiClient.get("/dashboard/overview", { params });
    return response?.result || response?.data || response;
};
