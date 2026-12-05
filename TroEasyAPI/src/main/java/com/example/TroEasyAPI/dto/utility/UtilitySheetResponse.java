package com.example.TroEasyAPI.dto.utility;

import java.util.List;

public record UtilitySheetResponse(
        Integer month,
        Integer year,
        List<UtilitySheetItemResponse> items
) {}
