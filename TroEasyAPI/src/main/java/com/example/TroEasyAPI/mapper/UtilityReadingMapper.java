package com.example.TroEasyAPI.mapper;

import java.util.List;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import com.example.TroEasyAPI.dto.utility.MeterRequest;
import com.example.TroEasyAPI.dto.utility.MeterResponse;
import com.example.TroEasyAPI.dto.utility.UtilityReadingResponse;
import com.example.TroEasyAPI.entity.MeterReading;
import com.example.TroEasyAPI.entity.UtilityReading;

@Mapper(componentModel = "spring")
public interface UtilityReadingMapper {

    @Mapping(target = "usage", ignore = true)
    @Mapping(target = "amount", ignore = true)
    MeterReading toMeterEntity(MeterRequest request);

    MeterResponse toMeterResponse(MeterReading meter);

    @Mapping(target = "areaId", source = "area.id")
    @Mapping(target = "areaName", source = "area.name")
    @Mapping(target = "roomId", source = "room.id")
    @Mapping(target = "roomName", source = "room.name")
    @Mapping(target = "blockName", source = "room.block.name")
    @Mapping(target = "contractId", source = "contract.id")
    @Mapping(target = "contractNumber", source = "contract.contractNumber")
    UtilityReadingResponse toResponse(UtilityReading utilityReading);

    List<UtilityReadingResponse> toResponseList(List<UtilityReading> utilityReadings);
}
