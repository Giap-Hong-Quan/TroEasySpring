package com.example.TroEasyAPI.mapper;

import java.util.List;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;

import com.example.TroEasyAPI.dto.maintenance.MaintenanceRequest;
import com.example.TroEasyAPI.dto.maintenance.MaintenanceResponse;
import com.example.TroEasyAPI.entity.Maintenance;

@Mapper(componentModel = "spring")
public interface MaintenanceMapper {

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "area", ignore = true)
    @Mapping(target = "room", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    Maintenance toEntity(MaintenanceRequest request);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "area", ignore = true)
    @Mapping(target = "room", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    void updateEntityFromRequest(MaintenanceRequest request, @MappingTarget Maintenance maintenance);

    @Mapping(target = "areaId", source = "area.id")
    @Mapping(target = "areaName", source = "area.name")
    @Mapping(target = "roomId", source = "room.id")
    @Mapping(target = "roomName", source = "room.name")
    @Mapping(target = "blockName", source = "room.block.name")
    MaintenanceResponse toResponse(Maintenance maintenance);

    List<MaintenanceResponse> toResponseList(List<Maintenance> maintenances);
}
