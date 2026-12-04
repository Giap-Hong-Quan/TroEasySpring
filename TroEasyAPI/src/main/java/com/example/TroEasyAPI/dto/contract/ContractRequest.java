package com.example.TroEasyAPI.dto.contract;

import java.math.BigDecimal;
import java.time.LocalDate;

import com.example.TroEasyAPI.entity.Contract.ContractStatus;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ContractRequest(
        @NotBlank(message = "Mã hợp đồng không được để trống")
        @Size(max = 50, message = "Mã hợp đồng tối đa 50 ký tự")
        String contractNumber,

        @NotNull(message = "ID phòng không được để trống")
        Long roomId,

        @NotNull(message = "ID người đại diện không được để trống")
        Long tenantId,

        @NotNull(message = "Ngày bắt đầu hợp đồng không được để trống")
        LocalDate startDate,

        @NotNull(message = "Ngày kết thúc hợp đồng không được để trống")
        LocalDate endDate,

        @NotNull(message = "Giá thuê không được để trống")
        @DecimalMin(value = "0.0", inclusive = false, message = "Giá thuê phải lớn hơn 0")
        BigDecimal rentalPrice,

        @NotNull(message = "Tiền cọc không được để trống")
        @DecimalMin(value = "0.0", inclusive = true, message = "Tiền cọc không được âm")
        BigDecimal deposit,

        @Min(value = 1, message = "Ngày thu tiền từ 1 đến 31")
        @Max(value = 31, message = "Ngày thu tiền từ 1 đến 31")
        Integer billingDay,

        ContractStatus status,

        @Size(max = 500, message = "Ghi chú tối đa 500 ký tự")
        String note
) {}
