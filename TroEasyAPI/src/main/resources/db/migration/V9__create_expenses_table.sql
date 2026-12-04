-- Tạo bảng quản lý khoản chi theo khu trọ (expenses)
CREATE TABLE expenses (
    id BIGSERIAL PRIMARY KEY,
    area_id BIGINT NOT NULL,
    name VARCHAR(150) NOT NULL,
    amount NUMERIC(12, 2) NOT NULL CHECK (amount >= 0),
    created_at TIMESTAMP,
    updated_at TIMESTAMP,
    CONSTRAINT fk_expenses_area FOREIGN KEY (area_id) REFERENCES areas(id) ON DELETE CASCADE
);

-- Index phục vụ thống kê tổng chi theo khu và thời gian
CREATE INDEX idx_expenses_area_created_at ON expenses (area_id, created_at DESC);
