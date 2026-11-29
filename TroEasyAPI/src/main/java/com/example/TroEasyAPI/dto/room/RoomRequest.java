package com.example.TroEasyAPI.dto.room;

import java.math.BigDecimal;
import java.util.List;

import com.example.TroEasyAPI.entity.Room.RoomStatus;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record RoomRequest(
        @NotBlank(message = "Tên phòng không được để trống")
        @Size(max = 50, message = "Tên phòng tối đa 50 ký tự")
        String name,

        @NotNull(message = "Giá phòng không được để trống")
        @DecimalMin(value = "0.0", inclusive = false, message = "Giá phòng phải lớn hơn 0")
        BigDecimal price,

        RoomStatus status,

        @NotNull(message = "ID khu trọ không được để trống")
        Long areaId,

        @NotNull(message = "ID dãy phòng không được để trống")
        Long blockId,

        List<String> assets
) {}
