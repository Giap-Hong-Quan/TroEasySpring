package com.example.TroEasyAPI.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.example.TroEasyAPI.common.ApiResponse;
import com.example.TroEasyAPI.dto.maintenance.MaintenanceRequest;
import com.example.TroEasyAPI.dto.maintenance.MaintenanceResponse;
import com.example.TroEasyAPI.entity.Maintenance.MaintenanceStatus;
import com.example.TroEasyAPI.service.MaintenanceService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/maintenances")
@RequiredArgsConstructor
public class MaintenanceController {

    private final MaintenanceService maintenanceService;

    // 1. Tạo mới phiếu bảo trì
    @PostMapping
    public ResponseEntity<ApiResponse<MaintenanceResponse>> createMaintenance(
            @Valid @RequestBody MaintenanceRequest request) {
        MaintenanceResponse response = maintenanceService.createMaintenance(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Thêm phiếu bảo trì thành công", response));
    }

    // 2. Lấy danh sách phiếu bảo trì (hỗ trợ lọc theo areaId, status, keyword)
    @GetMapping
    public ResponseEntity<ApiResponse<List<MaintenanceResponse>>> getAllMaintenances(
            @RequestParam(required = false) Long areaId,
            @RequestParam(required = false) MaintenanceStatus status,
            @RequestParam(required = false) String keyword) {
        List<MaintenanceResponse> list = maintenanceService.getAllMaintenances(areaId, status, keyword);
        return ResponseEntity.ok(ApiResponse.success("Lấy danh sách phiếu bảo trì thành công", list));
    }

    // 3. Lấy chi tiết 1 phiếu bảo trì
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<MaintenanceResponse>> getMaintenanceById(@PathVariable Long id) {
        MaintenanceResponse response = maintenanceService.getMaintenanceById(id);
        return ResponseEntity.ok(ApiResponse.success("Lấy chi tiết phiếu bảo trì thành công", response));
    }

    // 4. Cập nhật phiếu bảo trì
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<MaintenanceResponse>> updateMaintenance(
            @PathVariable Long id,
            @Valid @RequestBody MaintenanceRequest request) {
        MaintenanceResponse response = maintenanceService.updateMaintenance(id, request);
        return ResponseEntity.ok(ApiResponse.success("Cập nhật phiếu bảo trì thành công", response));
    }

    // 5. Cập nhật nhanh trạng thái (open, in_progress, resolved)
    @PatchMapping("/{id}/status")
    public ResponseEntity<ApiResponse<MaintenanceResponse>> updateStatus(
            @PathVariable Long id,
            @RequestParam MaintenanceStatus status) {
        MaintenanceResponse response = maintenanceService.updateStatus(id, status);
        return ResponseEntity.ok(ApiResponse.success("Cập nhật trạng thái bảo trì thành công", response));
    }

    // 6. Xóa phiếu bảo trì
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteMaintenance(@PathVariable Long id) {
        maintenanceService.deleteMaintenance(id);
        return ResponseEntity.ok(ApiResponse.success("Xóa phiếu bảo trì thành công"));
    }
}
