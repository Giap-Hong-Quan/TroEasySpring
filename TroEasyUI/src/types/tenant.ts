export interface TenantRequest {
    fullName: string;
    phone: string;
    cccd?: string;
    gender?: string;
    address?: string;
    startDate: string;
    roomId: number;
    isRepresentative?: boolean;
}

export interface TenantResponse {
    id: number;
    fullName: string;
    phone: string;
    cccd?: string;
    gender?: string;
    address?: string;
    startDate: string;
    roomId: number;
    roomName?: string;
    areaId?: number;
    areaName?: string;
    blockId?: number;
    blockName?: string;
    isRepresentative?: boolean;
    createdAt?: string;
    updatedAt?: string;
}

export interface TenantFilterParams {
    areaId?: number;
    roomId?: number;
    isRepresentative?: boolean;
    keyword?: string;
}
