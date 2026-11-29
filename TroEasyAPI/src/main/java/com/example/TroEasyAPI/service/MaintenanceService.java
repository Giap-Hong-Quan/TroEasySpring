package com.example.TroEasyAPI.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.TroEasyAPI.dto.maintenance.MaintenanceRequest;
import com.example.TroEasyAPI.dto.maintenance.MaintenanceResponse;
import com.example.TroEasyAPI.entity.Area;
import com.example.TroEasyAPI.entity.Maintenance;
import com.example.TroEasyAPI.entity.Maintenance.MaintenanceStatus;
import com.example.TroEasyAPI.entity.Room;
import com.example.TroEasyAPI.exception.BadRequestException;
import com.example.TroEasyAPI.exception.NotFoundException;
import com.example.TroEasyAPI.mapper.MaintenanceMapper;
import com.example.TroEasyAPI.repository.AreaRepository;
import com.example.TroEasyAPI.repository.MaintenanceRepository;
import com.example.TroEasyAPI.repository.RoomRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class MaintenanceService {

    private final MaintenanceRepository maintenanceRepository;
    private final AreaRepository areaRepository;
    private final RoomRepository roomRepository;
    private final MaintenanceMapper maintenanceMapper;

    // 1. Tạo mới phiếu bảo trì
    @Transactional
    public MaintenanceResponse createMaintenance(MaintenanceRequest request) {
        Area area = areaRepository.findById(request.areaId())
                .orElseThrow(() -> new NotFoundException("Khu trọ không tồn tại!"));

        Room room = roomRepository.findById(request.roomId())
                .orElseThrow(() -> new NotFoundException("Phòng trọ không tồn tại!"));

        // Đảm bảo phòng trọ thuộc đúng khu vực đã chọn
        if (!room.getArea().getId().equals(area.getId())) {
            throw new BadRequestException("Phòng được chọn không thuộc khu trọ này!");
        }

        Maintenance maintenance = maintenanceMapper.toEntity(request);
        maintenance.setArea(area);
        maintenance.setRoom(room);
        if (maintenance.getStatus() == null) {
            maintenance.setStatus(MaintenanceStatus.open);
        }

        Maintenance saved = maintenanceRepository.save(maintenance);
        return maintenanceMapper.toResponse(saved);
    }

    // 2. Lấy danh sách phiếu bảo trì (hỗ trợ lọc theo khu, trạng thái, từ khóa)
    @Transactional(readOnly = true)
    public List<MaintenanceResponse> getAllMaintenances(Long areaId, MaintenanceStatus status, String keyword) {
        String pattern = (keyword != null && !keyword.trim().isEmpty())
                ? "%" + keyword.trim().toLowerCase() + "%"
                : null;

        List<Maintenance> list = maintenanceRepository.searchMaintenances(areaId, status, pattern);
        return maintenanceMapper.toResponseList(list);
    }

    // 3. Lấy chi tiết 1 phiếu bảo trì
    @Transactional(readOnly = true)
    public MaintenanceResponse getMaintenanceById(Long id) {
        Maintenance maintenance = maintenanceRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new NotFoundException("Phiếu bảo trì không tồn tại!"));
        return maintenanceMapper.toResponse(maintenance);
    }

    // 4. Cập nhật phiếu bảo trì
    @Transactional
    public MaintenanceResponse updateMaintenance(Long id, MaintenanceRequest request) {
        Maintenance maintenance = maintenanceRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Phiếu bảo trì không tồn tại!"));

        // Nếu thay đổi khu vực
        if (!maintenance.getArea().getId().equals(request.areaId())) {
            Area area = areaRepository.findById(request.areaId())
                    .orElseThrow(() -> new NotFoundException("Khu trọ mới không tồn tại!"));
            maintenance.setArea(area);
        }

        // Nếu thay đổi phòng
        if (!maintenance.getRoom().getId().equals(request.roomId())) {
            Room room = roomRepository.findById(request.roomId())
                    .orElseThrow(() -> new NotFoundException("Phòng trọ mới không tồn tại!"));
            if (!room.getArea().getId().equals(request.areaId())) {
                throw new BadRequestException("Phòng mới được chọn không thuộc khu trọ này!");
            }
            maintenance.setRoom(room);
        }

        maintenanceMapper.updateEntityFromRequest(request, maintenance);
        if (request.status() != null) {
            maintenance.setStatus(request.status());
        }

        Maintenance saved = maintenanceRepository.save(maintenance);
        return maintenanceMapper.toResponse(saved);
    }

    // 5. Cập nhật nhanh trạng thái (open, in_progress, resolved)
    @Transactional
    public MaintenanceResponse updateStatus(Long id, MaintenanceStatus status) {
        Maintenance maintenance = maintenanceRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Phiếu bảo trì không tồn tại!"));

        maintenance.setStatus(status);
        Maintenance saved = maintenanceRepository.save(maintenance);
        return maintenanceMapper.toResponse(saved);
    }

    // 6. Xóa phiếu bảo trì
    @Transactional
    public void deleteMaintenance(Long id) {
        Maintenance maintenance = maintenanceRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Phiếu bảo trì không tồn tại!"));
        maintenanceRepository.delete(maintenance);
    }
}
