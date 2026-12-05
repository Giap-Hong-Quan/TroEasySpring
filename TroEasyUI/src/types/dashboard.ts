import type { ContractResponse } from "./contract.ts";
import type { MaintenanceResponse } from "./maintenance.ts";

export interface AreaDashboardSummary {
    areaId: number;
    areaName: string;
    totalRooms: number;
    rentingRooms: number;
    vacantRooms: number;
    occupancyRate: number;
    tenantCount: number;
    monthlyRent: number;
    utilityAmount: number;
    expenseAmount: number;
    pendingMaintenances: number;
}

export interface DashboardOverviewResponse {
    month: number;
    year: number;
    areaId?: number | null;
    totalRooms: number;
    rentingRooms: number;
    vacantRooms: number;
    depositRooms: number;
    repairRooms: number;
    stopRooms: number;
    occupancyRate: number;
    totalTenants: number;
    representativeCount: number;
    activeContracts: number;
    draftContracts: number;
    expiringContractsCount: number;
    totalContractRent: number;
    utilityRecordedRooms: number;
    elecUsage: number;
    elecAmount: number;
    waterUsage: number;
    waterAmount: number;
    totalUtilityAmount: number;
    expenseCount: number;
    totalExpenseAmount: number;
    estimatedRevenue: number;
    estimatedProfit: number;
    openMaintenances: number;
    inProgressMaintenances: number;
    resolvedMaintenances: number;
    pendingMaintenancesCount: number;
    areaSummaries: AreaDashboardSummary[];
    expiringSoonContracts: ContractResponse[];
    pendingMaintenances: MaintenanceResponse[];
}

export interface DashboardFilterParams {
    areaId?: number;
    month?: number;
    year?: number;
}
