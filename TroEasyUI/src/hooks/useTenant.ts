import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
    getTenants,
    getTenantById,
    createTenant,
    updateTenant,
    deleteTenant,
} from "../services/tenantService.ts";
import type { TenantRequest, TenantFilterParams } from "../types/tenant.ts";
import { ROOM_KEYS } from "./useRoom.ts";

export const TENANT_KEYS = {
    all: ["tenants"] as const,
    list: (params?: TenantFilterParams) => [...TENANT_KEYS.all, "list", params] as const,
    detail: (id: number) => [...TENANT_KEYS.all, "detail", id] as const,
};

// Hook lấy danh sách khách thuê (hỗ trợ lọc theo areaId và keyword)
export const useTenants = (params?: TenantFilterParams) => {
    return useQuery({
        queryKey: TENANT_KEYS.list(params),
        queryFn: () => getTenants(params),
        staleTime: 5 * 60 * 1000, // Cache 5 phút
    });
};

// Hook lấy chi tiết 1 khách thuê theo ID
export const useTenantDetail = (id?: number) => {
    return useQuery({
        queryKey: TENANT_KEYS.detail(id!),
        queryFn: () => getTenantById(id!),
        enabled: typeof id === "number" && id > 0,
        staleTime: 5 * 60 * 1000,
    });
};

// Hook thêm mới khách thuê
export const useCreateTenant = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: TenantRequest) => createTenant(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: TENANT_KEYS.all });
            queryClient.invalidateQueries({ queryKey: ROOM_KEYS.all }); // Refresh trạng thái phòng nếu chuyển sang renting
            toast.success("Thêm khách thuê thành công!");
        },
        onError: (error: any) => {
            const message = error?.response?.data?.message || error?.message || "Thêm khách thuê thất bại.";
            toast.error(message);
        },
    });
};

// Hook cập nhật thông tin khách thuê
export const useUpdateTenant = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ id, data }: { id: number; data: TenantRequest }) => updateTenant(id, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: TENANT_KEYS.all });
            queryClient.invalidateQueries({ queryKey: ROOM_KEYS.all });
            toast.success("Cập nhật thông tin khách thuê thành công!");
        },
        onError: (error: any) => {
            const message = error?.response?.data?.message || error?.message || "Cập nhật khách thuê thất bại.";
            toast.error(message);
        },
    });
};

// Hook xóa / trả phòng khách thuê
export const useDeleteTenant = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (variables: number | { id: number; newRepresentativeId?: number }) => {
            if (typeof variables === "number") {
                return deleteTenant(variables);
            }
            return deleteTenant(variables.id, variables.newRepresentativeId);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: TENANT_KEYS.all });
            queryClient.invalidateQueries({ queryKey: ROOM_KEYS.all }); // Refresh trạng thái phòng nếu chuyển về vacant
            toast.success("Đã hoàn tất thủ tục trả phòng!");
        },
        onError: (error: any) => {
            const message = error?.response?.data?.message || error?.message || "Thao tác trả phòng thất bại.";
            toast.error(message);
        },
    });
};
