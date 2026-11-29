import { apiClient } from "./apiclient.ts";
import type { RoomRequest, RoomResponse, RoomFilterParams } from "../types/room.ts";

export type { RoomRequest, RoomResponse, RoomFilterParams };

// Lấy thống kê tỷ lệ lấp đầy phòng cho Dashboard
export const getRoomOccupancyStats = async () => {
    try {
        const response: any = await apiClient.get("/rooms/stats/occupancy");
        return response?.result || response?.data || response;
    } catch {
        // Dữ liệu mặc định nếu Backend chưa làm API thống kê này
        return {
            totalRooms: 17,
            rentingRooms: 11,
            occupancyRate: 65,
        };
    }
};

// Lấy danh sách phòng (hỗ trợ lọc theo areaId, blockId)
export const getRooms = async (params?: RoomFilterParams): Promise<RoomResponse[]> => {
    const response: any = await apiClient.get("/rooms", { params });
    return response?.result || response?.data || response;
};

// Tạo phòng mới
export const createRoom = async (data: RoomRequest): Promise<RoomResponse> => {
    const response: any = await apiClient.post("/rooms", data);
    return response?.result || response?.data || response;
};

// Lấy chi tiết phòng theo ID
export const getRoomById = async (id: number): Promise<RoomResponse> => {
    const response: any = await apiClient.get(`/rooms/${id}`);
    return response?.result || response?.data || response;
};

// Cập nhật phòng theo ID
export const updateRoom = async (id: number, data: RoomRequest): Promise<RoomResponse> => {
    const response: any = await apiClient.put(`/rooms/${id}`, data);
    return response?.result || response?.data || response;
};

// Xóa phòng theo ID
export const deleteRoom = async (id: number): Promise<void> => {
    const response: any = await apiClient.delete(`/rooms/${id}`);
    return response?.result || response?.data || response;
};
