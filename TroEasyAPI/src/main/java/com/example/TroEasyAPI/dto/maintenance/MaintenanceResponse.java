package com.example.TroEasyAPI.dto.maintenance;

import java.time.LocalDateTime;

import com.example.TroEasyAPI.entity.Maintenance.MaintenanceStatus;

public record MaintenanceResponse(
        Long id,
        Long areaId,
        String areaName,
        Long roomId,
        String roomName,
        String blockName,
        String title,
        String description,
        MaintenanceStatus status,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {}
