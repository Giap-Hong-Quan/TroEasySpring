import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
    getUtilitySheet,
    updateUtilityPrices,
    bulkSaveUtilityReadings,
    deleteUtilityReading,
} from "../services/utilityService.ts";
import { AREA_KEYS } from "./useArea.ts";
import { DASHBOARD_KEYS } from "./useDashboard.ts";
import type {
    UtilityBulkSaveRequest,
    UtilityPricesRequest,
    UtilitySheetParams,
} from "../types/utility.ts";

export const UTILITY_KEYS = {
    all: ["utilities"] as const,
    sheet: (params: UtilitySheetParams) => [...UTILITY_KEYS.all, "sheet", params] as const,
};

// Hook lấy bảng chỉ số điện nước theo kỳ
export const useUtilitySheet = (params: UtilitySheetParams, enabled = true) => {
    return useQuery({
        queryKey: UTILITY_KEYS.sheet(params),
        queryFn: () => getUtilitySheet(params),
        enabled,
        staleTime: 2 * 60 * 1000,
    });
};

// Hook cập nhật đơn giá điện nước của khu trọ
export const useUpdateUtilityPrices = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: UtilityPricesRequest) => updateUtilityPrices(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: UTILITY_KEYS.all });
            queryClient.invalidateQueries({ queryKey: AREA_KEYS.all });
            toast.success("Đã cập nhật đơn giá điện nước!");
        },
        onError: (error: any) => {
            const message =
                error?.response?.data?.message ||
                error?.message ||
                "Cập nhật đơn giá thất bại.";
            toast.error(message);
        },
    });
};

// Hook lưu hàng loạt chỉ số điện nước
export const useBulkSaveUtilityReadings = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: UtilityBulkSaveRequest) => bulkSaveUtilityReadings(data),
        onSuccess: (res, variables) => {
            queryClient.invalidateQueries({ queryKey: UTILITY_KEYS.all });
            queryClient.invalidateQueries({ queryKey: AREA_KEYS.all });
            queryClient.invalidateQueries({ queryKey: DASHBOARD_KEYS.all });
            toast.success(
                `Đã lưu chỉ số điện nước Tháng ${variables.month}/${variables.year} cho ${res?.savedCount || 0} phòng!`
            );
        },
        onError: (error: any) => {
            const message =
                error?.response?.data?.message ||
                error?.message ||
                "Lưu chỉ số điện nước thất bại. Vui lòng kiểm tra lại.";
            toast.error(message);
        },
    });
};

// Hook xóa bản ghi điện nước
export const useDeleteUtilityReading = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: number) => deleteUtilityReading(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: UTILITY_KEYS.all });
            queryClient.invalidateQueries({ queryKey: DASHBOARD_KEYS.all });
            toast.success("Đã xóa bản ghi điện nước.");
        },
        onError: (error: any) => {
            const message =
                error?.response?.data?.message ||
                error?.message ||
                "Xóa bản ghi điện nước thất bại.";
            toast.error(message);
        },
    });
};
