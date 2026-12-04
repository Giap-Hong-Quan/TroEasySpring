export interface ExpenseRequest {
    areaId: number;
    name: string;
    amount: number;
}

export interface ExpenseResponse {
    id: number;
    areaId: number;
    areaName: string;
    name: string;
    amount: number;
    createdAt: string;
    updatedAt: string;
}

export interface ExpenseFilterParams {
    areaId?: number;
    month?: number;
    year?: number;
    keyword?: string;
}
