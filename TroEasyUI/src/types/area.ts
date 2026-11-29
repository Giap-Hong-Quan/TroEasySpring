export interface AreaRequest {
    name: string;
    address: string;
}

export interface AreaResponse {
    id: number;
    name: string;
    address: string;
    isActive?: boolean;
    createdAt?: string;
    updatedAt?: string;
}
