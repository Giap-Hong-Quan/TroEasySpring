-- Thêm cấu hình đơn giá điện, nước mặc định cho từng khu trọ
ALTER TABLE areas
    ADD COLUMN elec_unit_price NUMERIC(12, 2) NOT NULL DEFAULT 3500 CHECK (elec_unit_price >= 0),
    ADD COLUMN water_unit_price NUMERIC(12, 2) NOT NULL DEFAULT 20000 CHECK (water_unit_price >= 0);
