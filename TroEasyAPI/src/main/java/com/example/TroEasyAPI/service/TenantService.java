package com.example.TroEasyAPI.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.TroEasyAPI.dto.tenant.TenantRequest;
import com.example.TroEasyAPI.dto.tenant.TenantResponse;
import com.example.TroEasyAPI.entity.Room;
import com.example.TroEasyAPI.entity.Room.RoomStatus;
import com.example.TroEasyAPI.entity.Tenant;
import com.example.TroEasyAPI.exception.ConflictException;
import com.example.TroEasyAPI.exception.NotFoundException;
import com.example.TroEasyAPI.mapper.TenantMapper;
import com.example.TroEasyAPI.repository.RoomRepository;
import com.example.TroEasyAPI.repository.TenantRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class TenantService {
    private final TenantRepository tenantRepository;
    private final RoomRepository roomRepository;
    private final TenantMapper tenantMapper;

    @Transactional
    public TenantResponse createTenant(TenantRequest request) {
        // 1. Kiểm tra phòng có tồn tại không
        Room room = roomRepository.findById(request.roomId())
                .orElseThrow(() -> new NotFoundException("Phòng trọ không tồn tại!"));

        // 2. Kiểm tra số điện thoại của khách thuê trong cùng phòng (tránh nhập trùng)
        if (tenantRepository.existsByPhoneAndRoomId(request.phone(), request.roomId())) {
            throw new ConflictException("Khách thuê với số điện thoại này đã tồn tại trong phòng!");
        }

        // 3. Chuyển đổi DTO sang Entity & gán quan hệ phòng
        Tenant tenant = tenantMapper.toEntity(request);
        tenant.setRoom(room);
        if (tenant.getIsRepresentative() == null) {
            tenant.setIsRepresentative(false);
        }

        // 4. Nếu khách mới được chọn làm người đại diện -> huỷ đại diện của người đại diện cũ trong phòng
        if (Boolean.TRUE.equals(tenant.getIsRepresentative())) {
            clearOtherRepresentativesInRoom(room.getId(), null);
        }

        // 5. Nếu phòng đang ở trạng thái trống (vacant), tự động chuyển sang đang thuê (renting)
        if (room.getStatus() == RoomStatus.vacant) {
            room.setStatus(RoomStatus.renting);
            roomRepository.save(room);
        }

        Tenant savedTenant = tenantRepository.save(tenant);
        return tenantMapper.toResponse(savedTenant);
    }

    // Lấy danh sách khách thuê: 1 hàm xử lý mọi case (khu, phòng, đại diện, từ khóa)
    @Transactional(readOnly = true)
    public List<TenantResponse> getAllTenants(Long areaId, Long roomId, Boolean isRepresentative, String keyword) {
        String pattern = (keyword != null && !keyword.trim().isEmpty())
                ? "%" + keyword.trim().toLowerCase() + "%"
                : null;

        List<Tenant> tenants = tenantRepository.searchTenants(areaId, roomId, isRepresentative, pattern);
        return tenantMapper.toResponseList(tenants);
    }

    // Lấy chi tiết 1 khách thuê theo ID
    @Transactional(readOnly = true)
    public TenantResponse getTenantById(Long id) {
        Tenant tenant = tenantRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new NotFoundException("Khách thuê không tồn tại!"));
        return tenantMapper.toResponse(tenant);
    }

    // Cập nhật thông tin khách thuê
    @Transactional
    public TenantResponse updateTenant(Long id, TenantRequest request) {
        Tenant tenant = tenantRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Khách thuê không tồn tại!"));

        // 1. Kiểm tra trùng số điện thoại trong cùng phòng với khách khác
        if (tenantRepository.existsByPhoneAndRoomIdAndIdNot(request.phone(), request.roomId(), id)) {
            throw new ConflictException("Khách thuê với số điện thoại này đã tồn tại trong phòng!");
        }

        // 2. Xử lý trường hợp chuyển sang phòng khác
        Room oldRoom = tenant.getRoom();
        Room targetRoom = oldRoom;
        if (!oldRoom.getId().equals(request.roomId())) {
            Room newRoom = roomRepository.findById(request.roomId())
                    .orElseThrow(() -> new NotFoundException("Phòng trọ mới không tồn tại!"));

            tenant.setRoom(newRoom);
            targetRoom = newRoom;

            // Nếu phòng mới đang trống thì chuyển sang đang thuê
            if (newRoom.getStatus() == RoomStatus.vacant) {
                newRoom.setStatus(RoomStatus.renting);
                roomRepository.save(newRoom);
            }

            // Kiểm tra phòng cũ: nếu không còn khách nào thì chuyển về trống (vacant)
            long remainingInOldRoom = tenantRepository.countByRoomId(oldRoom.getId()) - 1;
            if (remainingInOldRoom <= 0 && oldRoom.getStatus() == RoomStatus.renting) {
                oldRoom.setStatus(RoomStatus.vacant);
                roomRepository.save(oldRoom);
            }
        }

        // 3. Cập nhật các thông tin cơ bản
        tenantMapper.updateTenantFromRequest(request, tenant);
        if (request.isRepresentative() != null) {
            tenant.setIsRepresentative(request.isRepresentative());
        }

        // 4. Nếu khách này được chọn làm người đại diện -> hủy quyền đại diện của các khách khác trong phòng
        if (Boolean.TRUE.equals(tenant.getIsRepresentative())) {
            clearOtherRepresentativesInRoom(targetRoom.getId(), tenant.getId());
        }

        Tenant savedTenant = tenantRepository.save(tenant);
        return tenantMapper.toResponse(savedTenant);
    }

    // Đặt 1 khách thuê làm người đại diện (tự động hủy quyền đại diện của người khác trong phòng)
    @Transactional
    public TenantResponse setRepresentative(Long id) {
        Tenant tenant = tenantRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Khách thuê không tồn tại!"));

        clearOtherRepresentativesInRoom(tenant.getRoom().getId(), tenant.getId());
        tenant.setIsRepresentative(true);
        Tenant savedTenant = tenantRepository.save(tenant);
        return tenantMapper.toResponse(savedTenant);
    }

    private void clearOtherRepresentativesInRoom(Long roomId, Long excludeTenantId) {
        List<Tenant> currentReps = tenantRepository.findByRoomIdAndIsRepresentativeTrue(roomId);
        for (Tenant rep : currentReps) {
            if (excludeTenantId == null || !rep.getId().equals(excludeTenantId)) {
                rep.setIsRepresentative(false);
            }
        }
        if (!currentReps.isEmpty()) {
            tenantRepository.saveAll(currentReps);
        }
    }

    // Xóa khách thuê (hỗ trợ chuyển quyền đại diện cho người mới nếu khách bị xóa là đại diện)
    @Transactional
    public void deleteTenant(Long id, Long newRepresentativeId) {
        Tenant tenant = tenantRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Khách thuê không tồn tại!"));

        Room room = tenant.getRoom();

        // Nếu khách thuê này là đại diện và có chỉ định người đại diện mới trong phòng
        if (newRepresentativeId != null) {
            Tenant newRep = tenantRepository.findById(newRepresentativeId)
                    .orElseThrow(() -> new NotFoundException("Khách thuê được chỉ định làm đại diện không tồn tại!"));

            if (!newRep.getRoom().getId().equals(room.getId())) {
                throw new ConflictException("Khách thuê được chỉ định không thuộc cùng phòng này!");
            }

            clearOtherRepresentativesInRoom(room.getId(), newRep.getId());
            newRep.setIsRepresentative(true);
            tenantRepository.save(newRep);
        }

        tenantRepository.delete(tenant);
        tenantRepository.flush();

        // Sau khi xóa, nếu phòng không còn khách nào thì chuyển trạng thái về trống (vacant)
        long remaining = tenantRepository.countByRoomId(room.getId());
        if (remaining == 0 && room.getStatus() == RoomStatus.renting) {
            room.setStatus(RoomStatus.vacant);
            roomRepository.save(room);
        }
    }

    @Transactional
    public void deleteTenant(Long id) {
        deleteTenant(id, null);
    }
}
