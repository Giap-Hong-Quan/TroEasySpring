package com.example.TroEasyAPI.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.example.TroEasyAPI.entity.Contract;
import com.example.TroEasyAPI.entity.Contract.ContractStatus;

@Repository
public interface ContractRepository extends JpaRepository<Contract, Long> {

    boolean existsByContractNumberIgnoreCase(String contractNumber);

    boolean existsByContractNumberIgnoreCaseAndIdNot(String contractNumber, Long id);

    boolean existsByRoomIdAndStatus(Long roomId, ContractStatus status);

    boolean existsByRoomIdAndStatusAndIdNot(Long roomId, ContractStatus status, Long id);

    Optional<Contract> findFirstByRoomIdAndStatusOrderByIdDesc(Long roomId, ContractStatus status);

    @Query("SELECT c FROM Contract c " +
           "LEFT JOIN FETCH c.room r " +
           "LEFT JOIN FETCH r.area a " +
           "LEFT JOIN FETCH r.block b " +
           "LEFT JOIN FETCH c.tenant t " +
           "WHERE (:areaId IS NULL OR a.id = :areaId) " +
           "  AND (:roomId IS NULL OR r.id = :roomId) " +
           "  AND (:status IS NULL OR c.status = :status) " +
           "  AND (:pattern IS NULL " +
           "       OR LOWER(c.contractNumber) LIKE :pattern " +
           "       OR LOWER(r.name) LIKE :pattern " +
           "       OR LOWER(t.fullName) LIKE :pattern " +
           "       OR t.phone LIKE :pattern) " +
           "ORDER BY c.id DESC")
    List<Contract> searchContracts(@Param("areaId") Long areaId,
                                   @Param("roomId") Long roomId,
                                   @Param("status") ContractStatus status,
                                   @Param("pattern") String pattern);

    @Query("SELECT c FROM Contract c " +
           "LEFT JOIN FETCH c.room r " +
           "LEFT JOIN FETCH r.area " +
           "LEFT JOIN FETCH r.block " +
           "LEFT JOIN FETCH c.tenant " +
           "WHERE c.id = :id")
    Optional<Contract> findByIdWithDetails(@Param("id") Long id);
}
