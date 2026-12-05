package com.example.TroEasyAPI.dto.utility;

import java.time.LocalDate;

import com.example.TroEasyAPI.entity.UtilityReading.UtilityReadingStatus;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record UtilityReadingRequest(
        Long areaId,

        @NotNull(message = "Phòng là bắt buộc")
        Long roomId,

        Long contractId,

        @NotNull(message = "Tháng là bắt buộc")
        @Min(value = 1, message = "Tháng từ 1 đến 12")
        @Max(value = 12, message = "Tháng từ 1 đến 12")
        Integer month,

        @NotNull(message = "Năm là bắt buộc")
        @Min(value = 2000, message = "Năm không hợp lệ")
        Integer year,

        LocalDate readingDate,

        @NotNull(message = "Chỉ số điện là bắt buộc")
        @Valid
        MeterRequest electricity,

        @NotNull(message = "Chỉ số nước là bắt buộc")
        @Valid
        MeterRequest water,

        UtilityReadingStatus status,

        @Size(max = 500, message = "Ghi chú tối đa 500 ký tự")
        String notes
) {}
