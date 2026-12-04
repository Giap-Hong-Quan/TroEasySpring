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
import com.example.TroEasyAPI.dto.tenant.TenantRequest;
import com.example.TroEasyAPI.dto.tenant.TenantResponse;
import com.example.TroEasyAPI.service.TenantService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/tenants")
@RequiredArgsConstructor
public class TenantController {
    private final TenantService tenantService;

    @PostMapping
    public ResponseEntity<ApiResponse<TenantResponse>> createTenant(@Valid @RequestBody TenantRequest request) {
        TenantResponse response = tenantService.createTenant(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Thêm khách thuê thành công", response));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<TenantResponse>>> getAllTenants(
            @RequestParam(required = false) Long areaId,
            @RequestParam(required = false) Long roomId,
            @RequestParam(required = false) Boolean isRepresentative,
            @RequestParam(required = false) String keyword) {
        List<TenantResponse> tenants = tenantService.getAllTenants(areaId, roomId, isRepresentative, keyword);
        return ResponseEntity.ok(ApiResponse.success("Lấy danh sách khách thuê thành công", tenants));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<TenantResponse>> getTenantById(@PathVariable Long id) {
        TenantResponse tenant = tenantService.getTenantById(id);
        return ResponseEntity.ok(ApiResponse.success("Lấy thông tin khách thuê thành công", tenant));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<TenantResponse>> updateTenant(
            @PathVariable Long id,
            @Valid @RequestBody TenantRequest request) {
        TenantResponse updatedTenant = tenantService.updateTenant(id, request);
        return ResponseEntity.ok(ApiResponse.success("Cập nhật khách thuê thành công", updatedTenant));
    }

    @PutMapping("/{id}/representative")
    public ResponseEntity<ApiResponse<TenantResponse>> setRepresentative(@PathVariable Long id) {
        TenantResponse response = tenantService.setRepresentative(id);
        return ResponseEntity.ok(ApiResponse.success("Đặt làm người đại diện thành công", response));
    }

    @PatchMapping("/{id}/representative")
    public ResponseEntity<ApiResponse<TenantResponse>> patchRepresentative(@PathVariable Long id) {
        TenantResponse response = tenantService.setRepresentative(id);
        return ResponseEntity.ok(ApiResponse.success("Đặt làm người đại diện thành công", response));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteTenant(
            @PathVariable Long id,
            @RequestParam(required = false) Long newRepresentativeId) {
        tenantService.deleteTenant(id, newRepresentativeId);
        return ResponseEntity.ok(ApiResponse.success("Xóa khách thuê thành công"));
    }
}
