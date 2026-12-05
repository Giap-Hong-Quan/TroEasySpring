package com.example.TroEasyAPI.entity;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "areas")
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
public class Area {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 150)
    private String name; // Tên khu trọ

    @Column(nullable = false, length = 255)
    private String address; // Địa chỉ 

    @Column(nullable = false)
    private Boolean isActive = true; // Trạng thái hoạt động (mặc định true)

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal elecUnitPrice = new BigDecimal("3500"); // Đơn giá điện mặc định của khu (đ/kWh)

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal waterUnitPrice = new BigDecimal("20000"); // Đơn giá nước mặc định của khu (đ/m3)

    @CreationTimestamp
    @Column(updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    private LocalDateTime updatedAt;
}