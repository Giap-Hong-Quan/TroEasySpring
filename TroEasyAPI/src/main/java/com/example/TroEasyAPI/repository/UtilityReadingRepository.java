package com.example.TroEasyAPI.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.example.TroEasyAPI.entity.UtilityReading;
import com.example.TroEasyAPI.entity.UtilityReading.UtilityReadingStatus;

@Repository
public interface UtilityReadingRepository extends JpaRepository<UtilityReading, Long> {

    boolean existsByRoomIdAndYearAndMonth(Long roomId, Integer year, Integer month);

    boolean existsByRoomIdAndYearAndMonthAndIdNot(Long roomId, Integer year, Integer month, Long id);

    Optional<UtilityReading> findByRoomIdAndYearAndMonth(Long roomId, Integer year, Integer month);

    @Query("SELECT u FROM UtilityReading u " +
           "LEFT JOIN FETCH u.area a " +
           "LEFT JOIN FETCH u.room r " +
           "LEFT JOIN FETCH r.block b " +
           "LEFT JOIN FETCH u.contract c " +
           "WHERE (:areaId IS NULL OR a.id = :areaId) " +
           "  AND (:roomId IS NULL OR r.id = :roomId) " +
           "  AND (:month IS NULL OR u.month = :month) " +
           "  AND (:year IS NULL OR u.year = :year) " +
           "  AND (:status IS NULL OR u.status = :status) " +
           "  AND (:pattern IS NULL " +
           "       OR LOWER(r.name) LIKE :pattern " +
           "       OR LOWER(a.name) LIKE :pattern " +
           "       OR LOWER(u.notes) LIKE :pattern) " +
           "ORDER BY u.year DESC, u.month DESC, u.id DESC")
    List<UtilityReading> searchUtilities(@Param("areaId") Long areaId,
                                         @Param("roomId") Long roomId,
                                         @Param("month") Integer month,
                                         @Param("year") Integer year,
                                         @Param("status") UtilityReadingStatus status,
                                         @Param("pattern") String pattern);

    @Query("SELECT u FROM UtilityReading u " +
           "LEFT JOIN FETCH u.area " +
           "LEFT JOIN FETCH u.room r " +
           "LEFT JOIN FETCH r.block " +
           "LEFT JOIN FETCH u.contract " +
           "WHERE u.id = :id")
    Optional<UtilityReading> findByIdWithDetails(@Param("id") Long id);

    @Query("SELECT u FROM UtilityReading u " +
           "LEFT JOIN FETCH u.area " +
           "LEFT JOIN FETCH u.room r " +
           "LEFT JOIN FETCH r.block " +
           "LEFT JOIN FETCH u.contract " +
           "WHERE r.id = :roomId " +
           "  AND (u.year < :year OR (u.year = :year AND u.month < :month)) " +
           "ORDER BY u.year DESC, u.month DESC, u.id DESC")
    List<UtilityReading> findPreviousReadings(@Param("roomId") Long roomId,
                                              @Param("year") Integer year,
                                              @Param("month") Integer month);

    @Query("SELECT u FROM UtilityReading u " +
           "LEFT JOIN FETCH u.area a " +
           "LEFT JOIN FETCH u.room r " +
           "WHERE (:areaId IS NULL OR a.id = :areaId) " +
           "  AND (u.year < :year OR (u.year = :year AND u.month < :month)) " +
           "ORDER BY u.year DESC, u.month DESC, u.id DESC")
    List<UtilityReading> findAllPriorReadings(@Param("areaId") Long areaId,
                                              @Param("year") Integer year,
                                              @Param("month") Integer month);
}
