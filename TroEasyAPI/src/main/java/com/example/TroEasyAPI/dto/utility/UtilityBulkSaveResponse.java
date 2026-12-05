package com.example.TroEasyAPI.dto.utility;

import java.util.List;

public record UtilityBulkSaveResponse(
        Integer savedCount,
        List<UtilityReadingResponse> items
) {}
