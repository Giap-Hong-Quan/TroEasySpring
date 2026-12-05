package com.example.TroEasyAPI.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.example.TroEasyAPI.common.ApiResponse;
import com.example.TroEasyAPI.dto.dashboard.DashboardOverviewResponse;
import com.example.TroEasyAPI.service.DashboardService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/dashboard")
@RequiredArgsConstructor
public class DashboardController {

    private final DashboardService dashboardService;

    // Lấy thống kê tổng quan hệ thống (hỗ trợ lọc theo khu vực, tháng, năm)
    @GetMapping("/overview")
    public ResponseEntity<ApiResponse<DashboardOverviewResponse>> getOverview(
            @RequestParam(required = false) Long areaId,
            @RequestParam(required = false) Integer month,
            @RequestParam(required = false) Integer year) {
        DashboardOverviewResponse response = dashboardService.getOverview(areaId, month, year);
        return ResponseEntity.ok(ApiResponse.success("Lấy dữ liệu thống kê tổng quan thành công", response));
    }
}
