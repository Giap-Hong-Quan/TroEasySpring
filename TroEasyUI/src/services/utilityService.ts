import { apiClient } from "./apiclient.ts";
import type { AreaResponse } from "../types/area.ts";
import type {
    UtilityBulkSaveRequest,
    UtilityBulkSaveResponse,
    UtilityPricesRequest,
    UtilitySheetParams,
    UtilitySheetResponse,
} from "../types/utility.ts";

export type {
    UtilityBulkSaveRequest,
    UtilityBulkSaveResponse,
    UtilityPricesRequest,
    UtilitySheetParams,
    UtilitySheetResponse,
};

// Lấy bảng ghi chỉ số điện nước theo kỳ (kèm số cũ kỳ trước)
export const getUtilitySheet = async (
    params: UtilitySheetParams
): Promise<UtilitySheetResponse> => {
    const response: any = await apiClient.get("/utilities/sheet", { params });
    return response?.result || response?.data || response;
};

// Cập nhật đơn giá điện, nước mặc định cho khu trọ
export const updateUtilityPrices = async (
    data: UtilityPricesRequest
): Promise<AreaResponse> => {
    const response: any = await apiClient.patch("/utilities/prices", data);
    return response?.result || response?.data || response;
};

// Lưu hàng loạt chỉ số điện nước cho nhiều phòng trong kỳ
export const bulkSaveUtilityReadings = async (
    data: UtilityBulkSaveRequest
): Promise<UtilityBulkSaveResponse> => {
    const response: any = await apiClient.post("/utilities/bulk", data);
    return response?.result || response?.data || response;
};

// Xóa 1 bản ghi điện nước
export const deleteUtilityReading = async (id: number): Promise<void> => {
    const response: any = await apiClient.delete(`/utilities/${id}`);
    return response?.result || response?.data || response;
};
