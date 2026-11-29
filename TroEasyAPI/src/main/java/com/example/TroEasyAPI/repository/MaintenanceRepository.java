package com.example.TroEasyAPI.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.example.TroEasyAPI.entity.Maintenance;
import com.example.TroEasyAPI.entity.Maintenance.MaintenanceStatus;

@Repository
public interface MaintenanceRepository extends JpaRepository<Maintenance, Long> {

    @Query("SELECT m FROM Maintenance m " +
           "LEFT JOIN FETCH m.area a " +
           "LEFT JOIN FETCH m.room r " +
           "LEFT JOIN FETCH r.block b " +
           "WHERE (:areaId IS NULL OR a.id = :areaId) " +
           "  AND (:status IS NULL OR m.status = :status) " +
           "  AND (:pattern IS NULL " +
           "       OR LOWER(m.title) LIKE :pattern " +
           "       OR LOWER(m.description) LIKE :pattern " +
           "       OR LOWER(r.name) LIKE :pattern " +
           "       OR LOWER(a.name) LIKE :pattern) " +
           "ORDER BY m.id DESC")
    List<Maintenance> searchMaintenances(@Param("areaId") Long areaId,
                                        @Param("status") MaintenanceStatus status,
                                        @Param("pattern") String pattern);

    @Query("SELECT m FROM Maintenance m " +
           "LEFT JOIN FETCH m.area a " +
           "LEFT JOIN FETCH m.room r " +
           "LEFT JOIN FETCH r.block b " +
           "WHERE m.id = :id")
    Optional<Maintenance> findByIdWithDetails(@Param("id") Long id);

    long countByStatus(MaintenanceStatus status);
}
