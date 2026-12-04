export type ContractStatus = "draft" | "active" | "expired" | "terminated";

export interface ContractRequest {
    contractNumber: string;
    roomId: number;
    tenantId: number;
    startDate: string; // YYYY-MM-DD
    endDate: string;   // YYYY-MM-DD
    rentalPrice: number;
    deposit: number;
    billingDay?: number;
    status?: ContractStatus;
    note?: string;
}

export interface ContractResponse {
    id: number;
    contractNumber: string;
    roomId: number;
    roomName: string;
    areaId: number;
    areaName: string;
    blockId: number;
    blockName: string;
    tenantId: number;
    tenantName: string;
    tenantPhone: string;
    tenantCccd?: string;
    startDate: string;
    endDate: string;
    rentalPrice: number;
    deposit: number;
    billingDay: number;
    status: ContractStatus;
    note?: string;
    createdAt: string;
    updatedAt: string;
}

export interface ContractFilterParams {
    areaId?: number;
    roomId?: number;
    status?: ContractStatus;
    keyword?: string;
}
