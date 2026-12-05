package com.example.TroEasyAPI.dto.utility;

import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;

public record MeterRequest(
        @DecimalMin(value = "0.0", inclusive = true, message = "Chỉ số cũ không được âm")
        BigDecimal oldIndex,

        @NotNull(message = "Chỉ số mới là bắt buộc")
        @DecimalMin(value = "0.0", inclusive = true, message = "Chỉ số mới không được âm")
        BigDecimal newIndex,

        @DecimalMin(value = "0.0", inclusive = true, message = "Đơn giá không được âm")
        BigDecimal unitPrice
) {}
