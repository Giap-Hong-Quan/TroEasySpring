import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
    getAllAreas,
    getAreaById,
    createArea,
    updateArea,
    deleteArea,
} from "../services/areaService.ts";
import type { AreaRequest } from "../types/area.ts";

export const AREA_KEYS = {
    all: ["areas"] as const,
    lists: () => [...AREA_KEYS.all, "list"] as const,
    detail: (id: number) => [...AREA_KEYS.all, "detail", id] as const,
};

// Hook lấy danh sách toàn bộ khu trọ
export const useAreas = () => {
    return useQuery({
        queryKey: AREA_KEYS.lists(),
        queryFn: getAllAreas,
        staleTime: 5 * 60 * 1000, // Cache 5 phút
    });
};

// Hook lấy chi tiết 1 khu trọ theo ID
export const useAreaDetail = (id?: number) => {
    return useQuery({
        queryKey: AREA_KEYS.detail(id!),
        queryFn: () => getAreaById(id!),
        enabled: typeof id === "number" && id > 0,
        staleTime: 5 * 60 * 1000,
    });
};

// Hook tạo mới khu trọ
export const useCreateArea = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: AreaRequest) => createArea(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: AREA_KEYS.all });
            toast.success("Tạo khu trọ thành công!");
        },
        onError: (error: any) => {
            const message = error?.response?.data?.message || error?.message || "Tạo khu trọ thất bại.";
            toast.error(message);
        },
    });
};

// Hook cập nhật khu trọ
export const useUpdateArea = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ id, data }: { id: number; data: AreaRequest }) => updateArea(id, data),
        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({ queryKey: AREA_KEYS.all });
            queryClient.invalidateQueries({ queryKey: AREA_KEYS.detail(variables.id) });
            toast.success("Cập nhật khu trọ thành công!");
        },
        onError: (error: any) => {
            const message = error?.response?.data?.message || error?.message || "Cập nhật khu trọ thất bại.";
            toast.error(message);
        },
    });
};

// Hook xóa khu trọ
export const useDeleteArea = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: number) => deleteArea(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: AREA_KEYS.all });
            toast.success("Xóa khu trọ thành công!");
        },
        onError: (error: any) => {
            const message = error?.response?.data?.message || error?.message || "Xóa khu trọ thất bại.";
            toast.error(message);
        },
    });
};
