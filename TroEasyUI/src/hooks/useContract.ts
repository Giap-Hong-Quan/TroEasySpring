import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
    getContracts,
    getContractById,
    createContract,
    updateContract,
    updateContractStatus,
    deleteContract,
} from "../services/contractService.ts";
import { ROOM_KEYS } from "./useRoom.ts";
import type {
    ContractFilterParams,
    ContractRequest,
    ContractStatus,
} from "../types/contract.ts";

export const CONTRACT_KEYS = {
    all: ["contracts"] as const,
    list: (params?: ContractFilterParams) => [...CONTRACT_KEYS.all, "list", params] as const,
    detail: (id: number) => [...CONTRACT_KEYS.all, "detail", id] as const,
};

// Hook lấy danh sách hợp đồng
export const useContracts = (params?: ContractFilterParams) => {
    return useQuery({
        queryKey: CONTRACT_KEYS.list(params),
        queryFn: () => getContracts(params),
        staleTime: 5 * 60 * 1000,
    });
};

// Hook lấy chi tiết 1 hợp đồng
export const useContractDetail = (id?: number) => {
    return useQuery({
        queryKey: CONTRACT_KEYS.detail(id!),
        queryFn: () => getContractById(id!),
        enabled: typeof id === "number" && id > 0,
        staleTime: 5 * 60 * 1000,
    });
};

// Hook tạo hợp đồng mới
export const useCreateContract = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: ContractRequest) => createContract(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: CONTRACT_KEYS.all });
            queryClient.invalidateQueries({ queryKey: ROOM_KEYS.all });
            toast.success("Tạo hợp đồng thành công!");
        },
        onError: (error: any) => {
            const message = error?.response?.data?.message || error?.message || "Tạo hợp đồng thất bại.";
            toast.error(message);
        },
    });
};

// Hook cập nhật hợp đồng
export const useUpdateContract = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ id, data }: { id: number; data: ContractRequest }) => updateContract(id, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: CONTRACT_KEYS.all });
            queryClient.invalidateQueries({ queryKey: ROOM_KEYS.all });
            toast.success("Cập nhật hợp đồng thành công!");
        },
        onError: (error: any) => {
            const message = error?.response?.data?.message || error?.message || "Cập nhật hợp đồng thất bại.";
            toast.error(message);
        },
    });
};

// Hook cập nhật nhanh trạng thái hợp đồng
export const useUpdateContractStatus = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ id, status }: { id: number; status: ContractStatus }) =>
            updateContractStatus(id, status),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: CONTRACT_KEYS.all });
            queryClient.invalidateQueries({ queryKey: ROOM_KEYS.all });
            toast.success("Đã cập nhật trạng thái hợp đồng!");
        },
        onError: (error: any) => {
            const message = error?.response?.data?.message || error?.message || "Cập nhật trạng thái thất bại.";
            toast.error(message);
        },
    });
};

// Hook xóa hợp đồng
export const useDeleteContract = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: number) => deleteContract(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: CONTRACT_KEYS.all });
            toast.success("Đã xóa hợp đồng!");
        },
        onError: (error: any) => {
            const message = error?.response?.data?.message || error?.message || "Xóa hợp đồng thất bại.";
            toast.error(message);
        },
    });
};
