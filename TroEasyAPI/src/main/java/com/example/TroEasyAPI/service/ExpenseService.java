package com.example.TroEasyAPI.service;

import java.time.LocalDateTime;
import java.time.Year;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.TroEasyAPI.dto.expense.ExpenseRequest;
import com.example.TroEasyAPI.dto.expense.ExpenseResponse;
import com.example.TroEasyAPI.entity.Area;
import com.example.TroEasyAPI.entity.Expense;
import com.example.TroEasyAPI.exception.BadRequestException;
import com.example.TroEasyAPI.exception.NotFoundException;
import com.example.TroEasyAPI.mapper.ExpenseMapper;
import com.example.TroEasyAPI.repository.AreaRepository;
import com.example.TroEasyAPI.repository.ExpenseRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ExpenseService {

    private final ExpenseRepository expenseRepository;
    private final AreaRepository areaRepository;
    private final ExpenseMapper expenseMapper;

    // 1. Tạo mới khoản chi theo khu trọ
    @Transactional
    public ExpenseResponse createExpense(ExpenseRequest request) {
        Area area = areaRepository.findById(request.areaId())
                .orElseThrow(() -> new NotFoundException("Khu trọ không tồn tại!"));

        Expense expense = expenseMapper.toEntity(request);
        expense.setArea(area);
        expense.setName(request.name().trim());

        Expense saved = expenseRepository.save(expense);
        return expenseMapper.toResponse(saved);
    }

    // 2. Lấy danh sách khoản chi (hỗ trợ lọc theo areaId, month/year, keyword)
    @Transactional(readOnly = true)
    public List<ExpenseResponse> getAllExpenses(Long areaId, Integer month, Integer year, String keyword) {
        String pattern = (keyword != null && !keyword.trim().isEmpty())
                ? "%" + keyword.trim().toLowerCase() + "%"
                : null;

        if (month != null && (month < 1 || month > 12)) {
            throw new BadRequestException("Tháng lọc không hợp lệ (1-12)!");
        }

        List<Expense> expenses;
        if (month != null || year != null) {
            int targetYear = year != null ? year : Year.now().getValue();
            LocalDateTime startAt = month != null
                    ? LocalDateTime.of(targetYear, month, 1, 0, 0)
                    : LocalDateTime.of(targetYear, 1, 1, 0, 0);
            LocalDateTime endAt = month != null
                    ? startAt.plusMonths(1)
                    : startAt.plusYears(1);
            expenses = expenseRepository.searchExpensesInRange(areaId, startAt, endAt, pattern);
        } else {
            expenses = expenseRepository.searchExpenses(areaId, pattern);
        }

        return expenseMapper.toResponseList(expenses);
    }

    // 3. Lấy chi tiết 1 khoản chi
    @Transactional(readOnly = true)
    public ExpenseResponse getExpenseById(Long id) {
        Expense expense = expenseRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new NotFoundException("Khoản chi không tồn tại!"));
        return expenseMapper.toResponse(expense);
    }

    // 4. Cập nhật khoản chi
    @Transactional
    public ExpenseResponse updateExpense(Long id, ExpenseRequest request) {
        Expense expense = expenseRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Khoản chi không tồn tại!"));

        Area area = areaRepository.findById(request.areaId())
                .orElseThrow(() -> new NotFoundException("Khu trọ không tồn tại!"));

        expenseMapper.updateEntityFromRequest(request, expense);
        expense.setArea(area);
        expense.setName(request.name().trim());

        Expense saved = expenseRepository.save(expense);
        return expenseMapper.toResponse(saved);
    }

    // 5. Xóa khoản chi
    @Transactional
    public void deleteExpense(Long id) {
        Expense expense = expenseRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Khoản chi không tồn tại!"));
        expenseRepository.delete(expense);
    }
}
