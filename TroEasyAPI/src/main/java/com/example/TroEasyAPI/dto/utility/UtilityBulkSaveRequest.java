package com.example.TroEasyAPI.dto.utility;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

public record UtilityBulkSaveRequest(
        @NotNull(message = "Tháng là bắt buộc")
        @Min(value = 1, message = "Tháng từ 1 đến 12")
        @Max(value = 12, message = "Tháng từ 1 đến 12")
        Integer month,

        @NotNull(message = "Năm là bắt buộc")
        @Min(value = 2000, message = "Năm không hợp lệ")
        Integer year,

        @NotEmpty(message = "Danh sách chỉ số không được để trống")
        @Valid
        List<UtilityBulkItemRequest> readings
) {}
