package com.example.TroEasyAPI.dto.room;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import com.example.TroEasyAPI.entity.Room.RoomStatus;

public record RoomResponse(
        Long id,
        String name,
        BigDecimal price,
        RoomStatus status,
        Long areaId,
        String areaName,
        Long blockId,
        String blockName,
        List<String> assets,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {}
