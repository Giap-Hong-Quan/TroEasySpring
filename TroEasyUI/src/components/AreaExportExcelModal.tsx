import { useEffect, useMemo, useState } from "react";
import {
  Building2,
  CheckCircle2,
  DoorOpen,
  Download,
  FileSpreadsheet,
  Loader2,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import CustomSelect from "./CustomSelect.tsx";
import { useUtilitySheet } from "../hooks/useUtility.ts";
import { useContracts } from "../hooks/useContract.ts";
import { exportAreaRevenueExcel } from "../utils/exportAreaExcel.ts";
import type { AreaResponse } from "../types/area.ts";
import type { RoomResponse } from "../types/room.ts";

interface AreaExportExcelModalProps {
  isOpen: boolean;
  onClose: () => void;
  area: AreaResponse;
  rooms: RoomResponse[];
}

export default function AreaExportExcelModal({
  isOpen,
  onClose,
  area,
  rooms,
}: AreaExportExcelModalProps) {
  const now = new Date();
  const [scope, setScope] = useState<"area" | "room">("area");
  const [selectedRoomId, setSelectedRoomId] = useState<number | null>(null);
  const [month, setMonth] = useState<number>(now.getMonth() + 1);
  const [year, setYear] = useState<number>(now.getFullYear());
  const [isExporting, setIsExporting] = useState(false);

  const sortedRooms = useMemo(
    () =>
      rooms
        .slice()
        .sort((a, b) => a.name.localeCompare(b.name, "vi", { numeric: true })),
    [rooms]
  );

  // Đồng bộ phòng mặc định khi mở modal hoặc đổi khu
  useEffect(() => {
    if (!isOpen) return;
    if (sortedRooms.length > 0) {
      setSelectedRoomId((prev) =>
        prev && sortedRooms.some((r) => Number(r.id) === Number(prev))
          ? prev
          : Number(sortedRooms[0].id)
      );
    } else {
      setSelectedRoomId(null);
    }
  }, [isOpen, sortedRooms]);

  const {
    data: sheetData,
    isLoading: isLoadingSheet,
    isError: isSheetError,
  } = useUtilitySheet(
    { areaId: area.id, month, year },
    isOpen && Boolean(area.id)
  );

  const { data: contractsData = [], isLoading: isLoadingContracts } = useContracts(
    isOpen ? { areaId: area.id } : undefined
  );

  const monthOptions = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => ({
        value: String(i + 1),
        label: `Tháng ${i + 1}`,
      })),
    []
  );

  const yearOptions = useMemo(() => {
    const baseYears = new Set([2025, 2026, 2027, now.getFullYear()]);
    return Array.from(baseYears)
      .sort((a, b) => a - b)
      .map((y) => ({
        value: String(y),
        label: `Năm ${y}`,
      }));
  }, [now]);

  const roomOptions = useMemo(
    () =>
      sortedRooms.map((r) => ({
        value: String(r.id),
        label: r.blockName ? `${r.name} (${r.blockName})` : r.name,
      })),
    [sortedRooms]
  );

  const previewStats = useMemo(() => {
    const items = sheetData?.items ?? [];
    const scopedItems =
      scope === "room" && selectedRoomId
        ? items.filter((it) => Number(it.roomId) === Number(selectedRoomId))
        : items;
    const recordedCount = scopedItems.filter((it) => it.isRecorded).length;
    return {
      totalRows: scopedItems.length,
      recordedCount,
    };
  }, [sheetData, scope, selectedRoomId]);

  if (!isOpen) return null;

  const handleExport = async () => {
    if (!sheetData) {
      toast.error("Chưa tải được dữ liệu điện nước cho kỳ đã chọn.");
      return;
    }
    if (scope === "room" && !selectedRoomId) {
      toast.error("Vui lòng chọn phòng cần xuất.");
      return;
    }

    try {
      setIsExporting(true);
      const fileName = await exportAreaRevenueExcel({
        area,
        month,
        year,
        scope,
        selectedRoomId,
        elecUnitPrice: sheetData.elecUnitPrice ?? area.elecUnitPrice ?? 3500,
        waterUnitPrice: sheetData.waterUnitPrice ?? area.waterUnitPrice ?? 20000,
        items: sheetData.items,
        rooms: sortedRooms,
        contracts: contractsData,
      });
      toast.success(`Đã xuất file ${fileName}`);
      onClose();
    } catch (error) {
      console.error("Export Excel error:", error);
      toast.error("Xuất file Excel thất bại. Vui lòng thử lại!");
    } finally {
      setIsExporting(false);
    }
  };

  const isBusy = isLoadingSheet || isLoadingContracts || isExporting;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#181b2e]/45 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-[22px] border border-[#e7e7ef] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-[#f0f0f6] bg-gradient-to-r from-emerald-50 via-[#f7fdf9] to-white px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
              <FileSpreadsheet size={19} />
            </div>
            <div>
              <h2 className="text-[15px] font-extrabold text-[#20243c]">
                Xuất Excel doanh thu & điện nước
              </h2>
              <p className="mt-0.5 flex items-center gap-1 text-[11.5px] font-medium text-[#7c8297]">
                <Building2 size={12} className="text-emerald-600" />
                <span className="font-bold text-[#20243c]">{area.name}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#e5e6ee] bg-white text-[#6f7489] transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="space-y-4 px-5 py-4">
          {/* 1. Chọn phạm vi xuất */}
          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#3e435b]">
              Phạm vi xuất dữ liệu
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setScope("area")}
                className={`flex items-center gap-2.5 rounded-xl border p-3 text-left transition cursor-pointer ${
                  scope === "area"
                    ? "border-emerald-400 bg-emerald-50/70 ring-2 ring-emerald-500/10"
                    : "border-[#e5e6ee] bg-white hover:border-[#cfd3e3]"
                }`}
              >
                <div
                  className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${
                    scope === "area"
                      ? "bg-emerald-600 text-white"
                      : "bg-[#f3f4f8] text-[#7c8297]"
                  }`}
                >
                  <Building2 size={15} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#20243c]">Xuất theo khu</p>
                  <p className="truncate text-[10.5px] text-[#7c8297]">
                    Tất cả {sortedRooms.length} phòng
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setScope("room")}
                className={`flex items-center gap-2.5 rounded-xl border p-3 text-left transition cursor-pointer ${
                  scope === "room"
                    ? "border-emerald-400 bg-emerald-50/70 ring-2 ring-emerald-500/10"
                    : "border-[#e5e6ee] bg-white hover:border-[#cfd3e3]"
                }`}
              >
                <div
                  className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${
                    scope === "room"
                      ? "bg-emerald-600 text-white"
                      : "bg-[#f3f4f8] text-[#7c8297]"
                  }`}
                >
                  <DoorOpen size={15} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#20243c]">Xuất theo phòng</p>
                  <p className="truncate text-[10.5px] text-[#7c8297]">
                    Chọn 1 phòng cụ thể
                  </p>
                </div>
              </button>
            </div>
          </div>

          {/* Dropdown chọn phòng khi chọn Xuất theo phòng */}
          {scope === "room" && (
            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#3e435b]">
                Chọn phòng cần xuất
              </label>
              {roomOptions.length > 0 ? (
                <CustomSelect
                  size="md"
                  value={selectedRoomId ? String(selectedRoomId) : ""}
                  onChange={(val) => setSelectedRoomId(Number(val))}
                  options={roomOptions}
                  placeholder="Chọn phòng..."
                />
              ) : (
                <p className="rounded-xl border border-dashed border-[#e5e6ee] bg-[#fafafc] px-3 py-2.5 text-xs text-[#8c92a6]">
                  Khu này chưa có phòng nào.
                </p>
              )}
            </div>
          )}

          {/* 2. Chọn Tháng / Năm */}
          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#3e435b]">
              Kỳ doanh thu (Tháng / Năm)
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <CustomSelect
                size="md"
                value={String(month)}
                onChange={(val) => setMonth(Number(val))}
                options={monthOptions}
              />
              <CustomSelect
                size="md"
                value={String(year)}
                onChange={(val) => setYear(Number(val))}
                options={yearOptions}
              />
            </div>
          </div>

          {/* Thông tin xem trước */}
          <div className="rounded-xl border border-[#eceef6] bg-[#fafbfe] p-3.5 text-xs">
            {isLoadingSheet ? (
              <div className="flex items-center gap-2 text-[#6d7388]">
                <Loader2 size={14} className="animate-spin text-emerald-600" />
                <span>
                  Đang kiểm tra dữ liệu Tháng {month}/{year}...
                </span>
              </div>
            ) : isSheetError ? (
              <p className="font-medium text-rose-600">
                Không tải được dữ liệu kỳ Tháng {month}/{year}. Vui lòng kiểm tra kết nối backend!
              </p>
            ) : (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#20243c]">
                    <CheckCircle2 size={14} className="text-emerald-600" />
                    Sẵn sàng xuất {previewStats.totalRows} dòng phòng
                  </span>
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10.5px] font-bold text-emerald-700">
                    {previewStats.recordedCount}/{previewStats.totalRows} đã chốt điện nước
                  </span>
                </div>
                <p className="text-[11px] leading-relaxed text-[#7c8297]">
                  Mẫu gồm: Số phòng, Tiền phòng, Chỉ số điện (Cũ/Mới/Số dùng),
                  Tiền điện, Chỉ số nước (Cũ/Mới/Số dùng), Tiền nước, Tổng tiền
                  và cột Ghi chú. Dữ liệu chưa có sẽ được để trống.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-[#f0f0f6] bg-[#fafafc] px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            disabled={isExporting}
            className="inline-flex h-9 items-center justify-center rounded-xl border border-[#e5e6ee] bg-white px-4 text-xs font-semibold text-[#54596e] transition hover:bg-[#f4f5f9] cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="button"
            disabled={
              isBusy ||
              isSheetError ||
              previewStats.totalRows === 0 ||
              (scope === "room" && !selectedRoomId)
            }
            onClick={handleExport}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-55 cursor-pointer"
          >
            {isExporting ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                Đang tạo file...
              </>
            ) : (
              <>
                <Download size={14} />
                Xuất Excel (.xlsx)
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
