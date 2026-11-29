import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
    getBlocksByAreaId,
    createBlock,
    updateBlock,
    deleteBlock,
} from "../services/blockService.ts";
import type { BlockRequest } from "../types/block.ts";

export const BLOCK_KEYS = {
    all: ["blocks"] as const,
    byArea: (areaId?: number) => [...BLOCK_KEYS.all, "area", areaId] as const,
};

// Hook lấy danh sách dãy trọ theo khu trọ
export const useBlocksByArea = (areaId?: number) => {
    return useQuery({
        queryKey: BLOCK_KEYS.byArea(areaId),
        queryFn: () => getBlocksByAreaId(areaId!),
        enabled: typeof areaId === "number" && areaId > 0,
        staleTime: 5 * 60 * 1000, // Cache 5 phút
    });
};

// Hook tạo dãy trọ mới
export const useCreateBlock = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: BlockRequest) => createBlock(data),
        onSuccess: (data) => {
            queryClient.invalidateQueries({ queryKey: BLOCK_KEYS.all });
            if (data?.areaId) {
                queryClient.invalidateQueries({ queryKey: BLOCK_KEYS.byArea(data.areaId) });
            }
            toast.success("Tạo dãy trọ thành công!");
        },
        onError: (error: any) => {
            const message = error?.response?.data?.message || error?.message || "Tạo dãy trọ thất bại.";
            toast.error(message);
        },
    });
};

// Hook cập nhật thông tin dãy trọ
export const useUpdateBlock = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ id, data }: { id: number; data: BlockRequest }) => updateBlock(id, data),
        onSuccess: (data) => {
            queryClient.invalidateQueries({ queryKey: BLOCK_KEYS.all });
            if (data?.areaId) {
                queryClient.invalidateQueries({ queryKey: BLOCK_KEYS.byArea(data.areaId) });
            }
            toast.success("Cập nhật dãy trọ thành công!");
        },
        onError: (error: any) => {
            const message = error?.response?.data?.message || error?.message || "Cập nhật dãy trọ thất bại.";
            toast.error(message);
        },
    });
};

// Hook xóa dãy trọ
export const useDeleteBlock = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: number) => deleteBlock(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: BLOCK_KEYS.all });
            toast.success("Xóa dãy trọ thành công!");
        },
        onError: (error: any) => {
            const message = error?.response?.data?.message || error?.message || "Xóa dãy trọ thất bại.";
            toast.error(message);
        },
    });
};
