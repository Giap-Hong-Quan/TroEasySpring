export type RoomStatus = 'vacant' | 'renting' | 'deposit' | 'repair' | 'stop';

export interface RoomRequest {
    name: string;
    price: number;
    status?: RoomStatus;
    areaId: number;
    blockId: number;
    assets?: string[];
}

export interface RoomResponse {
    id: number;
    name: string;
    price: number;
    status: RoomStatus;
    areaId: number;
    areaName?: string;
    blockId: number;
    blockName?: string;
    assets?: string[];
    createdAt?: string;
    updatedAt?: string;
}

export interface RoomFilterParams {
    areaId?: number;
    blockId?: number;
}
