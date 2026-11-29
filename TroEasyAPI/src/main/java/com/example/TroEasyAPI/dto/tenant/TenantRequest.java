package com.example.TroEasyAPI.dto.tenant;

import java.time.LocalDate;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record TenantRequest(
        @NotBlank(message = "Họ và tên khách thuê không được để trống")
        @Size(max = 100, message = "Họ và tên tối đa 100 ký tự")
        String fullName,

        @NotBlank(message = "Số điện thoại không được để trống")
        @Size(max = 20, message = "Số điện thoại tối đa 20 ký tự")
        String phone,

        @Size(max = 20, message = "Số CCCD/CMND tối đa 20 ký tự")
        String cccd,

        @Size(max = 10, message = "Giới tính tối đa 10 ký tự")
        String gender,

        @Size(max = 255, message = "Địa chỉ tối đa 255 ký tự")
        String address,

        @NotNull(message = "Ngày vào ở không được để trống")
        LocalDate startDate,

        @NotNull(message = "ID phòng không được để trống")
        Long roomId,

        Boolean isRepresentative
) {}
