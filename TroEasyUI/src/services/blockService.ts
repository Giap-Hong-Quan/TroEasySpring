import { apiClient } from "./apiclient.ts";
import type { BlockRequest, BlockResponse } from "../types/block.ts";

export type { BlockRequest, BlockResponse };

// Lấy danh sách dãy trọ theo ID khu trọ
export const getBlocksByAreaId = async (areaId: number): Promise<BlockResponse[]> => {
    const response: any = await apiClient.get(`/block/area/${areaId}`);
    return response?.result ?? response?.data ?? response;
};

// Tạo dãy trọ mới
export const createBlock = async (data: BlockRequest): Promise<BlockResponse> => {
    const response: any = await apiClient.post("/block", data);
    return response?.result ?? response?.data ?? response;
};

// Cập nhật thông tin dãy trọ
export const updateBlock = async (id: number, data: BlockRequest): Promise<BlockResponse> => {
    const response: any = await apiClient.put(`/block/${id}`, data);
    return response?.result ?? response?.data ?? response;
};

// Xóa dãy trọ
export const deleteBlock = async (id: number): Promise<void> => {
    const response: any = await apiClient.delete(`/block/${id}`);
    return response?.result ?? response?.data ?? response;
};
