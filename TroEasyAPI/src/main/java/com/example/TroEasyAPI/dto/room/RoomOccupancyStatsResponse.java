package com.example.TroEasyAPI.dto.room;

public record RoomOccupancyStatsResponse(
        long totalRooms,
        long rentingRooms,
        int occupancyRate
) {}
