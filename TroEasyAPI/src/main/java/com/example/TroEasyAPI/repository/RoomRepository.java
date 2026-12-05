package com.example.TroEasyAPI.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.example.TroEasyAPI.entity.Room;

@Repository
public interface RoomRepository extends JpaRepository<Room, Long> {

    // Kiểm tra trùng tên phòng trong cùng một khu trọ
    boolean existsByNameAndAreaId(String name, Long areaId);

    // Tìm phòng theo tên trong cùng một khu trọ
    Optional<Room> findByNameAndAreaId(String name, Long areaId);

    // Kiểm tra trùng tên phòng trong cùng một dãy (nếu cần)
    boolean existsByNameAndBlockId(String name, Long blockId);

    // Lấy danh sách phòng theo dãy
    List<Room> findByBlockId(Long blockId);

    // Lấy danh sách phòng theo khu
    List<Room> findByAreaId(Long areaId);

    // Lấy danh sách phòng kèm khu và dãy (hỗ trợ lọc theo areaId)
    @Query("SELECT r FROM Room r " +
           "LEFT JOIN FETCH r.area a " +
           "LEFT JOIN FETCH r.block b " +
           "WHERE (:areaId IS NULL OR a.id = :areaId) " +
           "ORDER BY a.id ASC, r.name ASC, r.id ASC")
    List<Room> findAllWithDetails(@Param("areaId") Long areaId);
}
