import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, DoorOpen, Search, X } from "lucide-react";
import type { RoomResponse } from "../types/room.ts";
import type { AreaResponse } from "../types/area.ts";

interface RoomSearchDropdownProps {
  rooms?: RoomResponse[];
  areas?: AreaResponse[];
  selectedAreaId?: string | number | null;
  selectedRoomId?: string | number | null;
  onSelectRoom?: (roomId: string, roomObj: RoomResponse | null) => void;
  className?: string;
  placeholder?: string;
}

export default function RoomSearchDropdown({
  rooms = [],
  areas = [],
  selectedAreaId = "",
  selectedRoomId = "",
  onSelectRoom,
  className = "",
  placeholder = "Tất cả phòng...",
}: RoomSearchDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const normalizedAreaId =
    selectedAreaId !== null && selectedAreaId !== undefined ? String(selectedAreaId).trim() : "";
  const normalizedRoomId =
    selectedRoomId !== null && selectedRoomId !== undefined ? String(selectedRoomId).trim() : "";
  const hasSelectedArea = normalizedAreaId !== "";

  const areaNameById = useMemo(() => {
    const map = new Map<string, string>();
    areas.forEach((area) => {
      map.set(String(area.id), area.name);
    });
    return map;
  }, [areas]);

  const selectedRoom = useMemo(() => {
    if (!normalizedRoomId) return null;
    return rooms.find((r) => String(r.id) === normalizedRoomId) || null;
  }, [rooms, normalizedRoomId]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setQuery("");
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const scopedRooms = useMemo(() => {
    const base = hasSelectedArea
      ? rooms.filter((r) => String(r.areaId) === normalizedAreaId)
      : rooms;

    return [...base].sort((a, b) =>
      (a.name || "").localeCompare(b.name || "", "vi", { numeric: true })
    );
  }, [rooms, hasSelectedArea, normalizedAreaId]);

  const filteredRooms = useMemo(() => {
    const keyword = query.trim().toLocaleLowerCase("vi");
    if (!keyword) return scopedRooms;

    return scopedRooms.filter((room) => {
      const resolvedAreaName = room.areaName || areaNameById.get(String(room.areaId)) || "";
      const haystack = `${room.name || ""} ${room.blockName || ""} ${resolvedAreaName}`.toLocaleLowerCase("vi");
      return haystack.includes(keyword);
    });
  }, [scopedRooms, query, areaNameById]);

  const groupedRooms = useMemo(() => {
    if (hasSelectedArea) return [];

    const groupsMap = new Map<string, { areaId: string; areaName: string; items: RoomResponse[] }>();

    filteredRooms.forEach((room) => {
      const areaKey = String(room.areaId);
      const areaLabel =
        room.areaName || areaNameById.get(areaKey) || `Khu #${areaKey}`;

      if (!groupsMap.has(areaKey)) {
        groupsMap.set(areaKey, {
          areaId: areaKey,
          areaName: areaLabel,
          items: [],
        });
      }
      groupsMap.get(areaKey)!.items.push(room);
    });

    const areaOrder = new Map<string, number>();
    areas.forEach((area, idx) => {
      areaOrder.set(String(area.id), idx);
    });

    return Array.from(groupsMap.values()).sort((a, b) => {
      const orderA = areaOrder.get(a.areaId);
      const orderB = areaOrder.get(b.areaId);
      if (orderA !== undefined && orderB !== undefined) return orderA - orderB;
      if (orderA !== undefined) return -1;
      if (orderB !== undefined) return 1;
      return a.areaName.localeCompare(b.areaName, "vi");
    });
  }, [filteredRooms, hasSelectedArea, areaNameById, areas]);

  const handleSelect = (roomObj: RoomResponse | null) => {
    onSelectRoom?.(roomObj ? String(roomObj.id) : "", roomObj);
    setQuery("");
    setIsOpen(false);
  };

  const displayValue = isOpen ? query : selectedRoom ? selectedRoom.name : "";
  const effectivePlaceholder = selectedRoom
    ? selectedRoom.name
    : hasSelectedArea
      ? "Phòng trong khu..."
      : placeholder;

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <div className="relative flex items-center">
        {isOpen ? (
          <Search
            size={14}
            className="pointer-events-none absolute left-3 text-[#ff6d1b]"
          />
        ) : (
          <DoorOpen
            size={14}
            className={`pointer-events-none absolute left-3 ${
              selectedRoom ? "text-[#ff6d1b]" : "text-[#9298aa]"
            }`}
          />
        )}

        <input
          ref={inputRef}
          type="text"
          value={displayValue}
          placeholder={effectivePlaceholder}
          onFocus={() => {
            setIsOpen(true);
            setQuery("");
          }}
          onClick={() => {
            if (!isOpen) {
              setIsOpen(true);
              setQuery("");
            }
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!isOpen) setIsOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              setIsOpen(false);
              setQuery("");
              inputRef.current?.blur();
            } else if (e.key === "Enter" && filteredRooms.length === 1) {
              e.preventDefault();
              handleSelect(filteredRooms[0]);
              inputRef.current?.blur();
            }
          }}
          className={`h-9 w-full rounded-xl border bg-white pl-8 pr-8 text-[12px] outline-none placeholder:text-[#9298aa] transition focus:border-[#ff6d1b] focus:ring-2 focus:ring-[#ff6d1b]/15 cursor-pointer ${
            selectedRoom
              ? "border-[#ffcfb5] bg-[#fffaf7] font-semibold text-[#20243c]"
              : "border-[#e5e6ee] text-[#20243c]"
          }`}
        />

        {selectedRoom && !isOpen ? (
          <button
            type="button"
            title="Bỏ lọc phòng"
            onClick={(e) => {
              e.stopPropagation();
              handleSelect(null);
            }}
            className="absolute right-2 flex h-5 w-5 items-center justify-center rounded-md text-[#9298aa] transition hover:bg-[#fff4ee] hover:text-[#ff6d1b]"
          >
            <X size={13} />
          </button>
        ) : (
          <ChevronDown
            size={14}
            onClick={() => {
              if (isOpen) {
                setIsOpen(false);
                setQuery("");
              } else {
                inputRef.current?.focus();
              }
            }}
            className={`absolute right-2.5 cursor-pointer text-[#9298aa] transition-transform ${
              isOpen ? "rotate-180 text-[#ff6d1b]" : ""
            }`}
          />
        )}
      </div>

      {isOpen && (
        <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 max-h-64 overflow-y-auto rounded-xl border border-[#ffcfb5]/80 bg-white p-1 shadow-xl shadow-orange-950/10">
          <button
            type="button"
            onClick={() => handleSelect(null)}
            className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[12px] transition ${
              !normalizedRoomId
                ? "bg-[#fff4ee] font-semibold text-[#ff6d1b]"
                : "text-[#3e435b] hover:bg-[#fffbf9]"
            }`}
          >
            <span>{hasSelectedArea ? "Tất cả phòng trong khu" : "Tất cả phòng"}</span>
            {!normalizedRoomId && (
              <span className="h-1.5 w-1.5 rounded-full bg-[#ff6d1b]" />
            )}
          </button>

          {filteredRooms.length === 0 ? (
            <div className="px-2.5 py-3 text-center text-[11.5px] text-[#9298aa]">
              Không tìm thấy phòng phù hợp
            </div>
          ) : hasSelectedArea ? (
            filteredRooms.map((room) => {
              const isSelected = normalizedRoomId === String(room.id);
              return (
                <button
                  key={room.id}
                  type="button"
                  onClick={() => handleSelect(room)}
                  className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-[12px] transition ${
                    isSelected
                      ? "bg-[#fff4ee] font-semibold text-[#ff6d1b]"
                      : "text-[#3e435b] hover:bg-[#fffbf9]"
                  }`}
                >
                  <span className="truncate">{room.name}</span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {room.blockName && (
                      <span className="rounded bg-[#f5f6fa] px-1.5 py-0.5 text-[10px] font-medium text-[#70778f]">
                        {room.blockName}
                      </span>
                    )}
                    {isSelected && (
                      <span className="h-1.5 w-1.5 rounded-full bg-[#ff6d1b]" />
                    )}
                  </div>
                </button>
              );
            })
          ) : (
            groupedRooms.map((group) => (
              <div key={group.areaId} className="mt-1 first:mt-0.5">
                <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#ffcfb5]/35 bg-[#fff9f5]/95 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#ff6d1b] backdrop-blur-xs">
                  <span className="truncate">{group.areaName}</span>
                  <span className="ml-2 shrink-0 text-[9.5px] font-semibold text-[#9a7b6a]">
                    {group.items.length}
                  </span>
                </div>
                <div className="py-0.5">
                  {group.items.map((room) => {
                    const isSelected = normalizedRoomId === String(room.id);
                    return (
                      <button
                        key={room.id}
                        type="button"
                        onClick={() => handleSelect(room)}
                        className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-[12px] transition ${
                          isSelected
                            ? "bg-[#fff4ee] font-semibold text-[#ff6d1b]"
                            : "text-[#3e435b] hover:bg-[#fffbf9]"
                        }`}
                      >
                        <span className="truncate">{room.name}</span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {room.blockName && (
                            <span className="rounded bg-[#f5f6fa] px-1.5 py-0.5 text-[10px] font-medium text-[#70778f]">
                              {room.blockName}
                            </span>
                          )}
                          {isSelected && (
                            <span className="h-1.5 w-1.5 rounded-full bg-[#ff6d1b]" />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
