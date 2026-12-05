-- Tạo bảng ghi nhận chỉ số điện nước theo phòng / tháng (utility_readings)
CREATE TABLE utility_readings (
    id BIGSERIAL PRIMARY KEY,
    area_id BIGINT NOT NULL,
    room_id BIGINT NOT NULL,
    contract_id BIGINT,
    month INT NOT NULL CHECK (month BETWEEN 1 AND 12),
    year INT NOT NULL CHECK (year >= 2000),
    reading_date DATE NOT NULL DEFAULT CURRENT_DATE,

    -- Chỉ số điện (kWh)
    elec_old_index NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (elec_old_index >= 0),
    elec_new_index NUMERIC(12, 2) NOT NULL CHECK (elec_new_index >= 0),
    elec_unit_price NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (elec_unit_price >= 0),
    elec_usage NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (elec_usage >= 0),
    elec_amount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (elec_amount >= 0),

    -- Chỉ số nước (m3)
    water_old_index NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (water_old_index >= 0),
    water_new_index NUMERIC(12, 2) NOT NULL CHECK (water_new_index >= 0),
    water_unit_price NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (water_unit_price >= 0),
    water_usage NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (water_usage >= 0),
    water_amount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (water_amount >= 0),

    total_amount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (total_amount >= 0),
    status VARCHAR(20) NOT NULL DEFAULT 'recorded',
    notes VARCHAR(500) DEFAULT '',
    created_at TIMESTAMP,
    updated_at TIMESTAMP,

    CONSTRAINT fk_utility_area FOREIGN KEY (area_id) REFERENCES areas(id) ON DELETE CASCADE,
    CONSTRAINT fk_utility_room FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE,
    CONSTRAINT fk_utility_contract FOREIGN KEY (contract_id) REFERENCES contracts(id) ON DELETE SET NULL,
    CONSTRAINT uk_utility_room_year_month UNIQUE (room_id, year, month)
);

CREATE INDEX idx_utility_area_year_month ON utility_readings (area_id, year, month);
CREATE INDEX idx_utility_status ON utility_readings (status);
