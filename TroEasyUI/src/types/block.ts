export interface BlockRequest {
    name: string;
    areaId: number;
}

export interface BlockResponse {
    id: number;
    name: string;
    areaId: number;
    createdAt?: string;
    updatedAt?: string;
}
