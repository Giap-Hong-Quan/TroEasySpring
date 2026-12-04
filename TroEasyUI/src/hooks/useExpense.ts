import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
    getExpenses,
    createExpense,
    updateExpense,
    deleteExpense,
} from "../services/expenseService.ts";
import type {
    ExpenseFilterParams,
    ExpenseRequest,
} from "../types/expense.ts";

export const EXPENSE_KEYS = {
    all: ["expenses"] as const,
    list: (params?: ExpenseFilterParams) => [...EXPENSE_KEYS.all, "list", params] as const,
};

// Hook lấy danh sách khoản chi theo điều kiện lọc
export const useExpenses = (params?: ExpenseFilterParams, enabled = true) => {
    return useQuery({
        queryKey: EXPENSE_KEYS.list(params),
        queryFn: () => getExpenses(params),
        enabled,
        staleTime: 5 * 60 * 1000,
    });
};

// Hook tạo mới khoản chi
export const useCreateExpense = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: ExpenseRequest) => createExpense(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: EXPENSE_KEYS.all });
            toast.success("Đã ghi nhận khoản chi thành công!");
        },
        onError: (error: any) => {
            const message =
                error?.response?.data?.message || error?.message || "Không thể tạo khoản chi.";
            toast.error(message);
        },
    });
};

// Hook cập nhật khoản chi
export const useUpdateExpense = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ id, data }: { id: number; data: ExpenseRequest }) => updateExpense(id, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: EXPENSE_KEYS.all });
            toast.success("Cập nhật khoản chi thành công!");
        },
        onError: (error: any) => {
            const message =
                error?.response?.data?.message || error?.message || "Cập nhật khoản chi thất bại.";
            toast.error(message);
        },
    });
};

// Hook xóa khoản chi
export const useDeleteExpense = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: number) => deleteExpense(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: EXPENSE_KEYS.all });
            toast.success("Đã xóa khoản chi.");
        },
        onError: (error: any) => {
            const message =
                error?.response?.data?.message || error?.message || "Xóa khoản chi thất bại.";
            toast.error(message);
        },
    });
};
