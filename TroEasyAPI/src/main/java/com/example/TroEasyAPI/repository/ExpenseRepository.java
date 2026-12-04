package com.example.TroEasyAPI.repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.example.TroEasyAPI.entity.Expense;

@Repository
public interface ExpenseRepository extends JpaRepository<Expense, Long> {

    @Query("SELECT e FROM Expense e " +
           "LEFT JOIN FETCH e.area a " +
           "WHERE (:areaId IS NULL OR a.id = :areaId) " +
           "  AND (:pattern IS NULL OR LOWER(e.name) LIKE :pattern) " +
           "ORDER BY e.createdAt DESC, e.id DESC")
    List<Expense> searchExpenses(@Param("areaId") Long areaId,
                                 @Param("pattern") String pattern);

    @Query("SELECT e FROM Expense e " +
           "LEFT JOIN FETCH e.area a " +
           "WHERE (:areaId IS NULL OR a.id = :areaId) " +
           "  AND e.createdAt >= :startAt " +
           "  AND e.createdAt < :endAt " +
           "  AND (:pattern IS NULL OR LOWER(e.name) LIKE :pattern) " +
           "ORDER BY e.createdAt DESC, e.id DESC")
    List<Expense> searchExpensesInRange(@Param("areaId") Long areaId,
                                        @Param("startAt") LocalDateTime startAt,
                                        @Param("endAt") LocalDateTime endAt,
                                        @Param("pattern") String pattern);

    @Query("SELECT e FROM Expense e " +
           "LEFT JOIN FETCH e.area " +
           "WHERE e.id = :id")
    Optional<Expense> findByIdWithDetails(@Param("id") Long id);
}
