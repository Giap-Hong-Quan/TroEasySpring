import type { RoomStatus } from "./room.ts";

export type UtilityReadingStatus = "recorded" | "invoiced" | "paid";

export interface MeterRequest {
    oldIndex?: number;
    newIndex: number;
    unitPrice?: number;
}

export interface MeterResponse {
    oldIndex: number;
    newIndex: number | null;
    unitPrice: number;
    usage: number;
    amount: number;
}

export interface PrevPeriodResponse {
    month: number;
    year: number;
}

export interface UtilitySheetItemResponse {
    roomId: number;
    roomCode: string;
    roomStatus: RoomStatus;
    roomPrice?: number | null;
    areaId: number;
    areaName: string;
    row?: string | null;
    contractId?: number | null;
    tenantName?: string | null;
    readingId?: number | null;
    isRecorded: boolean;
    status?: UtilityReadingStatus | null;
    prevPeriod?: PrevPeriodResponse | null;
    electricity: MeterResponse;
    water: MeterResponse;
    totalAmount: number;
    notes?: string | null;
}

export interface UtilitySheetResponse {
    month: number;
    year: number;
    elecUnitPrice: number;
    waterUnitPrice: number;
    items: UtilitySheetItemResponse[];
}

export interface UtilitySheetParams {
    areaId?: number;
    month: number;
    year: number;
}

export interface UtilityPricesRequest {
    areaId: number;
    elecUnitPrice: number;
    waterUnitPrice: number;
}

export interface UtilityBulkItemRequest {
    roomId: number;
    electricity: MeterRequest;
    water: MeterRequest;
    notes?: string;
}

export interface UtilityBulkSaveRequest {
    areaId?: number;
    elecUnitPrice?: number;
    waterUnitPrice?: number;
    month: number;
    year: number;
    readings: UtilityBulkItemRequest[];
}

export interface UtilityReadingResponse {
    id: number;
    areaId: number;
    areaName: string;
    roomId: number;
    roomName: string;
    blockName?: string;
    contractId?: number | null;
    contractNumber?: string | null;
    month: number;
    year: number;
    readingDate: string;
    electricity: MeterResponse;
    water: MeterResponse;
    totalAmount: number;
    status: UtilityReadingStatus;
    notes?: string;
    createdAt: string;
    updatedAt: string;
}

export interface UtilityBulkSaveResponse {
    savedCount: number;
    items: UtilityReadingResponse[];
}
