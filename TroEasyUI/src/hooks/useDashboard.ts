import { useQuery } from "@tanstack/react-query";
import { getDashboardOverview } from "../services/dashboardService.ts";
import type { DashboardFilterParams } from "../types/dashboard.ts";

export const DASHBOARD_KEYS = {
    all: ["dashboard"] as const,
    overview: (params?: DashboardFilterParams) => [...DASHBOARD_KEYS.all, "overview", params] as const,
};

// Hook lấy dữ liệu thống kê tổng quan từ CSDL
export const useDashboardOverview = (params?: DashboardFilterParams) => {
    return useQuery({
        queryKey: DASHBOARD_KEYS.overview(params),
        queryFn: () => getDashboardOverview(params),
        staleTime: 60 * 1000,
    });
};
