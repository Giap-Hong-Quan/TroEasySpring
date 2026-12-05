package com.example.TroEasyAPI.dto.utility;

import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;

public record UtilityPricesRequest(
        @NotNull(message = "Khu vực là bắt buộc")
        Long areaId,

        @NotNull(message = "Đơn giá điện là bắt buộc")
        @DecimalMin(value = "0.0", inclusive = true, message = "Đơn giá điện không được âm")
        BigDecimal elecUnitPrice,

        @NotNull(message = "Đơn giá nước là bắt buộc")
        @DecimalMin(value = "0.0", inclusive = true, message = "Đơn giá nước không được âm")
        BigDecimal waterUnitPrice
) {}
