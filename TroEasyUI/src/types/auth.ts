export interface LoginRequest {
    username: string;
    password: string;
}

export interface AuthResponse {
    accessToken: string;
}

export interface UserResponse {
    id: number;
    fullName: string;
    username: string;
    createdAt?: string;
}
