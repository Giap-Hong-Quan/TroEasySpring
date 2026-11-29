package com.example.TroEasyAPI.mapper;

import java.util.List;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;

import com.example.TroEasyAPI.dto.tenant.TenantRequest;
import com.example.TroEasyAPI.dto.tenant.TenantResponse;
import com.example.TroEasyAPI.entity.Tenant;

@Mapper(componentModel = "spring")
public interface TenantMapper {
    @Mapping(target = "id", ignore = true)
    @Mapping(target = "room", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    Tenant toEntity(TenantRequest request);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "room", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    void updateTenantFromRequest(TenantRequest request, @MappingTarget Tenant tenant);

    @Mapping(target = "roomId", source = "room.id")
    @Mapping(target = "roomName", source = "room.name")
    @Mapping(target = "areaId", source = "room.area.id")
    @Mapping(target = "areaName", source = "room.area.name")
    @Mapping(target = "blockId", source = "room.block.id")
    @Mapping(target = "blockName", source = "room.block.name")
    TenantResponse toResponse(Tenant tenant);

    List<TenantResponse> toResponseList(List<Tenant> tenants);
}
