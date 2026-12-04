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
import com.example.TroEasyAPI.dto.contract.ContractRequest;
import com.example.TroEasyAPI.dto.contract.ContractResponse;
import com.example.TroEasyAPI.entity.Contract.ContractStatus;
import com.example.TroEasyAPI.service.ContractService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/contracts")
@RequiredArgsConstructor
public class ContractController {

    private final ContractService contractService;

    // 1. Tạo hợp đồng mới
    @PostMapping
    public ResponseEntity<ApiResponse<ContractResponse>> createContract(
            @Valid @RequestBody ContractRequest request) {
        ContractResponse response = contractService.createContract(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Tạo hợp đồng thành công", response));
    }

    // 2. Lấy danh sách hợp đồng (hỗ trợ lọc theo areaId, roomId, status, keyword)
    @GetMapping
    public ResponseEntity<ApiResponse<List<ContractResponse>>> getAllContracts(
            @RequestParam(required = false) Long areaId,
            @RequestParam(required = false) Long roomId,
            @RequestParam(required = false) ContractStatus status,
            @RequestParam(required = false) String keyword) {
        List<ContractResponse> contracts = contractService.getAllContracts(areaId, roomId, status, keyword);
        return ResponseEntity.ok(ApiResponse.success("Lấy danh sách hợp đồng thành công", contracts));
    }

    // 3. Lấy chi tiết 1 hợp đồng
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<ContractResponse>> getContractById(@PathVariable Long id) {
        ContractResponse response = contractService.getContractById(id);
        return ResponseEntity.ok(ApiResponse.success("Lấy chi tiết hợp đồng thành công", response));
    }

    // 4. Cập nhật hợp đồng
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<ContractResponse>> updateContract(
            @PathVariable Long id,
            @Valid @RequestBody ContractRequest request) {
        ContractResponse response = contractService.updateContract(id, request);
        return ResponseEntity.ok(ApiResponse.success("Cập nhật hợp đồng thành công", response));
    }

    // 5. Cập nhật nhanh trạng thái hợp đồng
    @PatchMapping("/{id}/status")
    public ResponseEntity<ApiResponse<ContractResponse>> updateStatus(
            @PathVariable Long id,
            @RequestParam ContractStatus status) {
        ContractResponse response = contractService.updateStatus(id, status);
        return ResponseEntity.ok(ApiResponse.success("Cập nhật trạng thái hợp đồng thành công", response));
    }

    // 6. Xóa hợp đồng
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteContract(@PathVariable Long id) {
        contractService.deleteContract(id);
        return ResponseEntity.ok(ApiResponse.success("Xóa hợp đồng thành công"));
    }
}
