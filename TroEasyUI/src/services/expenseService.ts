import { apiClient } from "./apiclient.ts";
import type {
    ExpenseFilterParams,
    ExpenseRequest,
    ExpenseResponse,
} from "../types/expense.ts";

export type { ExpenseFilterParams, ExpenseRequest, ExpenseResponse };

// Lấy danh sách khoản chi
export const getExpenses = async (params?: ExpenseFilterParams): Promise<ExpenseResponse[]> => {
    const response: any = await apiClient.get("/expenses", { params });
    return response?.result || response?.data || response;
};

// Tạo mới khoản chi
export const createExpense = async (data: ExpenseRequest): Promise<ExpenseResponse> => {
    const response: any = await apiClient.post("/expenses", data);
    return response?.result || response?.data || response;
};

// Cập nhật khoản chi
export const updateExpense = async (id: number, data: ExpenseRequest): Promise<ExpenseResponse> => {
    const response: any = await apiClient.put(`/expenses/${id}`, data);
    return response?.result || response?.data || response;
};

// Xóa khoản chi
export const deleteExpense = async (id: number): Promise<void> => {
    const response: any = await apiClient.delete(`/expenses/${id}`);
    return response?.result || response?.data || response;
};
