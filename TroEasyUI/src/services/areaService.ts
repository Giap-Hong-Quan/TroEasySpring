import { apiClient } from "./apiclient.ts";
import type { AreaRequest, AreaResponse } from "../types/area.ts";

export type { AreaRequest, AreaResponse };

// Lấy toàn bộ danh sách khu trọ
export const getAllAreas = async (): Promise<AreaResponse[]> => {
    const response: any = await apiClient.get("/area");
    return response?.result ?? response?.data ?? response;
};

// Lấy chi tiết một khu trọ theo ID
export const getAreaById = async (id: number): Promise<AreaResponse> => {
    const response: any = await apiClient.get(`/area/${id}`);
    return response?.result ?? response?.data ?? response;
};

// Tạo khu trọ mới
export const createArea = async (data: AreaRequest): Promise<AreaResponse> => {
    const response: any = await apiClient.post("/area", data);
    return response?.result ?? response?.data ?? response;
};

// Cập nhật thông tin khu trọ
export const updateArea = async (id: number, data: AreaRequest): Promise<AreaResponse> => {
    const response: any = await apiClient.put(`/area/${id}`, data);
    return response?.result ?? response?.data ?? response;
};

// Xóa khu trọ
export const deleteArea = async (id: number): Promise<void> => {
    const response: any = await apiClient.delete(`/area/${id}`);
    return response?.result ?? response?.data ?? response;
};
