import { apiClient } from "./apiclient.ts";
import type {
    ContractFilterParams,
    ContractRequest,
    ContractResponse,
    ContractStatus,
} from "../types/contract.ts";

export type { ContractFilterParams, ContractRequest, ContractResponse, ContractStatus };

// Lấy danh sách hợp đồng
export const getContracts = async (params?: ContractFilterParams): Promise<ContractResponse[]> => {
    const response: any = await apiClient.get("/contracts", { params });
    return response?.result || response?.data || response;
};

// Lấy chi tiết 1 hợp đồng
export const getContractById = async (id: number): Promise<ContractResponse> => {
    const response: any = await apiClient.get(`/contracts/${id}`);
    return response?.result || response?.data || response;
};

// Tạo hợp đồng mới
export const createContract = async (data: ContractRequest): Promise<ContractResponse> => {
    const response: any = await apiClient.post("/contracts", data);
    return response?.result || response?.data || response;
};

// Cập nhật hợp đồng
export const updateContract = async (id: number, data: ContractRequest): Promise<ContractResponse> => {
    const response: any = await apiClient.put(`/contracts/${id}`, data);
    return response?.result || response?.data || response;
};

// Cập nhật nhanh trạng thái hợp đồng
export const updateContractStatus = async (id: number, status: ContractStatus): Promise<ContractResponse> => {
    const response: any = await apiClient.patch(`/contracts/${id}/status`, null, {
        params: { status },
    });
    return response?.result || response?.data || response;
};

// Xóa hợp đồng
export const deleteContract = async (id: number): Promise<void> => {
    const response: any = await apiClient.delete(`/contracts/${id}`);
    return response?.result || response?.data || response;
};
