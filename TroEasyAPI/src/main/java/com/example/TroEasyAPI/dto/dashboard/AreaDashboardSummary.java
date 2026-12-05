package com.example.TroEasyAPI.dto.dashboard;

import java.math.BigDecimal;

public record AreaDashboardSummary(
        Long areaId,
        String areaName,
        long totalRooms,
        long rentingRooms,
        long vacantRooms,
        int occupancyRate,
        long tenantCount,
        BigDecimal monthlyRent,
        BigDecimal utilityAmount,
        BigDecimal expenseAmount,
        long pendingMaintenances
) {}
