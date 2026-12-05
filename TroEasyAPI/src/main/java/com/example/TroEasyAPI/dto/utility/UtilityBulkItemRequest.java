package com.example.TroEasyAPI.dto.utility;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record UtilityBulkItemRequest(
        @NotNull(message = "ID phòng không được để trống")
        Long roomId,

        @NotNull(message = "Chỉ số điện là bắt buộc")
        @Valid
        MeterRequest electricity,

        @NotNull(message = "Chỉ số nước là bắt buộc")
        @Valid
        MeterRequest water,

        @Size(max = 500, message = "Ghi chú tối đa 500 ký tự")
        String notes
) {}
