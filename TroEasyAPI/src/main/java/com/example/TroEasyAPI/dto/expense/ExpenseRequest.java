package com.example.TroEasyAPI.dto.expense;

import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ExpenseRequest(
        @NotNull(message = "Khu vực là bắt buộc")
        Long areaId,

        @NotBlank(message = "Tên khoản chi là bắt buộc")
        @Size(max = 150, message = "Tên khoản chi tối đa 150 ký tự")
        String name,

        @NotNull(message = "Số tiền là bắt buộc")
        @DecimalMin(value = "0.0", inclusive = true, message = "Số tiền không được âm")
        BigDecimal amount
) {}
