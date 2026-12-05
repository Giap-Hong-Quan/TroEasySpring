package com.example.TroEasyAPI.service;

import java.util.List;

import org.springframework.stereotype.Service;

import com.example.TroEasyAPI.dto.room.RoomOccupancyStatsResponse;
import com.example.TroEasyAPI.dto.room.RoomRequest;
import com.example.TroEasyAPI.dto.room.RoomResponse;
import com.example.TroEasyAPI.entity.Area;
import com.example.TroEasyAPI.entity.Block;
import com.example.TroEasyAPI.entity.Room;
import com.example.TroEasyAPI.entity.Room.RoomStatus;
import com.example.TroEasyAPI.exception.BadRequestException;
import com.example.TroEasyAPI.exception.ConflictException;
import com.example.TroEasyAPI.exception.NotFoundException;
import com.example.TroEasyAPI.mapper.RoomMapper;
import com.example.TroEasyAPI.repository.AreaRepository;
import com.example.TroEasyAPI.repository.BlockRepository;
import com.example.TroEasyAPI.repository.RoomRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class RoomService {
    private final RoomRepository roomRepository;
    private final AreaRepository areaRepository;
    private final BlockRepository blockRepository;
    private final RoomMapper romMapper;

    public RoomResponse createRoom(RoomRequest roomRequest) {
        // check khu tồn tại
        Area exitArea = areaRepository.findById(roomRequest.areaId())
                .orElseThrow(() -> new NotFoundException("Khu trọ không tồn tại!"));
        // check dãy tồn tại
        Block exitBlock = blockRepository.findById(roomRequest.blockId())
                .orElseThrow(() -> new NotFoundException("Dãy phòng không tồn tại!"));
        if (!exitBlock.getArea().getId().equals(exitArea.getId())) {
            throw new BadRequestException("Dãy phòng này không thuộc khu trọ đã chọn!");
        }
        // check name phòng tồn tại trong khu chưa
        Boolean exitRoom = roomRepository.existsByNameAndAreaId(roomRequest.name(), roomRequest.areaId());
        if (exitRoom) {
            throw new ConflictException("Tên phòng đã tồn tại trong khu này!");
        }
        // tạo phòng
        Room newRoom = romMapper.toEntity(roomRequest);
        newRoom.setArea(exitArea);
        newRoom.setBlock(exitBlock);
        if (newRoom.getStatus() == null) {
            newRoom.setStatus(RoomStatus.vacant);
        }
        Room saveRoom = roomRepository.save(newRoom);
        return romMapper.toResponse(saveRoom);
    }

    // Lấy danh sách tất cả phòng (có thể lọc theo khu hoặc dãy)
    public List<RoomResponse> getAllRooms(Long areaId, Long blockId) {
        List<Room> rooms;
        if (blockId != null) {
            rooms = roomRepository.findByBlockId(blockId);
        } else if (areaId != null) {
            rooms = roomRepository.findByAreaId(areaId);
        } else {
            rooms = roomRepository.findAll();
        }
        return romMapper.toResponseList(rooms);
    }

    // Lấy chi tiết 1 phòng theo ID
    public RoomResponse getRoomById(Long id) {
        Room room = roomRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Phòng trọ không tồn tại!"));
        return romMapper.toResponse(room);
    }

    // Cập nhật thông tin phòng
    public RoomResponse updateRoom(Long id, RoomRequest roomRequest) {
        Room room = roomRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Phòng trọ không tồn tại!"));

        // Kiểm tra trùng tên phòng trong khu nếu có thay đổi tên hoặc khu
        if (!room.getName().equalsIgnoreCase(roomRequest.name().trim()) || !room.getArea().getId().equals(roomRequest.areaId())) {
            Boolean exists = roomRepository.existsByNameAndAreaId(roomRequest.name().trim(), roomRequest.areaId());
            if (exists) {
                throw new ConflictException("Tên phòng đã tồn tại trong khu này!");
            }
        }

        Area exitArea = areaRepository.findById(roomRequest.areaId())
                .orElseThrow(() -> new NotFoundException("Khu trọ không tồn tại!"));
        Block exitBlock = blockRepository.findById(roomRequest.blockId())
                .orElseThrow(() -> new NotFoundException("Dãy phòng không tồn tại!"));
        if (!exitBlock.getArea().getId().equals(exitArea.getId())) {
            throw new BadRequestException("Dãy phòng này không thuộc khu trọ đã chọn!");
        }

        room.setName(roomRequest.name().trim().toUpperCase());
        room.setPrice(roomRequest.price());
        if (roomRequest.status() != null) {
            room.setStatus(roomRequest.status());
        }
        room.setArea(exitArea);
        room.setBlock(exitBlock);
        if (roomRequest.assets() != null) {
            room.setAssets(roomRequest.assets());
        }

        Room updated = roomRepository.save(room);
        return romMapper.toResponse(updated);
    }

    // Xóa phòng theo ID
    public void deleteRoom(Long id) {
        if (!roomRepository.existsById(id)) {
            throw new NotFoundException("Phòng trọ không tồn tại!");
        }
        roomRepository.deleteById(id);
    }

    // Thống kê tỷ lệ lấp đầy phòng
    public RoomOccupancyStatsResponse getOccupancyStats() {
        List<Room> rooms = roomRepository.findAll();
        long total = rooms.size();
        long renting = rooms.stream().filter(r -> r.getStatus() == RoomStatus.renting).count();
        int rate = total > 0 ? (int) Math.round(renting * 100.0 / total) : 0;
        return new RoomOccupancyStatsResponse(total, renting, rate);
    }

}
