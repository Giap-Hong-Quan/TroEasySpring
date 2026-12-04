package com.example.TroEasyAPI.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.TroEasyAPI.dto.contract.ContractRequest;
import com.example.TroEasyAPI.dto.contract.ContractResponse;
import com.example.TroEasyAPI.entity.Contract;
import com.example.TroEasyAPI.entity.Contract.ContractStatus;
import com.example.TroEasyAPI.entity.Room;
import com.example.TroEasyAPI.entity.Room.RoomStatus;
import com.example.TroEasyAPI.entity.Tenant;
import com.example.TroEasyAPI.exception.BadRequestException;
import com.example.TroEasyAPI.exception.ConflictException;
import com.example.TroEasyAPI.exception.NotFoundException;
import com.example.TroEasyAPI.mapper.ContractMapper;
import com.example.TroEasyAPI.repository.ContractRepository;
import com.example.TroEasyAPI.repository.RoomRepository;
import com.example.TroEasyAPI.repository.TenantRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ContractService {

    private final ContractRepository contractRepository;
    private final RoomRepository roomRepository;
    private final TenantRepository tenantRepository;
    private final ContractMapper contractMapper;

    private record ValidatedContractTarget(String contractNumber, Room room, Tenant tenant) {}

    // 1. Tạo hợp đồng mới
    @Transactional
    public ContractResponse createContract(ContractRequest request) {
        ValidatedContractTarget target = validateRequestTarget(request, null);
        ContractStatus targetStatus = request.status() != null ? request.status() : ContractStatus.draft;
        ensureSingleActiveContract(target.room().getId(), targetStatus, null);

        Contract contract = contractMapper.toEntity(request);
        contract.setContractNumber(target.contractNumber());
        contract.setRoom(target.room());
        contract.setTenant(target.tenant());
        contract.setBillingDay(request.billingDay() != null ? request.billingDay() : 1);
        contract.setStatus(targetStatus);

        syncRoomRentingStatus(target.room(), targetStatus);

        Contract saved = contractRepository.save(contract);
        return contractMapper.toResponse(saved);
    }

    // 2. Lấy danh sách hợp đồng (lọc theo khu, phòng, trạng thái, từ khóa)
    @Transactional(readOnly = true)
    public List<ContractResponse> getAllContracts(Long areaId, Long roomId, ContractStatus status, String keyword) {
        String pattern = (keyword != null && !keyword.trim().isEmpty())
                ? "%" + keyword.trim().toLowerCase() + "%"
                : null;

        List<Contract> contracts = contractRepository.searchContracts(areaId, roomId, status, pattern);
        return contractMapper.toResponseList(contracts);
    }

    // 3. Lấy chi tiết 1 hợp đồng
    @Transactional(readOnly = true)
    public ContractResponse getContractById(Long id) {
        Contract contract = contractRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new NotFoundException("Hợp đồng không tồn tại!"));
        return contractMapper.toResponse(contract);
    }

    // 4. Cập nhật hợp đồng
    @Transactional
    public ContractResponse updateContract(Long id, ContractRequest request) {
        Contract contract = contractRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Hợp đồng không tồn tại!"));

        ValidatedContractTarget target = validateRequestTarget(request, id);
        ContractStatus targetStatus = request.status() != null ? request.status() : contract.getStatus();
        ensureSingleActiveContract(target.room().getId(), targetStatus, id);

        contractMapper.updateEntityFromRequest(request, contract);
        contract.setContractNumber(target.contractNumber());
        contract.setRoom(target.room());
        contract.setTenant(target.tenant());
        if (request.billingDay() != null) {
            contract.setBillingDay(request.billingDay());
        }
        contract.setStatus(targetStatus);

        syncRoomRentingStatus(target.room(), targetStatus);

        Contract saved = contractRepository.save(contract);
        return contractMapper.toResponse(saved);
    }

    // 5. Cập nhật nhanh trạng thái hợp đồng
    @Transactional
    public ContractResponse updateStatus(Long id, ContractStatus status) {
        Contract contract = contractRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new NotFoundException("Hợp đồng không tồn tại!"));

        ensureSingleActiveContract(contract.getRoom().getId(), status, id);
        contract.setStatus(status);
        syncRoomRentingStatus(contract.getRoom(), status);

        Contract saved = contractRepository.save(contract);
        return contractMapper.toResponse(saved);
    }

    // 6. Xóa hợp đồng
    @Transactional
    public void deleteContract(Long id) {
        Contract contract = contractRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Hợp đồng không tồn tại!"));
        contractRepository.delete(contract);
    }

    private ValidatedContractTarget validateRequestTarget(ContractRequest request, Long excludeId) {
        if (!request.endDate().isAfter(request.startDate())) {
            throw new BadRequestException("Ngày kết thúc phải sau ngày bắt đầu hợp đồng!");
        }

        String contractNumber = request.contractNumber().trim();
        boolean duplicateNumber = excludeId == null
                ? contractRepository.existsByContractNumberIgnoreCase(contractNumber)
                : contractRepository.existsByContractNumberIgnoreCaseAndIdNot(contractNumber, excludeId);
        if (duplicateNumber) {
            throw new ConflictException("Mã hợp đồng đã tồn tại!");
        }

        Room room = roomRepository.findById(request.roomId())
                .orElseThrow(() -> new NotFoundException("Phòng trọ không tồn tại!"));

        Tenant tenant = tenantRepository.findById(request.tenantId())
                .orElseThrow(() -> new NotFoundException("Khách thuê không tồn tại!"));

        if (!tenant.getRoom().getId().equals(room.getId())) {
            throw new BadRequestException("Khách thuê được chọn không thuộc phòng này!");
        }

        return new ValidatedContractTarget(contractNumber, room, tenant);
    }

    private void ensureSingleActiveContract(Long roomId, ContractStatus status, Long excludeId) {
        if (status != ContractStatus.active) {
            return;
        }
        boolean hasActive = excludeId == null
                ? contractRepository.existsByRoomIdAndStatus(roomId, ContractStatus.active)
                : contractRepository.existsByRoomIdAndStatusAndIdNot(roomId, ContractStatus.active, excludeId);
        if (hasActive) {
            throw new ConflictException("Phòng này hiện đã có hợp đồng đang hiệu lực!");
        }
    }

    private void syncRoomRentingStatus(Room room, ContractStatus status) {
        if (status == ContractStatus.active
                && (room.getStatus() == RoomStatus.vacant || room.getStatus() == RoomStatus.deposit)) {
            room.setStatus(RoomStatus.renting);
            roomRepository.save(room);
        }
    }
}
