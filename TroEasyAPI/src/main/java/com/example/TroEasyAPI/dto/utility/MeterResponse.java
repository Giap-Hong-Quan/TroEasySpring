package com.example.TroEasyAPI.dto.utility;

import java.math.BigDecimal;

public record MeterResponse(
        BigDecimal oldIndex,
        BigDecimal newIndex,
        BigDecimal unitPrice,
        BigDecimal usage,
        BigDecimal amount
) {}
