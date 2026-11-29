export type MaintenanceStatus = "open" | "in_progress" | "resolved";

export interface MaintenanceRequest {
    areaId: number;
    roomId: number;
    title: string;
    description?: string;
    status?: MaintenanceStatus;
}

export interface MaintenanceResponse {
    id: number;
    areaId: number;
    areaName: string;
    roomId: number;
    roomName: string;
    blockName?: string;
    title: string;
    description?: string;
    status: MaintenanceStatus;
    createdAt: string;
    updatedAt: string;
}

export interface MaintenanceFilterParams {
    areaId?: number;
    status?: MaintenanceStatus;
    keyword?: string;
}
