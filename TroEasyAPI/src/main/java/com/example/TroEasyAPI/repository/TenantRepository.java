package com.example.TroEasyAPI.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.example.TroEasyAPI.entity.Tenant;

@Repository
public interface TenantRepository extends JpaRepository<Tenant, Long> {

    // 1 hàm duy nhất xử lý toàn bộ: lấy tất cả, lọc theo khu, theo phòng, theo đại diện, tìm theo tên/CCCD/SĐT/phòng hoặc kết hợp
    @Query("SELECT t FROM Tenant t " +
           "LEFT JOIN FETCH t.room r " +
           "LEFT JOIN FETCH r.area a " +
           "LEFT JOIN FETCH r.block b " +
           "WHERE (:areaId IS NULL OR a.id = :areaId) " +
           "  AND (:roomId IS NULL OR r.id = :roomId) " +
           "  AND (:isRepresentative IS NULL OR t.isRepresentative = :isRepresentative) " +
           "  AND (:pattern IS NULL " +
           "       OR LOWER(t.fullName) LIKE :pattern " +
           "       OR t.phone LIKE :pattern " +
           "       OR t.cccd LIKE :pattern " +
           "       OR LOWER(r.name) LIKE :pattern) " +
           "ORDER BY t.id DESC")
    List<Tenant> searchTenants(@Param("areaId") Long areaId,
                              @Param("roomId") Long roomId,
                              @Param("isRepresentative") Boolean isRepresentative,
                              @Param("pattern") String pattern);

    // Lấy chi tiết 1 khách thuê theo ID kèm thông tin phòng, dãy, khu
    @Query("SELECT t FROM Tenant t " +
           "LEFT JOIN FETCH t.room r " +
           "LEFT JOIN FETCH r.area " +
           "LEFT JOIN FETCH r.block " +
           "WHERE t.id = :id")
    Optional<Tenant> findByIdWithDetails(@Param("id") Long id);

    boolean existsByPhoneAndRoomId(String phone, Long roomId);

    boolean existsByPhoneAndRoomIdAndIdNot(String phone, Long roomId, Long id);

    long countByRoomId(Long roomId);

    List<Tenant> findByRoomIdAndIsRepresentativeTrue(Long roomId);
}
