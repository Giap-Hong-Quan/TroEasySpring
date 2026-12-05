package com.example.TroEasyAPI.dto.utility;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

import com.example.TroEasyAPI.entity.UtilityReading.UtilityReadingStatus;

public record UtilityReadingResponse(
        Long id,
        Long areaId,
        String areaName,
        Long roomId,
        String roomName,
        String blockName,
        Long contractId,
        String contractNumber,
        Integer month,
        Integer year,
        LocalDate readingDate,
        MeterResponse electricity,
        MeterResponse water,
        BigDecimal totalAmount,
        UtilityReadingStatus status,
        String notes,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {}
