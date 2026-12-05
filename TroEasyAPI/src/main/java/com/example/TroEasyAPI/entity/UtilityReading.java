package com.example.TroEasyAPI.entity;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import jakarta.persistence.AttributeOverride;
import jakarta.persistence.AttributeOverrides;
import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(
        name = "utility_readings",
        uniqueConstraints = {
                @UniqueConstraint(name = "uk_utility_room_year_month", columnNames = { "room_id", "year", "month" })
        }
)
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class UtilityReading {

    public enum UtilityReadingStatus {
        recorded, // Đã ghi chỉ số, chưa lên hóa đơn (vẫn cho phép sửa)
        invoiced, // Đã được đưa vào hóa đơn tháng
        paid      // Đã thu tiền xong
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "area_id", nullable = false)
    private Area area;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "room_id", nullable = false)
    private Room room;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "contract_id")
    private Contract contract;

    @Column(nullable = false)
    private Integer month;

    @Column(nullable = false)
    private Integer year;

    @Column(nullable = false)
    @Builder.Default
    private LocalDate readingDate = LocalDate.now();

    @Embedded
    @AttributeOverrides({
            @AttributeOverride(name = "oldIndex", column = @Column(name = "elec_old_index", nullable = false, precision = 12, scale = 2)),
            @AttributeOverride(name = "newIndex", column = @Column(name = "elec_new_index", nullable = false, precision = 12, scale = 2)),
            @AttributeOverride(name = "unitPrice", column = @Column(name = "elec_unit_price", nullable = false, precision = 12, scale = 2)),
            @AttributeOverride(name = "usage", column = @Column(name = "elec_usage", nullable = false, precision = 12, scale = 2)),
            @AttributeOverride(name = "amount", column = @Column(name = "elec_amount", nullable = false, precision = 12, scale = 2))
    })
    private MeterReading electricity;

    @Embedded
    @AttributeOverrides({
            @AttributeOverride(name = "oldIndex", column = @Column(name = "water_old_index", nullable = false, precision = 12, scale = 2)),
            @AttributeOverride(name = "newIndex", column = @Column(name = "water_new_index", nullable = false, precision = 12, scale = 2)),
            @AttributeOverride(name = "unitPrice", column = @Column(name = "water_unit_price", nullable = false, precision = 12, scale = 2)),
            @AttributeOverride(name = "usage", column = @Column(name = "water_usage", nullable = false, precision = 12, scale = 2)),
            @AttributeOverride(name = "amount", column = @Column(name = "water_amount", nullable = false, precision = 12, scale = 2))
    })
    private MeterReading water;

    @Column(nullable = false, precision = 12, scale = 2)
    @Builder.Default
    private BigDecimal totalAmount = BigDecimal.ZERO;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private UtilityReadingStatus status = UtilityReadingStatus.recorded;

    @Column(length = 500)
    @Builder.Default
    private String notes = "";

    @CreationTimestamp
    @Column(updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    private LocalDateTime updatedAt;

    @PrePersist
    @PreUpdate
    public void calculateTotals() {
        if (this.electricity != null) {
            this.electricity.calculateAndValidate("điện");
        }
        if (this.water != null) {
            this.water.calculateAndValidate("nước");
        }
        BigDecimal elecAmt = this.electricity != null && this.electricity.getAmount() != null
                ? this.electricity.getAmount()
                : BigDecimal.ZERO;
        BigDecimal waterAmt = this.water != null && this.water.getAmount() != null
                ? this.water.getAmount()
                : BigDecimal.ZERO;
        this.totalAmount = elecAmt.add(waterAmt);
    }
}
