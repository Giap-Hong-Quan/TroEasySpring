import { useEffect, useMemo, useRef, useState } from "react";
import { Search, ChevronDown, Plus } from "lucide-react";

// Components & Hooks dự án TroEasy
import AreaRoomCard from "../components/AreaRoomCard.tsx";
import CreateAreaModal from "../components/CreateAreaModal.tsx";
import CreateRoomModal from "../components/CreateRoomModal.tsx";
import RoomDetailModal from "../components/RoomDetailModal.tsx";
import { useAreas } from "../hooks/useArea.ts";
import { useRooms } from "../hooks/useRoom.ts";
import type { AreaResponse } from "../types/area.ts";
import type { RoomResponse } from "../types/room.ts";

export default function RoomMap() {
  const [areaQuery, setAreaQuery] = useState("");
  const [selectedAreaId, setSelectedAreaId] = useState<number | null>(null);
  const [areaOptionsOpen, setAreaOptionsOpen] = useState(false);
  const [isCreateAreaOpen, setIsCreateAreaOpen] = useState(false);
  const [isCreateRoomOpen, setIsCreateRoomOpen] = useState(false);
  const [createRoomDefaults, setCreateRoomDefaults] = useState<{
    areaId?: number;
    blockId?: number;
  }>({});
  const [selectedRoomDetail, setSelectedRoomDetail] = useState<{
    room: RoomResponse;
    area: AreaResponse;
    blockLabel: string;
  } | null>(null);

  const areaSelectRef = useRef<HTMLDivElement>(null);

  // Đóng dropdown khi click ra ngoài
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        areaSelectRef.current &&
        !areaSelectRef.current.contains(event.target as Node)
      ) {
        setAreaOptionsOpen(false);
      }
    };
    if (areaOptionsOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [areaOptionsOpen]);

  // Lấy danh sách khu trọ từ API
  const {
    data: areasData = [],
    isLoading: isLoadingAreas,
    isError: isAreasError,
  } = useAreas();

  // Lấy danh sách tất cả phòng từ API
  const {
    data: roomsData = [],
    isLoading: isLoadingRooms,
    isError: isRoomsError,
  } = useRooms();

  const isLoading = isLoadingAreas || isLoadingRooms;
  const isError = isAreasError || isRoomsError;

  // Gom các phòng theo từng khu
  const areasWithRooms = useMemo(() => {
    return areasData.map((area: AreaResponse) => {
      const areaRooms = roomsData.filter(
        (room: RoomResponse) => Number(room.areaId) === Number(area.id)
      );
      return {
        area,
        rooms: areaRooms,
      };
    });
  }, [areasData, roomsData]);

  // Tìm kiếm khu theo từ khóa
  const matchingAreas = useMemo(() => {
    if (selectedAreaId !== null) return areasWithRooms;
    const keyword = areaQuery.trim().toLocaleLowerCase("vi");
    if (!keyword) return areasWithRooms;
    return areasWithRooms.filter(({ area }) =>
      area.name.toLocaleLowerCase("vi").includes(keyword)
    );
  }, [areasWithRooms, areaQuery, selectedAreaId]);

  // Danh sách khu hiển thị
  const filteredAreas = useMemo(() => {
    if (selectedAreaId !== null) {
      return areasWithRooms.filter(({ area }) => area.id === selectedAreaId);
    }
    return matchingAreas;
  }, [areasWithRooms, matchingAreas, selectedAreaId]);

  const handleOpenCreateModal = (areaId?: number, blockId?: number) => {
    setCreateRoomDefaults({ areaId, blockId });
    setIsCreateRoomOpen(true);
  };

  const handleSelectRoom = (room: RoomResponse, area: AreaResponse, blockLabel: string) => {
    setSelectedRoomDetail({ room, area, blockLabel });
  };

  return (
    <div className="min-h-full space-y-4 text-[#20243c]">
      {/* Page Heading & Search Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-extrabold tracking-[-0.5px] text-[#24283d]">
            Sơ đồ phòng
          </h1>
          <p className="mt-0.5 text-[12px] text-[#969baa]">
            Quản lý trạng thái và thông tin phòng theo từng khu vực & dãy trọ
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsCreateAreaOpen(true)}
          className="inline-flex h-8 items-center justify-center gap-1 rounded-[8px] bg-[#ff6d1b] px-3 text-[12px] font-semibold text-white transition-colors hover:bg-[#e65c0e] shadow-xs"
        >
          <Plus size={13} /> Thêm khu
        </button>
      </div>

      {/* Dropdown tìm kiếm & lọc nhanh theo khu */}
      <div ref={areaSelectRef} className="relative w-full max-w-[260px]">
        <Search
          size={14}
          className="pointer-events-none absolute left-2.5 top-[11px] text-[#a2a6b7]"
        />
        <input
          type="text"
          role="combobox"
          aria-label="Tìm và chọn khu vực"
          aria-expanded={areaOptionsOpen}
          aria-autocomplete="list"
          value={areaQuery}
          onFocus={() => setAreaOptionsOpen(true)}
          onClick={() => setAreaOptionsOpen(true)}
          onChange={(event) => {
            setAreaQuery(event.target.value);
            setSelectedAreaId(null);
            setAreaOptionsOpen(true);
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") setAreaOptionsOpen(false);
            if (event.key === "Enter" && matchingAreas.length === 1) {
              setSelectedAreaId(matchingAreas[0].area.id);
              setAreaQuery(matchingAreas[0].area.name);
              setAreaOptionsOpen(false);
            }
          }}
          placeholder="Tìm và lọc theo khu..."
          className="h-9 w-full rounded-[9px] border border-[#e5e6ee] bg-white pl-8 pr-8 text-[12px] outline-none placeholder:text-[#9298aa] focus:border-[#ff6d1b]"
        />
        <ChevronDown
          size={13}
          className="pointer-events-none absolute right-2.5 top-[11px] text-[#a2a6b7]"
        />
        {areaOptionsOpen && (
          <div
            role="listbox"
            className="absolute left-0 right-0 top-10 z-20 max-h-56 overflow-y-auto rounded-xl border border-[#e8e9f0] bg-white p-1 shadow-lg"
          >
            <button
              type="button"
              role="option"
              aria-selected={selectedAreaId === null}
              onClick={() => {
                setSelectedAreaId(null);
                setAreaQuery("");
                setAreaOptionsOpen(false);
              }}
              className={`w-full rounded-lg px-2.5 py-1.5 text-left text-[12px] transition-colors ${
                selectedAreaId === null
                  ? "bg-[#fff3eb] font-semibold text-[#ff6d1b]"
                  : "text-[#60667c] hover:bg-[#fafafc]"
              }`}
            >
              Tất cả các khu ({areasData.length})
            </button>
            {matchingAreas.map(({ area }) => {
              const isSelected = selectedAreaId === area.id;
              return (
                <button
                  key={area.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    setSelectedAreaId(area.id);
                    setAreaQuery(area.name);
                    setAreaOptionsOpen(false);
                  }}
                  className={`w-full rounded-lg px-2.5 py-1.5 text-left text-[12px] transition-colors ${
                    isSelected
                      ? "bg-[#fff3eb] font-semibold text-[#ff6d1b]"
                      : "text-[#3e435b] hover:bg-[#fafafc]"
                  }`}
                >
                  {area.name}
                </button>
              );
            })}
            {matchingAreas.length === 0 && (
              <p className="px-2.5 py-1.5 text-[12px] text-[#858ba0]">
                Không tìm thấy khu vực nào.
              </p>
            )}
          </div>
        )}
      </div>

      {/* Loading state */}
      {isLoading && (
        <div className="rounded-xl border border-[#e7e7ef] bg-white px-4 py-8 text-center text-xs text-[#858ba0]">
          Đang tải dữ liệu khu vực và sơ đồ phòng trọ...
        </div>
      )}

      {/* Error state */}
      {!isLoading && isError && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-5 text-center text-xs text-red-600">
          Không thể tải dữ liệu khu vực và phòng từ máy chủ. Vui lòng kiểm tra kết nối Backend!
        </div>
      )}

      {/* Danh sách các khu trọ (AreaRoomCard) */}
      {!isLoading && !isError && (
        <div className="space-y-4">
          {filteredAreas.map(({ area, rooms }) => (
            <AreaRoomCard
              key={area.id}
              area={area}
              rooms={rooms}
              onAddRoom={handleOpenCreateModal}
              onSelectRoom={handleSelectRoom}
            />
          ))}

          {filteredAreas.length === 0 && (
            <p className="rounded-xl border border-dashed border-[#dfe1eb] bg-white px-4 py-8 text-center text-xs text-[#858ba0]">
              Chưa có khu vực nào hoặc không tìm thấy khu vực phù hợp.
            </p>
          )}
        </div>
      )}

      {/* Modal Thêm khu trọ mới */}
      <CreateAreaModal
        isOpen={isCreateAreaOpen}
        onClose={() => setIsCreateAreaOpen(false)}
      />

      {/* Modal Thêm phòng mới */}
      <CreateRoomModal
        isOpen={isCreateRoomOpen}
        onClose={() => setIsCreateRoomOpen(false)}
        areas={areasData}
        defaultAreaId={createRoomDefaults.areaId}
        defaultBlockId={createRoomDefaults.blockId}
      />

      {/* Modal Xem & Chỉnh sửa chi tiết phòng */}
      <RoomDetailModal
        isOpen={Boolean(selectedRoomDetail)}
        onClose={() => setSelectedRoomDetail(null)}
        room={selectedRoomDetail?.room || null}
        area={selectedRoomDetail?.area || null}
        blockLabel={selectedRoomDetail?.blockLabel}
      />
    </div>
  );
}
