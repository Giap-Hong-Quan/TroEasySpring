package com.example.TroEasyAPI.service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.TroEasyAPI.dto.areadto.AreaResponse;
import com.example.TroEasyAPI.dto.utility.MeterRequest;
import com.example.TroEasyAPI.dto.utility.MeterResponse;
import com.example.TroEasyAPI.dto.utility.PrevPeriodResponse;
import com.example.TroEasyAPI.dto.utility.UtilityBulkItemRequest;
import com.example.TroEasyAPI.dto.utility.UtilityBulkSaveRequest;
import com.example.TroEasyAPI.dto.utility.UtilityBulkSaveResponse;
import com.example.TroEasyAPI.dto.utility.UtilityPricesRequest;
import com.example.TroEasyAPI.dto.utility.UtilityReadingRequest;
import com.example.TroEasyAPI.dto.utility.UtilityReadingResponse;
import com.example.TroEasyAPI.dto.utility.UtilitySheetItemResponse;
import com.example.TroEasyAPI.dto.utility.UtilitySheetResponse;
import com.example.TroEasyAPI.entity.Area;
import com.example.TroEasyAPI.entity.Contract;
import com.example.TroEasyAPI.entity.Contract.ContractStatus;
import com.example.TroEasyAPI.entity.MeterReading;
import com.example.TroEasyAPI.entity.Room;
import com.example.TroEasyAPI.entity.Tenant;
import com.example.TroEasyAPI.entity.UtilityReading;
import com.example.TroEasyAPI.entity.UtilityReading.UtilityReadingStatus;
import com.example.TroEasyAPI.exception.BadRequestException;
import com.example.TroEasyAPI.exception.ConflictException;
import com.example.TroEasyAPI.exception.NotFoundException;
import com.example.TroEasyAPI.mapper.AreaMapper;
import com.example.TroEasyAPI.mapper.UtilityReadingMapper;
import com.example.TroEasyAPI.repository.AreaRepository;
import com.example.TroEasyAPI.repository.ContractRepository;
import com.example.TroEasyAPI.repository.RoomRepository;
import com.example.TroEasyAPI.repository.TenantRepository;
import com.example.TroEasyAPI.repository.UtilityReadingRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class UtilityReadingService {

    private static final BigDecimal DEFAULT_ELEC_PRICE = new BigDecimal("3500");
    private static final BigDecimal DEFAULT_WATER_PRICE = new BigDecimal("20000");

    private final UtilityReadingRepository utilityReadingRepository;
    private final AreaRepository areaRepository;
    private final RoomRepository roomRepository;
    private final ContractRepository contractRepository;
    private final TenantRepository tenantRepository;
    private final UtilityReadingMapper utilityReadingMapper;
    private final AreaMapper areaMapper;

    private record ResolvedContext(Area area, Room room, Contract contract) {}

    // 1. Ghi nhận chỉ số điện nước mới
    @Transactional
    public UtilityReadingResponse createUtility(UtilityReadingRequest request) {
        if (utilityReadingRepository.existsByRoomIdAndYearAndMonth(
                request.roomId(), request.year(), request.month())) {
            throw new ConflictException(
                    String.format("Phòng này đã được ghi chỉ số điện nước tháng %d/%d!",
                            request.month(), request.year()));
        }

        ResolvedContext context = resolveContext(request);
        UtilityReading previous = findLatestPrevious(context.room().getId(), request.year(), request.month());

        MeterReading electricity = utilityReadingMapper.toMeterEntity(request.electricity());
        if (electricity.getOldIndex() == null) {
            electricity.setOldIndex(previous != null && previous.getElectricity() != null
                    ? previous.getElectricity().getNewIndex()
                    : BigDecimal.ZERO);
        }
        if (electricity.getUnitPrice() == null) {
            electricity.setUnitPrice(context.area().getElecUnitPrice() != null
                    ? context.area().getElecUnitPrice()
                    : DEFAULT_ELEC_PRICE);
        }

        MeterReading water = utilityReadingMapper.toMeterEntity(request.water());
        if (water.getOldIndex() == null) {
            water.setOldIndex(previous != null && previous.getWater() != null
                    ? previous.getWater().getNewIndex()
                    : BigDecimal.ZERO);
        }
        if (water.getUnitPrice() == null) {
            water.setUnitPrice(context.area().getWaterUnitPrice() != null
                    ? context.area().getWaterUnitPrice()
                    : DEFAULT_WATER_PRICE);
        }

        UtilityReading entity = UtilityReading.builder()
                .area(context.area())
                .room(context.room())
                .contract(context.contract())
                .month(request.month())
                .year(request.year())
                .readingDate(request.readingDate() != null ? request.readingDate() : LocalDate.now())
                .electricity(electricity)
                .water(water)
                .status(request.status() != null ? request.status() : UtilityReadingStatus.recorded)
                .notes(request.notes() != null ? request.notes().trim() : "")
                .build();

        entity.calculateTotals();
        UtilityReading saved = utilityReadingRepository.save(entity);
        return utilityReadingMapper.toResponse(saved);
    }

    // 2. Lấy danh sách bản ghi điện nước (lọc theo khu, phòng, tháng, năm, trạng thái, từ khóa)
    @Transactional(readOnly = true)
    public List<UtilityReadingResponse> getAllUtilities(
            Long areaId,
            Long roomId,
            Integer month,
            Integer year,
            UtilityReadingStatus status,
            String keyword) {
        if (month != null && (month < 1 || month > 12)) {
            throw new BadRequestException("Tháng lọc không hợp lệ (1-12)!");
        }
        String pattern = (keyword != null && !keyword.trim().isEmpty())
                ? "%" + keyword.trim().toLowerCase() + "%"
                : null;

        List<UtilityReading> list = utilityReadingRepository.searchUtilities(
                areaId, roomId, month, year, status, pattern);
        return utilityReadingMapper.toResponseList(list);
    }

    // 3. Lấy bản ghi kỳ trước của phòng để gợi ý chỉ số cũ
    @Transactional(readOnly = true)
    public UtilityReadingResponse getPreviousUtility(Long roomId, Integer month, Integer year) {
        if (month < 1 || month > 12) {
            throw new BadRequestException("Tháng không hợp lệ (1-12)!");
        }
        if (!roomRepository.existsById(roomId)) {
            throw new NotFoundException("Phòng trọ không tồn tại!");
        }
        UtilityReading previous = findLatestPrevious(roomId, year, month);
        return previous != null ? utilityReadingMapper.toResponse(previous) : null;
    }

    // 4. Lấy chi tiết 1 bản ghi điện nước
    @Transactional(readOnly = true)
    public UtilityReadingResponse getUtilityById(Long id) {
        UtilityReading reading = utilityReadingRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new NotFoundException("Bản ghi điện nước không tồn tại!"));
        return utilityReadingMapper.toResponse(reading);
    }

    // 5. Cập nhật bản ghi điện nước (chỉ cho phép khi đang ở trạng thái recorded)
    @Transactional
    public UtilityReadingResponse updateUtility(Long id, UtilityReadingRequest request) {
        UtilityReading existing = utilityReadingRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Bản ghi điện nước không tồn tại!"));

        if (existing.getStatus() != UtilityReadingStatus.recorded) {
            throw new BadRequestException(
                    "Bản ghi đã lên hóa đơn hoặc đã thanh toán, không thể chỉnh sửa chỉ số!");
        }

        if (utilityReadingRepository.existsByRoomIdAndYearAndMonthAndIdNot(
                request.roomId(), request.year(), request.month(), id)) {
            throw new ConflictException(
                    String.format("Phòng này đã có bản ghi điện nước tháng %d/%d!",
                            request.month(), request.year()));
        }

        ResolvedContext context = resolveContext(request);
        MeterReading electricity = utilityReadingMapper.toMeterEntity(request.electricity());
        if (electricity.getOldIndex() == null) {
            electricity.setOldIndex(existing.getElectricity() != null
                    ? existing.getElectricity().getOldIndex()
                    : BigDecimal.ZERO);
        }
        if (electricity.getUnitPrice() == null) {
            electricity.setUnitPrice(context.area().getElecUnitPrice() != null
                    ? context.area().getElecUnitPrice()
                    : DEFAULT_ELEC_PRICE);
        }

        MeterReading water = utilityReadingMapper.toMeterEntity(request.water());
        if (water.getOldIndex() == null) {
            water.setOldIndex(existing.getWater() != null
                    ? existing.getWater().getOldIndex()
                    : BigDecimal.ZERO);
        }
        if (water.getUnitPrice() == null) {
            water.setUnitPrice(context.area().getWaterUnitPrice() != null
                    ? context.area().getWaterUnitPrice()
                    : DEFAULT_WATER_PRICE);
        }

        existing.setArea(context.area());
        existing.setRoom(context.room());
        existing.setContract(context.contract());
        existing.setMonth(request.month());
        existing.setYear(request.year());
        if (request.readingDate() != null) {
            existing.setReadingDate(request.readingDate());
        }
        existing.setElectricity(electricity);
        existing.setWater(water);
        if (request.status() != null) {
            existing.setStatus(request.status());
        }
        existing.setNotes(request.notes() != null ? request.notes().trim() : "");

        existing.calculateTotals();
        UtilityReading saved = utilityReadingRepository.save(existing);
        return utilityReadingMapper.toResponse(saved);
    }

    // 6. Cập nhật nhanh trạng thái (recorded -> invoiced -> paid)
    @Transactional
    public UtilityReadingResponse updateStatus(Long id, UtilityReadingStatus status) {
        UtilityReading reading = utilityReadingRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new NotFoundException("Bản ghi điện nước không tồn tại!"));
        reading.setStatus(status);
        UtilityReading saved = utilityReadingRepository.save(reading);
        return utilityReadingMapper.toResponse(saved);
    }

    // 7. Xóa bản ghi điện nước
    @Transactional
    public void deleteUtility(Long id) {
        UtilityReading reading = utilityReadingRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Bản ghi điện nước không tồn tại!"));
        utilityReadingRepository.delete(reading);
    }

    // 8. Lấy bảng tổng hợp ghi chỉ số điện nước theo kỳ (kèm chỉ số cũ từ kỳ trước)
    @Transactional(readOnly = true)
    public UtilitySheetResponse getUtilitySheet(Long areaId, Integer month, Integer year) {
        if (month < 1 || month > 12) {
            throw new BadRequestException("Tháng không hợp lệ (1-12)!");
        }
        if (year < 2000) {
            throw new BadRequestException("Năm không hợp lệ!");
        }

        BigDecimal sheetElecPrice = DEFAULT_ELEC_PRICE;
        BigDecimal sheetWaterPrice = DEFAULT_WATER_PRICE;
        if (areaId != null) {
            Area selectedArea = areaRepository.findById(areaId)
                    .orElseThrow(() -> new NotFoundException("Khu trọ không tồn tại!"));
            if (selectedArea.getElecUnitPrice() != null) {
                sheetElecPrice = selectedArea.getElecUnitPrice();
            }
            if (selectedArea.getWaterUnitPrice() != null) {
                sheetWaterPrice = selectedArea.getWaterUnitPrice();
            }
        }

        List<Room> rooms = roomRepository.findAllWithDetails(areaId);
        List<UtilityReading> currentReadings = utilityReadingRepository.searchUtilities(
                areaId, null, month, year, null, null);
        List<UtilityReading> priorReadings = utilityReadingRepository.findAllPriorReadings(
                areaId, year, month);
        List<Contract> activeContracts = contractRepository.searchContracts(
                areaId, null, ContractStatus.active, null);
        List<Tenant> repTenants = tenantRepository.searchTenants(areaId, null, true, null);

        Map<Long, UtilityReading> currentByRoom = new HashMap<>();
        for (UtilityReading r : currentReadings) {
            currentByRoom.putIfAbsent(r.getRoom().getId(), r);
        }

        Map<Long, UtilityReading> prevByRoom = new HashMap<>();
        for (UtilityReading r : priorReadings) {
            prevByRoom.putIfAbsent(r.getRoom().getId(), r);
        }

        Map<Long, Contract> contractByRoom = new HashMap<>();
        for (Contract c : activeContracts) {
            contractByRoom.putIfAbsent(c.getRoom().getId(), c);
        }

        Map<Long, Tenant> repByRoom = new HashMap<>();
        for (Tenant t : repTenants) {
            repByRoom.putIfAbsent(t.getRoom().getId(), t);
        }

        List<UtilitySheetItemResponse> items = new ArrayList<>(rooms.size());
        for (Room room : rooms) {
            UtilityReading current = currentByRoom.get(room.getId());
            UtilityReading prev = prevByRoom.get(room.getId());
            Contract contract = contractByRoom.get(room.getId());
            Tenant rep = repByRoom.get(room.getId());

            String tenantName = contract != null && contract.getTenant() != null
                    ? contract.getTenant().getFullName()
                    : (rep != null ? rep.getFullName() : null);

            PrevPeriodResponse prevPeriod = prev != null
                    ? new PrevPeriodResponse(prev.getMonth(), prev.getYear())
                    : null;

            MeterResponse elecResp;
            MeterResponse waterResp;
            BigDecimal totalAmount;
            boolean isRecorded = current != null;

            if (current != null) {
                elecResp = utilityReadingMapper.toMeterResponse(current.getElectricity());
                waterResp = utilityReadingMapper.toMeterResponse(current.getWater());
                totalAmount = current.getTotalAmount();
            } else {
                BigDecimal areaElecPrice = room.getArea().getElecUnitPrice() != null
                        ? room.getArea().getElecUnitPrice()
                        : DEFAULT_ELEC_PRICE;
                BigDecimal areaWaterPrice = room.getArea().getWaterUnitPrice() != null
                        ? room.getArea().getWaterUnitPrice()
                        : DEFAULT_WATER_PRICE;

                BigDecimal elecOld = prev != null && prev.getElectricity() != null
                        ? prev.getElectricity().getNewIndex()
                        : BigDecimal.ZERO;
                BigDecimal waterOld = prev != null && prev.getWater() != null
                        ? prev.getWater().getNewIndex()
                        : BigDecimal.ZERO;

                elecResp = new MeterResponse(elecOld, null, areaElecPrice, BigDecimal.ZERO, BigDecimal.ZERO);
                waterResp = new MeterResponse(waterOld, null, areaWaterPrice, BigDecimal.ZERO, BigDecimal.ZERO);
                totalAmount = BigDecimal.ZERO;
            }

            BigDecimal resolvedRoomPrice = current != null && current.getContract() != null
                    ? current.getContract().getRentalPrice()
                    : (contract != null ? contract.getRentalPrice() : room.getPrice());
            String resolvedNotes = current != null && current.getNotes() != null
                    ? current.getNotes()
                    : "";

            items.add(new UtilitySheetItemResponse(
                    room.getId(),
                    room.getName(),
                    room.getStatus(),
                    resolvedRoomPrice,
                    room.getArea().getId(),
                    room.getArea().getName(),
                    room.getBlock() != null ? room.getBlock().getName() : null,
                    current != null && current.getContract() != null
                            ? current.getContract().getId()
                            : (contract != null ? contract.getId() : null),
                    tenantName,
                    current != null ? current.getId() : null,
                    isRecorded,
                    current != null ? current.getStatus() : null,
                    prevPeriod,
                    elecResp,
                    waterResp,
                    totalAmount,
                    resolvedNotes));
        }

        return new UtilitySheetResponse(month, year, sheetElecPrice, sheetWaterPrice, items);
    }

    // 9. Cập nhật công thức đơn giá điện, nước theo khu trọ
    @Transactional
    public AreaResponse updateUtilityPrices(UtilityPricesRequest request) {
        Area area = areaRepository.findById(request.areaId())
                .orElseThrow(() -> new NotFoundException("Khu trọ không tồn tại!"));
        area.setElecUnitPrice(request.elecUnitPrice());
        area.setWaterUnitPrice(request.waterUnitPrice());
        Area saved = areaRepository.save(area);
        return areaMapper.toResponse(saved);
    }

    // 10. Lưu hàng loạt chỉ số điện nước theo kỳ (upsert cho từng phòng)
    @Transactional
    public UtilityBulkSaveResponse bulkSaveUtilities(UtilityBulkSaveRequest request) {
        if (request.areaId() != null && (request.elecUnitPrice() != null || request.waterUnitPrice() != null)) {
            Area area = areaRepository.findById(request.areaId())
                    .orElseThrow(() -> new NotFoundException("Khu trọ không tồn tại!"));
            if (request.elecUnitPrice() != null) {
                area.setElecUnitPrice(request.elecUnitPrice());
            }
            if (request.waterUnitPrice() != null) {
                area.setWaterUnitPrice(request.waterUnitPrice());
            }
            areaRepository.save(area);
        }

        List<UtilityReadingResponse> savedItems = new ArrayList<>(request.readings().size());

        for (UtilityBulkItemRequest item : request.readings()) {
            UtilityReading existing = utilityReadingRepository
                    .findByRoomIdAndYearAndMonth(item.roomId(), request.year(), request.month())
                    .orElse(null);

            MeterRequest elecReq = new MeterRequest(
                    item.electricity().oldIndex(),
                    item.electricity().newIndex(),
                    item.electricity().unitPrice() != null
                            ? item.electricity().unitPrice()
                            : request.elecUnitPrice());

            MeterRequest waterReq = new MeterRequest(
                    item.water().oldIndex(),
                    item.water().newIndex(),
                    item.water().unitPrice() != null
                            ? item.water().unitPrice()
                            : request.waterUnitPrice());

            UtilityReadingRequest singleRequest = new UtilityReadingRequest(
                    null,
                    item.roomId(),
                    null,
                    request.month(),
                    request.year(),
                    LocalDate.now(),
                    elecReq,
                    waterReq,
                    existing != null ? existing.getStatus() : UtilityReadingStatus.recorded,
                    item.notes());

            if (existing != null) {
                savedItems.add(updateUtility(existing.getId(), singleRequest));
            } else {
                savedItems.add(createUtility(singleRequest));
            }
        }

        return new UtilityBulkSaveResponse(savedItems.size(), savedItems);
    }

    private ResolvedContext resolveContext(UtilityReadingRequest request) {
        Room room = roomRepository.findById(request.roomId())
                .orElseThrow(() -> new NotFoundException("Phòng trọ không tồn tại!"));

        Area area = room.getArea();
        if (request.areaId() != null && !area.getId().equals(request.areaId())) {
            throw new BadRequestException("Phòng được chọn không thuộc khu trọ này!");
        }

        Contract contract = null;
        if (request.contractId() != null) {
            contract = contractRepository.findById(request.contractId())
                    .orElseThrow(() -> new NotFoundException("Hợp đồng không tồn tại!"));
            if (!contract.getRoom().getId().equals(room.getId())) {
                throw new BadRequestException("Hợp đồng được chọn không thuộc phòng này!");
            }
        } else {
            contract = contractRepository
                    .findFirstByRoomIdAndStatusOrderByIdDesc(room.getId(), ContractStatus.active)
                    .orElse(null);
        }

        return new ResolvedContext(area, room, contract);
    }

    private UtilityReading findLatestPrevious(Long roomId, Integer year, Integer month) {
        List<UtilityReading> list = utilityReadingRepository.findPreviousReadings(roomId, year, month);
        return list.isEmpty() ? null : list.get(0);
    }
}
