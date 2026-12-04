package com.example.TroEasyAPI.dto.contract;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

import com.example.TroEasyAPI.entity.Contract.ContractStatus;

public record ContractResponse(
        Long id,
        String contractNumber,
        Long roomId,
        String roomName,
        Long areaId,
        String areaName,
        Long blockId,
        String blockName,
        Long tenantId,
        String tenantName,
        String tenantPhone,
        String tenantCccd,
        LocalDate startDate,
        LocalDate endDate,
        BigDecimal rentalPrice,
        BigDecimal deposit,
        Integer billingDay,
        ContractStatus status,
        String note,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {}
