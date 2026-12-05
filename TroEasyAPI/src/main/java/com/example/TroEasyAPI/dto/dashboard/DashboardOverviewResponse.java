package com.example.TroEasyAPI.dto.dashboard;

import java.math.BigDecimal;
import java.util.List;

import com.example.TroEasyAPI.dto.contract.ContractResponse;
import com.example.TroEasyAPI.dto.maintenance.MaintenanceResponse;

public record DashboardOverviewResponse(
        Integer month,
        Integer year,
        Long areaId,
        // Phòng
        long totalRooms,
        long rentingRooms,
        long vacantRooms,
        long depositRooms,
        long repairRooms,
        long stopRooms,
        int occupancyRate,
        // Khách thuê & Hợp đồng
        long totalTenants,
        long representativeCount,
        long activeContracts,
        long draftContracts,
        long expiringContractsCount,
        BigDecimal totalContractRent,
        // Điện nước & Chi phí trong kỳ
        long utilityRecordedRooms,
        BigDecimal elecUsage,
        BigDecimal elecAmount,
        BigDecimal waterUsage,
        BigDecimal waterAmount,
        BigDecimal totalUtilityAmount,
        long expenseCount,
        BigDecimal totalExpenseAmount,
        BigDecimal estimatedRevenue,
        BigDecimal estimatedProfit,
        // Bảo trì
        long openMaintenances,
        long inProgressMaintenances,
        long resolvedMaintenances,
        long pendingMaintenancesCount,
        // Chi tiết theo khu & cảnh báo
        List<AreaDashboardSummary> areaSummaries,
        List<ContractResponse> expiringSoonContracts,
        List<MaintenanceResponse> pendingMaintenances
) {}
