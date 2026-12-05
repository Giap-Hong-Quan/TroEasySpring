import { useMemo, useState } from "react";
import { Modal } from "antd";
import {
  Plus,
  Zap,
  Layers,
  Trash2,
  AlertTriangle,
  ReceiptText,
  FileSpreadsheet,
} from "lucide-react";

// Hooks React Query của dự án TroEasy
import { useDeleteArea } from "../hooks/useArea.ts";
import {
  useBlocksByArea,
  useDeleteBlock,
} from "../hooks/useBlock.ts";
import CreateBlockForm from "./CreateBlockForm.tsx";
import type { AreaResponse } from "../types/area.ts";
import type { RoomResponse, RoomStatus } from "../types/room.ts";

import AreaExpenseModal from "./AreaExpenseModal.tsx";
import AreaUtilityModal from "./AreaUtilityModal.tsx";
import AreaExportExcelModal from "./AreaExportExcelModal.tsx";

const ROOM_STATUS: Record<
  RoomStatus,
  { name: string; dot: string; room: string; activeBadge: string }
> = {
  vacant: {
    name: "Trống",
    dot: "bg-[#ed7780]",
    room: "border-[#f8d9dd] bg-[#fff0f0] text-[#df606d]",
    activeBadge:
      "border-[#df606d] bg-[#fff0f0] text-[#df606d] ring-2 ring-[#df606d]/15",
  },
  renting: {
    name: "Đang thuê",
    dot: "bg-[#27b093]",
    room: "border-[#b8e7d9] bg-[#e4f8f0] text-[#168e70]",
    activeBadge:
      "border-[#168e70] bg-[#e4f8f0] text-[#168e70] ring-2 ring-[#168e70]/15",
  },
  deposit: {
    name: "Đã cọc",
    dot: "bg-[#8173ed]",
    room: "border-[#dad4ff] bg-[#efedff] text-[#6d5ed4]",
    activeBadge:
      "border-[#6d5ed4] bg-[#efedff] text-[#6d5ed4] ring-2 ring-[#6d5ed4]/15",
  },
  repair: {
    name: "Đang sửa",
    dot: "bg-[#e5ac52]",
    room: "border-[#f6dfbd] bg-[#fff3e4] text-[#bb833c]",
    activeBadge:
      "border-[#bb833c] bg-[#fff3e4] text-[#bb833c] ring-2 ring-[#bb833c]/15",
  },
  stop: {
    name: "Tạm ngưng",
    dot: "bg-[#aab0bd]",
    room: "border-[#e3e5ed] bg-[#f2f3f6] text-[#999eac]",
    activeBadge:
      "border-[#7d8496] bg-[#f2f3f6] text-[#5e6475] ring-2 ring-[#999eac]/20",
  },
};

const statusItems = Object.entries(ROOM_STATUS) as [
  RoomStatus,
  (typeof ROOM_STATUS)[RoomStatus],
][];

interface AreaRoomCardProps {
  area: AreaResponse;
  rooms?: RoomResponse[];
  onAddRoom?: (areaId: number, blockId?: number) => void;
  onSelectRoom?: (
    room: RoomResponse,
    currentArea: AreaResponse,
    blockLabel: string
  ) => void;
}

interface BlockPendingDelete {
  id: number;
  label: string;
  totalRoomsCount: number;
}

export default function AreaRoomCard({
  area,
  rooms = [],
  onAddRoom,
  onSelectRoom,
}: AreaRoomCardProps) {
  // Lấy danh sách dãy thực tế của khu này từ API
  const { data: blocks = [] } = useBlocksByArea(area.id);

  // Mutations
  const deleteBlockMutation = useDeleteBlock();
  const deleteAreaMutation = useDeleteArea();

  const [selectedStatus, setSelectedStatus] = useState<string>("");
  const [isCreatingBlock, setIsCreatingBlock] = useState(false);

  const [blockPendingDelete, setBlockPendingDelete] =
    useState<BlockPendingDelete | null>(null);
  const [isConfirmDeleteAreaOpen, setIsConfirmDeleteAreaOpen] = useState(false);

  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [isUtilityModalOpen, setIsUtilityModalOpen] = useState(false);
  const [isExportExcelOpen, setIsExportExcelOpen] = useState(false);

  // Thống kê số lượng phòng theo từng trạng thái
  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const [key] of statusItems) counts[key] = 0;
    for (const room of rooms) {
      if (counts[room.status] !== undefined) {
        counts[room.status] += 1;
      }
    }
    return counts;
  }, [rooms]);

  // Lọc phòng theo trạng thái đang chọn
  const filteredRooms = useMemo(() => {
    if (!selectedStatus) return rooms;
    return rooms.filter((room) => room.status === selectedStatus);
  }, [rooms, selectedStatus]);

  // Gom nhóm phòng theo từng dãy (Block)
  const blockGroups = useMemo(() => {
    const map = new Map<
      string | number,
      {
        id: number;
        label: string;
        rooms: RoomResponse[];
        totalRoomsCount: number;
      }
    >();

    // Đếm tổng số phòng mỗi dãy trước khi lọc
    const totalRoomsByBlockId = new Map<number, number>();
    for (const room of rooms) {
      if (room.blockId) {
        totalRoomsByBlockId.set(
          room.blockId,
          (totalRoomsByBlockId.get(room.blockId) || 0) + 1
        );
      }
    }

    // Khởi tạo các nhóm dãy từ danh sách blocks của khu
    for (const block of blocks) {
      map.set(block.id, {
        id: block.id,
        label: block.name,
        rooms: [],
        totalRoomsCount: totalRoomsByBlockId.get(block.id) || 0,
      });
    }

    // Đưa các phòng đã lọc trạng thái vào nhóm dãy tương ứng
    for (const room of filteredRooms) {
      if (room.blockId && map.has(room.blockId)) {
        map.get(room.blockId)!.rooms.push(room);
      } else {
        const fallbackLabel = room.blockName || "Chưa phân dãy";
        if (!map.has(fallbackLabel)) {
          map.set(fallbackLabel, {
            id: room.blockId || 0,
            label: fallbackLabel,
            rooms: [],
            totalRoomsCount: 0,
          });
        }
        map.get(fallbackLabel)!.rooms.push(room);
      }
    }

    return Array.from(map.values()).sort((a, b) =>
      a.label.localeCompare(b.label, "vi", { numeric: true })
    );
  }, [blocks, rooms, filteredRooms]);

  const handleToggleStatus = (statusKey: string) => {
    setSelectedStatus((prev) => (prev === statusKey ? "" : statusKey));
  };

  return (
    <section className="overflow-hidden rounded-[14px] border border-[#e7e7ef] bg-white p-3.5 sm:p-4 shadow-xs">
      {/* Header khu vực */}
      <div className="mb-3.5 flex flex-col gap-2.5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <h2 className="text-[15px] font-bold text-[#20243c]">{area.name}</h2>
          <p className="mt-0.5 break-words text-[11.5px] leading-4 text-[#9298aa]">
            {area.address}
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                area.isActive !== false
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  area.isActive !== false ? "bg-emerald-500" : "bg-slate-400"
                }`}
              />
              {area.isActive !== false ? "Đang hoạt động" : "Ngừng hoạt động"}
            </span>
            <span className="text-[11px] text-[#9298aa]">
              {statusCounts.renting ?? 0}/{rooms.length} phòng đang thuê
            </span>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex flex-wrap items-center gap-1.5 sm:shrink-0">
          <button
            type="button"
            onClick={() => setIsExpenseModalOpen(true)}
            className="inline-flex h-8 items-center justify-center gap-1 rounded-[8px] border border-[#e5e6ef] bg-white px-2.5 text-[11.5px] font-semibold text-[#474c66] transition-colors hover:border-[#ffcfb5] hover:bg-[#fff7f2] hover:text-[#ff6d1b] cursor-pointer"
          >
            <ReceiptText size={12} className="text-[#ff6d1b]" /> Khoản chi
          </button>
          <button
            type="button"
            onClick={() => setIsUtilityModalOpen(true)}
            className="inline-flex h-8 items-center justify-center gap-1 rounded-[8px] border border-[#e5e6ef] bg-white px-2.5 text-[11.5px] font-semibold text-[#474c66] transition-colors hover:border-[#ffcfb5] hover:bg-[#fff7f2] hover:text-[#ff6d1b] cursor-pointer"
          >
            <Zap size={12} className="text-[#ff6d1b]" /> Nhập điện nước
          </button>
          <button
            type="button"
            onClick={() => setIsExportExcelOpen(true)}
            className="inline-flex h-8 items-center justify-center gap-1 rounded-[8px] border border-emerald-200 bg-emerald-50/70 px-2.5 text-[11.5px] font-semibold text-emerald-700 transition-colors hover:border-emerald-300 hover:bg-emerald-100/80 cursor-pointer"
          >
            <FileSpreadsheet size={12} className="text-emerald-600" /> Xuất Excel
          </button>

          <button
            type="button"
            onClick={() => setIsCreatingBlock((prev) => !prev)}
            className="inline-flex h-8 items-center justify-center gap-1 rounded-[8px] border border-[#ffcfb5] bg-[#fff7f2] px-2.5 text-[11.5px] font-semibold text-[#ff6d1b] transition-colors hover:bg-[#ffede2]"
          >
            <Layers size={12} /> Tạo dãy
          </button>

          <button
            type="button"
            onClick={() => onAddRoom?.(area.id)}
            className="inline-flex h-8 items-center justify-center gap-1 rounded-[8px] bg-[#ff6d1b] px-2.5 text-[11.5px] font-semibold text-white transition-colors hover:bg-[#e65c0e]"
          >
            <Plus size={12} /> Thêm phòng
          </button>

          <button
            type="button"
            onClick={() => setIsConfirmDeleteAreaOpen(true)}
            className="inline-flex h-8 items-center justify-center gap-1 rounded-[8px] border border-[#ffd0d6] bg-[#fff5f6] px-2.5 text-[11.5px] font-semibold text-[#dd5262] transition-colors hover:bg-[#ffebee] hover:border-[#fca5af]"
            title={`Xóa khu trọ ${area.name}`}
          >
            <Trash2 size={12} /> Xóa khu
          </button>
        </div>
      </div>

      {/* Form tạo dãy inline được tách riêng ra component CreateBlockForm */}
      {isCreatingBlock && (
        <CreateBlockForm
          areaId={area.id}
          areaName={area.name}
          defaultIndex={(blocks?.length || 0) + 1}
          onClose={() => setIsCreatingBlock(false)}
        />
      )}

      {/* Bộ lọc trạng thái phòng */}
      <div className="mb-3.5 flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          aria-pressed={!selectedStatus}
          onClick={() => setSelectedStatus("")}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2 py-1 text-[10.5px] transition-all ${
            !selectedStatus
              ? "border-[#ff6d1b] bg-[#fff4ee] font-semibold text-[#ff6d1b] ring-2 ring-[#ff6d1b]/15"
              : "border-[#ececf2] bg-[#fafaff] text-[#70778d] hover:border-[#dcdce8] hover:bg-[#f3f3fb]"
          }`}
        >
          <span>Tất cả</span>
          <span
            className={`font-bold ${
              !selectedStatus ? "text-current" : "text-[#3e435b]"
            }`}
          >
            {rooms.length}
          </span>
        </button>

        {statusItems.map(([key, item]) => {
          const isActive = selectedStatus === key;
          return (
            <button
              key={key}
              type="button"
              aria-pressed={isActive}
              onClick={() => handleToggleStatus(key)}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2 py-1 text-[10.5px] transition-all ${
                isActive
                  ? item.activeBadge
                  : "border-[#ececf2] bg-[#fafaff] text-[#70778d] hover:border-[#dcdce8] hover:bg-[#f3f3fb]"
              }`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${item.dot}`} />
              <span className={isActive ? "font-semibold" : ""}>
                {item.name}
              </span>
              <span
                className={`font-bold ${
                  isActive ? "text-current" : "text-[#3e435b]"
                }`}
              >
                {statusCounts[key] ?? 0}
              </span>
            </button>
          );
        })}
      </div>

      {/* Danh sách phòng theo từng dãy */}
      {blockGroups.length > 0 ? (
        <div className="space-y-3">
          {blockGroups.map((group) => (
            <div key={group.label}>
              <div className="mb-1.5 flex items-center gap-1.5">
                <span className="text-[10px] font-bold uppercase tracking-[0.8px] text-[#9da2b4]">
                  {group.label}
                </span>
                {group.id > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={() => onAddRoom?.(area.id, group.id)}
                      className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-semibold text-[#ff6d1b] transition-colors hover:bg-[#fff4ee]"
                    >
                      <Plus size={10} /> Thêm phòng
                    </button>
                    <button
                      type="button"
                      title={`Xóa ${group.label}`}
                      onClick={() => {
                        setBlockPendingDelete({
                          id: group.id,
                          label: group.label,
                          totalRoomsCount: group.totalRoomsCount,
                        });
                      }}
                      className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-medium text-[#9fa4b8] transition-colors hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 size={10} /> Xóa dãy
                    </button>
                  </>
                )}
              </div>

              {group.rooms.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {group.rooms.map((room) => {
                    const statusCfg =
                      ROOM_STATUS[room.status] || ROOM_STATUS.vacant;
                    const displayName = room.name || `P.${room.id}`;
                    return (
                      <button
                        key={room.id}
                        type="button"
                        onClick={() => onSelectRoom?.(room, area, group.label)}
                        title={`Phòng ${displayName} · ${statusCfg.name}`}
                        className={`flex h-[48px] w-[60px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-[10px] border text-[11.5px] font-bold transition-all hover:scale-[1.03] hover:brightness-[0.97] ${statusCfg.room}`}
                      >
                        <span className="truncate max-w-[54px]">{displayName}</span>
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${statusCfg.dot}`}
                        />
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-[11px] italic text-[#a2a7b8]">
                  Chưa có phòng trong {group.label}.
                </p>
              )}
            </div>
          ))}
        </div>
      ) : (
        <p className="rounded-lg border border-dashed border-[#dfe1eb] bg-[#fafaff] px-3 py-4 text-center text-[11.5px] text-[#858ba0]">
          {selectedStatus
            ? `Không có phòng nào ở trạng thái "${ROOM_STATUS[selectedStatus as RoomStatus]?.name}" trong khu vực này.`
            : "Chưa có dãy hoặc phòng nào trong khu vực này."}
        </p>
      )}

      {/* Modal xác nhận xóa dãy */}
      <Modal
        open={Boolean(blockPendingDelete)}
        onCancel={() => {
          if (!deleteBlockMutation.isPending) {
            setBlockPendingDelete(null);
          }
        }}
        footer={null}
        closable={false}
        centered
        width={400}
        destroyOnHidden
      >
        <div className="p-2 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 ring-8 ring-rose-50/50">
            <AlertTriangle size={24} />
          </div>

          <h3 className="mt-3.5 text-base font-extrabold text-[#20243c]">
            Xóa {blockPendingDelete?.label} thuộc &quot;{area.name}&quot;?
          </h3>

          <p className="mt-1.5 text-xs leading-relaxed text-[#7d8398]">
            {(blockPendingDelete?.totalRoomsCount || 0) > 0 ? (
              <>
                Toàn bộ{" "}
                <span className="font-bold text-[#20243c]">
                  {blockPendingDelete?.totalRoomsCount} phòng
                </span>{" "}
                thuộc dãy này sẽ bị xóa khỏi hệ thống.
              </>
            ) : (
              <>Dãy này sẽ bị xóa khỏi khu {area.name}.</>
            )}
          </p>

          <div className="mt-5 flex gap-2">
            <button
              type="button"
              disabled={deleteBlockMutation.isPending}
              onClick={() => setBlockPendingDelete(null)}
              className="inline-flex h-8 flex-1 items-center justify-center rounded-[8px] border border-[#e5e6ee] bg-white text-[11.5px] font-semibold text-[#54596e] hover:bg-[#f6f7fb] disabled:opacity-50"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={deleteBlockMutation.isPending}
              onClick={() => {
                if (blockPendingDelete) {
                  deleteBlockMutation.mutate(blockPendingDelete.id, {
                    onSuccess: () => setBlockPendingDelete(null),
                  });
                }
              }}
              className="inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-[8px] bg-rose-600 text-[11.5px] font-semibold text-white shadow-sm hover:bg-rose-700 disabled:opacity-50"
            >
              <Trash2 size={13} />
              {deleteBlockMutation.isPending ? "Đang xóa..." : "Xác nhận xóa"}
            </button>
          </div>
        </div>
      </Modal>

      {/* Modal xác nhận xóa khu */}
      <Modal
        open={isConfirmDeleteAreaOpen}
        onCancel={() => {
          if (!deleteAreaMutation.isPending) {
            setIsConfirmDeleteAreaOpen(false);
          }
        }}
        footer={null}
        closable={false}
        centered
        width={400}
        destroyOnHidden
      >
        <div className="p-2 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 ring-8 ring-rose-50/50">
            <AlertTriangle size={24} />
          </div>

          <h3 className="mt-3.5 text-base font-extrabold text-[#20243c]">
            Xóa khu trọ &quot;{area.name}&quot;?
          </h3>

          <p className="mt-1.5 text-xs leading-relaxed text-[#7d8398]">
            Hành động này sẽ xóa vĩnh viễn khu trọ cùng các dãy và phòng thuộc
            khu này.
          </p>

          <div className="mt-5 flex gap-2">
            <button
              type="button"
              disabled={deleteAreaMutation.isPending}
              onClick={() => setIsConfirmDeleteAreaOpen(false)}
              className="inline-flex h-8 flex-1 items-center justify-center rounded-[8px] border border-[#e5e6ee] bg-white text-[11.5px] font-semibold text-[#54596e] hover:bg-[#f6f7fb] disabled:opacity-50"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={deleteAreaMutation.isPending}
              onClick={() => {
                deleteAreaMutation.mutate(area.id, {
                  onSuccess: () => setIsConfirmDeleteAreaOpen(false),
                });
              }}
              className="inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-[8px] bg-rose-600 text-[11.5px] font-semibold text-white shadow-sm hover:bg-rose-700 disabled:opacity-50"
            >
              <Trash2 size={13} />
              {deleteAreaMutation.isPending ? "Đang xóa..." : "Xác nhận xóa"}
            </button>
          </div>
        </div>
      </Modal>

      <AreaExpenseModal
        isOpen={isExpenseModalOpen}
        onClose={() => setIsExpenseModalOpen(false)}
        area={area}
      />

      <AreaUtilityModal
        isOpen={isUtilityModalOpen}
        onClose={() => setIsUtilityModalOpen(false)}
        area={area}
      />

      <AreaExportExcelModal
        isOpen={isExportExcelOpen}
        onClose={() => setIsExportExcelOpen(false)}
        area={area}
        rooms={rooms}
      />
    </section>
  );
}
