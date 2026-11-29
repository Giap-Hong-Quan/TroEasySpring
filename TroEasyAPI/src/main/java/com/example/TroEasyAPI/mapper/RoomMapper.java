package com.example.TroEasyAPI.mapper;

import java.util.List;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import com.example.TroEasyAPI.dto.room.RoomRequest;
import com.example.TroEasyAPI.dto.room.RoomResponse;
import com.example.TroEasyAPI.entity.Room;

@Mapper(componentModel = "spring")
public interface RoomMapper {
    Room toEntity(RoomRequest roomRequest);

    @Mapping(target = "areaId", source = "area.id")
    @Mapping(target = "areaName", source = "area.name")
    @Mapping(target = "blockId", source = "block.id")
    @Mapping(target = "blockName", source = "block.name")
    RoomResponse toResponse(Room room);

    List<RoomResponse> toResponseList(List<Room> rooms);
}
