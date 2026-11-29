import { apiClient } from "./apiclient.ts";
import type { LoginRequest, AuthResponse, UserResponse } from "../types/auth.ts";

export type { LoginRequest, AuthResponse, UserResponse };

export const login = async (data: LoginRequest): Promise<AuthResponse> => {
    const response: any = await apiClient.post("/auth/login", data);
    const authData = response?.result || response?.data?.result;

    if (!authData?.accessToken) {
        throw new Error("API không trả về access token.");
    }

    localStorage.setItem("accessToken", authData.accessToken);
    return authData;
};

export const getCurrentUser = async (): Promise<UserResponse> => {
    const response: any = await apiClient.get("/auth/me");
    return response?.result || response?.data || response;
};

export const logout = () => {
    localStorage.removeItem("accessToken");
};
