import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
    getMaintenances,
    getMaintenanceById,
    createMaintenance,
    updateMaintenance,
    updateMaintenanceStatus,
    deleteMaintenance,
} from "../services/maintenanceService.ts";
import type {
    MaintenanceFilterParams,
    MaintenanceRequest,
    MaintenanceStatus,
} from "../types/maintenance.ts";

export const MAINTENANCE_KEYS = {
    all: ["maintenances"] as const,
    list: (params?: MaintenanceFilterParams) => [...MAINTENANCE_KEYS.all, "list", params] as const,
    detail: (id: number) => [...MAINTENANCE_KEYS.all, "detail", id] as const,
};

// Hook lấy danh sách bảo trì
export const useMaintenances = (params?: MaintenanceFilterParams) => {
    return useQuery({
        queryKey: MAINTENANCE_KEYS.list(params),
        queryFn: () => getMaintenances(params),
        staleTime: 5 * 60 * 1000,
    });
};

// Hook lấy chi tiết 1 phiếu bảo trì
export const useMaintenanceDetail = (id?: number) => {
    return useQuery({
        queryKey: MAINTENANCE_KEYS.detail(id!),
        queryFn: () => getMaintenanceById(id!),
        enabled: typeof id === "number" && id > 0,
        staleTime: 5 * 60 * 1000,
    });
};

// Hook thêm mới phiếu bảo trì
export const useCreateMaintenance = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: MaintenanceRequest) => createMaintenance(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: MAINTENANCE_KEYS.all });
            toast.success("Thêm phiếu bảo trì thành công!");
        },
        onError: (error: any) => {
            const message = error?.response?.data?.message || error?.message || "Thêm phiếu bảo trì thất bại.";
            toast.error(message);
        },
    });
};

// Hook cập nhật phiếu bảo trì
export const useUpdateMaintenance = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ id, data }: { id: number; data: MaintenanceRequest }) => updateMaintenance(id, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: MAINTENANCE_KEYS.all });
            toast.success("Cập nhật phiếu bảo trì thành công!");
        },
        onError: (error: any) => {
            const message = error?.response?.data?.message || error?.message || "Cập nhật phiếu bảo trì thất bại.";
            toast.error(message);
        },
    });
};

// Hook cập nhật nhanh trạng thái
export const useUpdateMaintenanceStatus = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ id, status }: { id: number; status: MaintenanceStatus }) =>
            updateMaintenanceStatus(id, status),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: MAINTENANCE_KEYS.all });
            toast.success("Đã cập nhật trạng thái bảo trì!");
        },
        onError: (error: any) => {
            const message = error?.response?.data?.message || error?.message || "Cập nhật trạng thái thất bại.";
            toast.error(message);
        },
    });
};

// Hook xóa phiếu bảo trì
export const useDeleteMaintenance = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: number) => deleteMaintenance(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: MAINTENANCE_KEYS.all });
            toast.success("Đã xóa phiếu bảo trì!");
        },
        onError: (error: any) => {
            const message = error?.response?.data?.message || error?.message || "Xóa phiếu bảo trì thất bại.";
            toast.error(message);
        },
    });
};
