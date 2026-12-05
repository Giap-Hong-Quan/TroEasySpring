export interface AreaRequest {
    name: string;
    address: string;
}

export interface AreaResponse {
    id: number;
    name: string;
    address: string;
    isActive?: boolean;
    elecUnitPrice?: number;
    waterUnitPrice?: number;
    createdAt?: string;
    updatedAt?: string;
}
