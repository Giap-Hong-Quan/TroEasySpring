import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
    getRooms,
    getRoomById,
    createRoom,
    deleteRoom,
    updateRoom,
    getRoomOccupancyStats,
} from "../services/roomService.ts";
import type { RoomRequest, RoomFilterParams } from "../types/room.ts";

export const ROOM_KEYS = {
    all: ["rooms"] as const,
    list: (params?: RoomFilterParams) => [...ROOM_KEYS.all, "list", params] as const,
    detail: (id: number) => [...ROOM_KEYS.all, "detail", id] as const,
    stats: ["roomOccupancyStats"] as const,
};

// Hook lấy danh sách phòng (hỗ trợ lọc theo areaId, blockId)
export const useRooms = (params?: RoomFilterParams) => {
    return useQuery({
        queryKey: ROOM_KEYS.list(params),
        queryFn: () => getRooms(params),
        staleTime: 5 * 60 * 1000, // Cache 5 phút
    });
};

// Hook lấy chi tiết 1 phòng theo ID
export const useRoomDetail = (id?: number) => {
    return useQuery({
        queryKey: ROOM_KEYS.detail(id!),
        queryFn: () => getRoomById(id!),
        enabled: typeof id === "number" && id > 0,
        staleTime: 5 * 60 * 1000,
    });
};

// Hook lấy thống kê tỷ lệ lấp đầy phòng cho Dashboard
export const useRoomOccupancyStats = () => {
    return useQuery({
        queryKey: ROOM_KEYS.stats,
        queryFn: getRoomOccupancyStats,
        staleTime: 5 * 60 * 1000,
    });
};

// Hook tạo mới phòng trọ
export const useCreateRoom = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: RoomRequest) => createRoom(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ROOM_KEYS.all });
            toast.success("Tạo phòng thành công!");
        },
        onError: (error: any) => {
            const message = error?.response?.data?.message || error?.message || "Tạo phòng thất bại.";
            toast.error(message);
        },
    });
};

// Hook xóa phòng trọ
export const useDeleteRoom = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: number) => deleteRoom(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ROOM_KEYS.all });
            toast.success("Xóa phòng thành công!");
        },
        onError: (error: any) => {
            const message = error?.response?.data?.message || error?.message || "Xóa phòng thất bại.";
            toast.error(message);
        },
    });
};

// Hook cập nhật thông tin phòng
export const useUpdateRoom = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ id, data }: { id: number; data: RoomRequest }) => updateRoom(id, data),
        onSuccess: (updatedRoom) => {
            queryClient.invalidateQueries({ queryKey: ROOM_KEYS.all });
            toast.success(`Cập nhật phòng ${updatedRoom.name} thành công!`);
        },
        onError: (error: any) => {
            const message = error?.response?.data?.message || error?.message || "Cập nhật phòng thất bại.";
            toast.error(message);
        },
    });
};
