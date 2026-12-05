package com.example.TroEasyAPI.dto.areadto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record AreaResponse(
        Long id,
        String name,
        String address,
        Boolean isActive,
        BigDecimal elecUnitPrice,
        BigDecimal waterUnitPrice,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {}
