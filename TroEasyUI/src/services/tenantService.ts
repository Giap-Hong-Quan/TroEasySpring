import { apiClient } from "./apiclient.ts";
import type { TenantRequest, TenantResponse, TenantFilterParams } from "../types/tenant.ts";

export type { TenantRequest, TenantResponse, TenantFilterParams };

// Lấy danh sách khách thuê (hỗ trợ lọc theo areaId và tìm kiếm keyword)
export const getTenants = async (params?: TenantFilterParams): Promise<TenantResponse[]> => {
    const response: any = await apiClient.get("/tenants", { params });
    return response?.result || response?.data || response;
};

// Lấy chi tiết khách thuê theo ID
export const getTenantById = async (id: number): Promise<TenantResponse> => {
    const response: any = await apiClient.get(`/tenants/${id}`);
    return response?.result || response?.data || response;
};

// Tạo khách thuê mới
export const createTenant = async (data: TenantRequest): Promise<TenantResponse> => {
    const response: any = await apiClient.post("/tenants", data);
    return response?.result || response?.data || response;
};

// Cập nhật thông tin khách thuê
export const updateTenant = async (id: number, data: TenantRequest): Promise<TenantResponse> => {
    const response: any = await apiClient.put(`/tenants/${id}`, data);
    return response?.result || response?.data || response;
};

// Đặt khách thuê làm người đại diện phòng (tự động chuyển người đại diện cũ sang ở cùng)
export const setTenantRepresentative = async (id: number): Promise<TenantResponse> => {
    const response: any = await apiClient.put(`/tenants/${id}/representative`);
    return response?.result || response?.data || response;
};

// Xóa / Trả phòng khách thuê (hỗ trợ chuyển quyền đại diện cho người mới)
export const deleteTenant = async (id: number, newRepresentativeId?: number): Promise<void> => {
    const response: any = await apiClient.delete(`/tenants/${id}`, {
        params: newRepresentativeId ? { newRepresentativeId } : undefined,
    });
    return response?.result || response?.data || response;
};
