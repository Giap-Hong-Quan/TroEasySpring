package com.example.TroEasyAPI.dto.utility;

import java.math.BigDecimal;

import com.example.TroEasyAPI.entity.Room.RoomStatus;
import com.example.TroEasyAPI.entity.UtilityReading.UtilityReadingStatus;

public record UtilitySheetItemResponse(
        Long roomId,
        String roomCode,
        RoomStatus roomStatus,
        BigDecimal roomPrice,
        Long areaId,
        String areaName,
        String row,
        Long contractId,
        String tenantName,
        Long readingId,
        boolean isRecorded,
        UtilityReadingStatus status,
        PrevPeriodResponse prevPeriod,
        MeterResponse electricity,
        MeterResponse water,
        BigDecimal totalAmount,
        String notes
) {}
