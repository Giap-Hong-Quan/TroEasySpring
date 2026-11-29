package com.example.TroEasyAPI.dto.maintenance;

import com.example.TroEasyAPI.entity.Maintenance.MaintenanceStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record MaintenanceRequest(
        @NotNull(message = "ID khu vực không được để trống")
        Long areaId,

        @NotNull(message = "ID phòng không được để trống")
        Long roomId,

        @NotBlank(message = "Tiêu đề bảo trì không được để trống")
        @Size(max = 150, message = "Tiêu đề tối đa 150 ký tự")
        String title,

        String description,

        MaintenanceStatus status
) {}
