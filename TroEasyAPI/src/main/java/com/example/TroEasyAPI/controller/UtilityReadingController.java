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
import com.example.TroEasyAPI.dto.areadto.AreaResponse;
import com.example.TroEasyAPI.dto.utility.UtilityBulkSaveRequest;
import com.example.TroEasyAPI.dto.utility.UtilityBulkSaveResponse;
import com.example.TroEasyAPI.dto.utility.UtilityPricesRequest;
import com.example.TroEasyAPI.dto.utility.UtilityReadingRequest;
import com.example.TroEasyAPI.dto.utility.UtilityReadingResponse;
import com.example.TroEasyAPI.dto.utility.UtilitySheetResponse;
import com.example.TroEasyAPI.entity.UtilityReading.UtilityReadingStatus;
import com.example.TroEasyAPI.service.UtilityReadingService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/utilities")
@RequiredArgsConstructor
public class UtilityReadingController {

    private final UtilityReadingService utilityReadingService;

    // 1. Tạo mới bản ghi chỉ số điện nước
    @PostMapping
    public ResponseEntity<ApiResponse<UtilityReadingResponse>> createUtility(
            @Valid @RequestBody UtilityReadingRequest request) {
        UtilityReadingResponse response = utilityReadingService.createUtility(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Ghi nhận chỉ số điện nước thành công", response));
    }

    // 2. Lấy danh sách bản ghi điện nước (hỗ trợ lọc areaId, roomId, month, year, status, keyword)
    @GetMapping
    public ResponseEntity<ApiResponse<List<UtilityReadingResponse>>> getAllUtilities(
            @RequestParam(required = false) Long areaId,
            @RequestParam(required = false) Long roomId,
            @RequestParam(required = false) Integer month,
            @RequestParam(required = false) Integer year,
            @RequestParam(required = false) UtilityReadingStatus status,
            @RequestParam(required = false) String keyword) {
        List<UtilityReadingResponse> list = utilityReadingService.getAllUtilities(
                areaId, roomId, month, year, status, keyword);
        return ResponseEntity.ok(ApiResponse.success("Lấy danh sách điện nước thành công", list));
    }

    // 3. Lấy bảng chỉ số điện nước theo kỳ (tất cả phòng kèm số cũ kỳ trước)
    @GetMapping("/sheet")
    public ResponseEntity<ApiResponse<UtilitySheetResponse>> getUtilitySheet(
            @RequestParam(required = false) Long areaId,
            @RequestParam Integer month,
            @RequestParam Integer year) {
        UtilitySheetResponse sheet = utilityReadingService.getUtilitySheet(areaId, month, year);
        return ResponseEntity.ok(ApiResponse.success("Lấy bảng chỉ số điện nước thành công", sheet));
    }

    // 4. Cập nhật công thức đơn giá điện nước theo khu
    @PatchMapping("/prices")
    public ResponseEntity<ApiResponse<AreaResponse>> updateUtilityPrices(
            @Valid @RequestBody UtilityPricesRequest request) {
        AreaResponse response = utilityReadingService.updateUtilityPrices(request);
        return ResponseEntity.ok(ApiResponse.success("Cập nhật đơn giá điện nước thành công", response));
    }

    // 5. Lưu hàng loạt chỉ số điện nước theo kỳ
    @PostMapping("/bulk")
    public ResponseEntity<ApiResponse<UtilityBulkSaveResponse>> bulkSaveUtilities(
            @Valid @RequestBody UtilityBulkSaveRequest request) {
        UtilityBulkSaveResponse response = utilityReadingService.bulkSaveUtilities(request);
        return ResponseEntity.ok(ApiResponse.success("Lưu bảng chỉ số điện nước thành công", response));
    }

    // 5. Lấy chỉ số kỳ trước của phòng để gợi ý chỉ số cũ
    @GetMapping("/previous")
    public ResponseEntity<ApiResponse<UtilityReadingResponse>> getPreviousUtility(
            @RequestParam Long roomId,
            @RequestParam Integer month,
            @RequestParam Integer year) {
        UtilityReadingResponse response = utilityReadingService.getPreviousUtility(roomId, month, year);
        return ResponseEntity.ok(ApiResponse.success("Lấy chỉ số kỳ trước thành công", response));
    }

    // 4. Lấy chi tiết 1 bản ghi điện nước
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<UtilityReadingResponse>> getUtilityById(@PathVariable Long id) {
        UtilityReadingResponse response = utilityReadingService.getUtilityById(id);
        return ResponseEntity.ok(ApiResponse.success("Lấy chi tiết điện nước thành công", response));
    }

    // 5. Cập nhật bản ghi điện nước (chỉ khi ở trạng thái recorded)
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<UtilityReadingResponse>> updateUtility(
            @PathVariable Long id,
            @Valid @RequestBody UtilityReadingRequest request) {
        UtilityReadingResponse response = utilityReadingService.updateUtility(id, request);
        return ResponseEntity.ok(ApiResponse.success("Cập nhật chỉ số điện nước thành công", response));
    }

    // 6. Cập nhật nhanh trạng thái (recorded, invoiced, paid)
    @PatchMapping("/{id}/status")
    public ResponseEntity<ApiResponse<UtilityReadingResponse>> updateStatus(
            @PathVariable Long id,
            @RequestParam UtilityReadingStatus status) {
        UtilityReadingResponse response = utilityReadingService.updateStatus(id, status);
        return ResponseEntity.ok(ApiResponse.success("Cập nhật trạng thái điện nước thành công", response));
    }

    // 7. Xóa bản ghi điện nước
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteUtility(@PathVariable Long id) {
        utilityReadingService.deleteUtility(id);
        return ResponseEntity.ok(ApiResponse.success("Xóa bản ghi điện nước thành công"));
    }
}
