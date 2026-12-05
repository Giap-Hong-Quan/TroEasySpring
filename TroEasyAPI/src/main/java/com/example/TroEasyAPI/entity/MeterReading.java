package com.example.TroEasyAPI.entity;

import java.math.BigDecimal;

import com.example.TroEasyAPI.exception.BadRequestException;

import jakarta.persistence.Embeddable;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Embeddable
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class MeterReading {

    @Builder.Default
    private BigDecimal oldIndex = BigDecimal.ZERO;

    private BigDecimal newIndex;

    @Builder.Default
    private BigDecimal unitPrice = BigDecimal.ZERO;

    @Builder.Default
    private BigDecimal usage = BigDecimal.ZERO;

    @Builder.Default
    private BigDecimal amount = BigDecimal.ZERO;

    public void calculateAndValidate(String label) {
        BigDecimal safeOld = oldIndex != null ? oldIndex : BigDecimal.ZERO;
        BigDecimal safeNew = newIndex != null ? newIndex : BigDecimal.ZERO;
        BigDecimal safePrice = unitPrice != null ? unitPrice : BigDecimal.ZERO;

        if (safeNew.compareTo(safeOld) < 0) {
            throw new BadRequestException(
                    String.format("Chỉ số %s mới (%s) không được nhỏ hơn chỉ số cũ (%s).",
                            label, safeNew.stripTrailingZeros().toPlainString(), safeOld.stripTrailingZeros().toPlainString()));
        }

        this.oldIndex = safeOld;
        this.newIndex = safeNew;
        this.unitPrice = safePrice;
        this.usage = safeNew.subtract(safeOld);
        this.amount = this.usage.multiply(safePrice);
    }
}
