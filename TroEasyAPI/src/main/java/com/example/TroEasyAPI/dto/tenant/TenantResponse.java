package com.example.TroEasyAPI.dto.tenant;

import java.time.LocalDate;
import java.time.LocalDateTime;

public record TenantResponse(
        Long id,
        String fullName,
        String phone,
        String cccd,
        String gender,
        String address,
        LocalDate startDate,
        Long roomId,
        String roomName,
        Long areaId,
        String areaName,
        Long blockId,
        String blockName,
        Boolean isRepresentative,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {}
