import { apiClient } from "./apiclient.ts";
import type {
    MaintenanceFilterParams,
    MaintenanceRequest,
    MaintenanceResponse,
    MaintenanceStatus,
} from "../types/maintenance.ts";

export type { MaintenanceFilterParams, MaintenanceRequest, MaintenanceResponse, MaintenanceStatus };

// Lấy danh sách phiếu bảo trì
export const getMaintenances = async (params?: MaintenanceFilterParams): Promise<MaintenanceResponse[]> => {
    const response: any = await apiClient.get("/maintenances", { params });
    return response?.result || response?.data || response;
};

// Lấy chi tiết 1 phiếu bảo trì
export const getMaintenanceById = async (id: number): Promise<MaintenanceResponse> => {
    const response: any = await apiClient.get(`/maintenances/${id}`);
    return response?.result || response?.data || response;
};

// Tạo mới phiếu bảo trì
export const createMaintenance = async (data: MaintenanceRequest): Promise<MaintenanceResponse> => {
    const response: any = await apiClient.post("/maintenances", data);
    return response?.result || response?.data || response;
};

// Cập nhật phiếu bảo trì
export const updateMaintenance = async (id: number, data: MaintenanceRequest): Promise<MaintenanceResponse> => {
    const response: any = await apiClient.put(`/maintenances/${id}`, data);
    return response?.result || response?.data || response;
};

// Cập nhật nhanh trạng thái (open, in_progress, resolved)
export const updateMaintenanceStatus = async (id: number, status: MaintenanceStatus): Promise<MaintenanceResponse> => {
    const response: any = await apiClient.patch(`/maintenances/${id}/status`, null, {
        params: { status },
    });
    return response?.result || response?.data || response;
};

// Xóa phiếu bảo trì
export const deleteMaintenance = async (id: number): Promise<void> => {
    const response: any = await apiClient.delete(`/maintenances/${id}`);
    return response?.result || response?.data || response;
};
