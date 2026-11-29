-- Tạo bảng quản lý bảo trì & sự cố (maintenances)
CREATE TABLE maintenances (
    id BIGSERIAL PRIMARY KEY,
    title VARCHAR(150) NOT NULL,
    description TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'open',
    area_id BIGINT NOT NULL,
    room_id BIGINT NOT NULL,
    created_at TIMESTAMP,
    updated_at TIMESTAMP,
    CONSTRAINT fk_maintenances_area FOREIGN KEY (area_id) REFERENCES areas(id) ON DELETE CASCADE,
    CONSTRAINT fk_maintenances_room FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE
);
