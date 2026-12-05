package com.example.TroEasyAPI.dto.utility;

import java.math.BigDecimal;
import java.util.List;

public record UtilitySheetResponse(
        Integer month,
        Integer year,
        BigDecimal elecUnitPrice,
        BigDecimal waterUnitPrice,
        List<UtilitySheetItemResponse> items
) {}
