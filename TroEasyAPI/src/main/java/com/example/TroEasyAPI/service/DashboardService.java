package com.example.TroEasyAPI.service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.TroEasyAPI.dto.contract.ContractResponse;
import com.example.TroEasyAPI.dto.dashboard.AreaDashboardSummary;
import com.example.TroEasyAPI.dto.dashboard.DashboardOverviewResponse;
import com.example.TroEasyAPI.dto.maintenance.MaintenanceResponse;
import com.example.TroEasyAPI.entity.Area;
import com.example.TroEasyAPI.entity.Contract;
import com.example.TroEasyAPI.entity.Contract.ContractStatus;
import com.example.TroEasyAPI.entity.Expense;
import com.example.TroEasyAPI.entity.Maintenance;
import com.example.TroEasyAPI.entity.Maintenance.MaintenanceStatus;
import com.example.TroEasyAPI.entity.Room;
import com.example.TroEasyAPI.entity.Room.RoomStatus;
import com.example.TroEasyAPI.entity.Tenant;
import com.example.TroEasyAPI.entity.UtilityReading;
import com.example.TroEasyAPI.exception.BadRequestException;
import com.example.TroEasyAPI.exception.NotFoundException;
import com.example.TroEasyAPI.mapper.ContractMapper;
import com.example.TroEasyAPI.mapper.MaintenanceMapper;
import com.example.TroEasyAPI.repository.AreaRepository;
import com.example.TroEasyAPI.repository.ContractRepository;
import com.example.TroEasyAPI.repository.ExpenseRepository;
import com.example.TroEasyAPI.repository.MaintenanceRepository;
import com.example.TroEasyAPI.repository.RoomRepository;
import com.example.TroEasyAPI.repository.TenantRepository;
import com.example.TroEasyAPI.repository.UtilityReadingRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class DashboardService {

    private final AreaRepository areaRepository;
    private final RoomRepository roomRepository;
    private final TenantRepository tenantRepository;
    private final ContractRepository contractRepository;
    private final UtilityReadingRepository utilityReadingRepository;
    private final ExpenseRepository expenseRepository;
    private final MaintenanceRepository maintenanceRepository;
    private final ContractMapper contractMapper;
    private final MaintenanceMapper maintenanceMapper;

    private static class MutableAreaAccumulator {
        final Long areaId;
        final String areaName;
        long totalRooms = 0;
        long rentingRooms = 0;
        long vacantRooms = 0;
        long tenantCount = 0;
        BigDecimal monthlyRent = BigDecimal.ZERO;
        BigDecimal utilityAmount = BigDecimal.ZERO;
        BigDecimal expenseAmount = BigDecimal.ZERO;
        long pendingMaintenances = 0;

        MutableAreaAccumulator(Long areaId, String areaName) {
            this.areaId = areaId;
            this.areaName = areaName;
        }
    }

    @Transactional(readOnly = true)
    public DashboardOverviewResponse getOverview(Long areaId, Integer month, Integer year) {
        LocalDate today = LocalDate.now();
        int targetMonth = month != null ? month : today.getMonthValue();
        int targetYear = year != null ? year : today.getYear();

        if (targetMonth < 1 || targetMonth > 12) {
            throw new BadRequestException("Tháng thống kê không hợp lệ (1-12)!");
        }
        if (targetYear < 2000) {
            throw new BadRequestException("Năm thống kê không hợp lệ!");
        }

        List<Area> areas;
        if (areaId != null) {
            Area area = areaRepository.findById(areaId)
                    .orElseThrow(() -> new NotFoundException("Khu trọ không tồn tại!"));
            areas = List.of(area);
        } else {
            areas = areaRepository.findAll(Sort.by(Sort.Direction.ASC, "id"));
        }

        LocalDateTime startAt = LocalDateTime.of(targetYear, targetMonth, 1, 0, 0);
        LocalDateTime endAt = startAt.plusMonths(1);

        List<Room> rooms = roomRepository.findAllWithDetails(areaId);
        List<Tenant> tenants = tenantRepository.searchTenants(areaId, null, null, null);
        List<Contract> contracts = contractRepository.searchContracts(areaId, null, null, null);
        List<UtilityReading> utilities = utilityReadingRepository.searchUtilities(
                areaId, null, targetMonth, targetYear, null, null);
        List<Expense> expenses = expenseRepository.searchExpensesInRange(areaId, startAt, endAt, null);
        List<Maintenance> maintenances = maintenanceRepository.searchMaintenances(areaId, null, null);

        Map<Long, MutableAreaAccumulator> areaAccMap = new HashMap<>();
        for (Area a : areas) {
            areaAccMap.put(a.getId(), new MutableAreaAccumulator(a.getId(), a.getName()));
        }

        long totalRooms = rooms.size();
        long rentingRooms = 0;
        long vacantRooms = 0;
        long depositRooms = 0;
        long repairRooms = 0;
        long stopRooms = 0;

        for (Room room : rooms) {
            MutableAreaAccumulator acc = areaAccMap.get(room.getArea().getId());
            if (acc != null) acc.totalRooms++;

            RoomStatus status = room.getStatus();
            if (status == RoomStatus.renting) {
                rentingRooms++;
                if (acc != null) acc.rentingRooms++;
            } else if (status == RoomStatus.vacant) {
                vacantRooms++;
                if (acc != null) acc.vacantRooms++;
            } else if (status == RoomStatus.deposit) {
                depositRooms++;
            } else if (status == RoomStatus.repair) {
                repairRooms++;
            } else if (status == RoomStatus.stop) {
                stopRooms++;
            }
        }

        int occupancyRate = totalRooms > 0 ? (int) Math.round(rentingRooms * 100.0 / totalRooms) : 0;

        long totalTenants = tenants.size();
        long representativeCount = 0;
        for (Tenant tenant : tenants) {
            if (Boolean.TRUE.equals(tenant.getIsRepresentative())) {
                representativeCount++;
            }
            Long tAreaId = tenant.getRoom().getArea().getId();
            MutableAreaAccumulator acc = areaAccMap.get(tAreaId);
            if (acc != null) acc.tenantCount++;
        }

        long activeContracts = 0;
        long draftContracts = 0;
        BigDecimal totalContractRent = BigDecimal.ZERO;
        LocalDate expiringCutoff = today.plusDays(30);
        List<Contract> expiringContractsList = new ArrayList<>();

        for (Contract contract : contracts) {
            if (contract.getStatus() == ContractStatus.active) {
                activeContracts++;
                BigDecimal rent = contract.getRentalPrice() != null ? contract.getRentalPrice() : BigDecimal.ZERO;
                totalContractRent = totalContractRent.add(rent);

                Long cAreaId = contract.getRoom().getArea().getId();
                MutableAreaAccumulator acc = areaAccMap.get(cAreaId);
                if (acc != null) acc.monthlyRent = acc.monthlyRent.add(rent);

                if (contract.getEndDate() != null && !contract.getEndDate().isAfter(expiringCutoff)) {
                    expiringContractsList.add(contract);
                }
            } else if (contract.getStatus() == ContractStatus.draft) {
                draftContracts++;
            }
        }

        expiringContractsList.sort(Comparator.comparing(Contract::getEndDate));
        List<ContractResponse> expiringSoonResponses = contractMapper.toResponseList(
                expiringContractsList.stream().limit(5).toList());

        long utilityRecordedRooms = utilities.size();
        BigDecimal elecUsage = BigDecimal.ZERO;
        BigDecimal elecAmount = BigDecimal.ZERO;
        BigDecimal waterUsage = BigDecimal.ZERO;
        BigDecimal waterAmount = BigDecimal.ZERO;
        BigDecimal totalUtilityAmount = BigDecimal.ZERO;

        for (UtilityReading u : utilities) {
            if (u.getElectricity() != null) {
                if (u.getElectricity().getUsage() != null) elecUsage = elecUsage.add(u.getElectricity().getUsage());
                if (u.getElectricity().getAmount() != null) elecAmount = elecAmount.add(u.getElectricity().getAmount());
            }
            if (u.getWater() != null) {
                if (u.getWater().getUsage() != null) waterUsage = waterUsage.add(u.getWater().getUsage());
                if (u.getWater().getAmount() != null) waterAmount = waterAmount.add(u.getWater().getAmount());
            }
            BigDecimal uTotal = u.getTotalAmount() != null ? u.getTotalAmount() : BigDecimal.ZERO;
            totalUtilityAmount = totalUtilityAmount.add(uTotal);

            MutableAreaAccumulator acc = areaAccMap.get(u.getArea().getId());
            if (acc != null) acc.utilityAmount = acc.utilityAmount.add(uTotal);
        }

        long expenseCount = expenses.size();
        BigDecimal totalExpenseAmount = BigDecimal.ZERO;
        for (Expense expense : expenses) {
            BigDecimal amt = expense.getAmount() != null ? expense.getAmount() : BigDecimal.ZERO;
            totalExpenseAmount = totalExpenseAmount.add(amt);

            MutableAreaAccumulator acc = areaAccMap.get(expense.getArea().getId());
            if (acc != null) acc.expenseAmount = acc.expenseAmount.add(amt);
        }

        BigDecimal estimatedRevenue = totalContractRent.add(totalUtilityAmount);
        BigDecimal estimatedProfit = estimatedRevenue.subtract(totalExpenseAmount);

        long openMaintenances = 0;
        long inProgressMaintenances = 0;
        long resolvedMaintenances = 0;
        List<Maintenance> pendingMaintenanceList = new ArrayList<>();

        for (Maintenance m : maintenances) {
            if (m.getStatus() == MaintenanceStatus.open) {
                openMaintenances++;
                pendingMaintenanceList.add(m);
            } else if (m.getStatus() == MaintenanceStatus.in_progress) {
                inProgressMaintenances++;
                pendingMaintenanceList.add(m);
            } else if (m.getStatus() == MaintenanceStatus.resolved) {
                resolvedMaintenances++;
            }

            if (m.getStatus() != MaintenanceStatus.resolved) {
                MutableAreaAccumulator acc = areaAccMap.get(m.getArea().getId());
                if (acc != null) acc.pendingMaintenances++;
            }
        }

        List<MaintenanceResponse> pendingMaintenanceResponses = maintenanceMapper.toResponseList(
                pendingMaintenanceList.stream().limit(5).toList());

        List<AreaDashboardSummary> areaSummaries = new ArrayList<>(areas.size());
        for (Area a : areas) {
            MutableAreaAccumulator acc = areaAccMap.get(a.getId());
            int areaOcc = acc.totalRooms > 0 ? (int) Math.round(acc.rentingRooms * 100.0 / acc.totalRooms) : 0;
            areaSummaries.add(new AreaDashboardSummary(
                    acc.areaId,
                    acc.areaName,
                    acc.totalRooms,
                    acc.rentingRooms,
                    acc.vacantRooms,
                    areaOcc,
                    acc.tenantCount,
                    acc.monthlyRent,
                    acc.utilityAmount,
                    acc.expenseAmount,
                    acc.pendingMaintenances));
        }

        return new DashboardOverviewResponse(
                targetMonth,
                targetYear,
                areaId,
                totalRooms,
                rentingRooms,
                vacantRooms,
                depositRooms,
                repairRooms,
                stopRooms,
                occupancyRate,
                totalTenants,
                representativeCount,
                activeContracts,
                draftContracts,
                expiringContractsList.size(),
                totalContractRent,
                utilityRecordedRooms,
                elecUsage,
                elecAmount,
                waterUsage,
                waterAmount,
                totalUtilityAmount,
                expenseCount,
                totalExpenseAmount,
                estimatedRevenue,
                estimatedProfit,
                openMaintenances,
                inProgressMaintenances,
                resolvedMaintenances,
                openMaintenances + inProgressMaintenances,
                areaSummaries,
                expiringSoonResponses,
                pendingMaintenanceResponses);
    }
}
