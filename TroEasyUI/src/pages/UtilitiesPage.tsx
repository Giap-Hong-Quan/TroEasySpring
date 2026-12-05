import { useMemo, useState } from "react";
import type { ElementType } from "react";
import {
  Search,
  Zap,
  Droplets,
  CheckCircle2,
  Calculator,
  Trash2,
  Plus,
  Loader2,
} from "lucide-react";

import AreaSearchDropdown from "../components/AreaSearchDropdown.tsx";
import RoomSearchDropdown from "../components/RoomSearchDropdown.tsx";
import AreaUtilityModal from "../components/AreaUtilityModal.tsx";
import CustomSelect from "../components/CustomSelect.tsx";
import LoadingSpinner from "../components/LoadingSpinner.tsx";
import { useAreas } from "../hooks/useArea.ts";
import { useRooms } from "../hooks/useRoom.ts";
import {
  useUtilitySheet,
  useDeleteUtilityReading,
} from "../hooks/useUtility.ts";
import type { RoomResponse } from "../types/room.ts";

function formatVnd(value?: number | string | null) {
  return `${Math.round(Number(value) || 0).toLocaleString("vi-VN")} đ`;
}

function StatCard({
  icon: Icon,
  label,
  value,
  subtext,
  tone,
}: {
  icon: ElementType;
  label: string;
  value: string | number;
  subtext?: string;
  tone: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-[#ebeaf3] bg-white p-3.5 shadow-[0_2px_12px_rgba(31,33,87,0.02)]">
      <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${tone}`}>
        <Icon size={18} />
      </div>
      <div className="min-w-0">
        <p className="text-[11px] font-semibold text-[#8c92a6]">{label}</p>
        <p className="truncate text-lg font-extrabold leading-tight text-[#20243c]">
          {value}
        </p>
        {subtext && (
          <p className="mt-0.5 truncate text-[11px] text-[#9298aa]">{subtext}</p>
        )}
      </div>
    </div>
  );
}

export default function UtilitiesPage() {
  const now = useMemo(() => new Date(), []);
  const [month, setMonth] = useState(() => now.getMonth() + 1);
  const [year, setYear] = useState(() => now.getFullYear());
  const [selectedArea, setSelectedArea] = useState("");
  const [selectedRoom, setSelectedRoom] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [isInputModalOpen, setIsInputModalOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const { data: areas = [] } = useAreas();
  const { data: rooms = [] } = useRooms();

  const {
    data: sheetData,
    isLoading,
    isError,
  } = useUtilitySheet({
    areaId: selectedArea ? Number(selectedArea) : undefined,
    month,
    year,
  });

  const deleteMutation = useDeleteUtilityReading();

  const handleSelectArea = (areaId: string) => {
    setSelectedArea(areaId);
    if (areaId && selectedRoom) {
      const currentRoom = rooms.find((r) => String(r.id) === String(selectedRoom));
      if (currentRoom && String(currentRoom.areaId) !== String(areaId)) {
        setSelectedRoom("");
      }
    }
  };

  const handleSelectRoom = (roomId: string, roomObj: RoomResponse | null) => {
    setSelectedRoom(roomId);
    if (roomObj && String(selectedArea) !== String(roomObj.areaId)) {
      setSelectedArea(String(roomObj.areaId));
    }
  };

  // Tất cả phòng đang thuê (để tính tổng số phòng cần chốt trong kỳ)
  const rentingItems = useMemo(
    () =>
      (sheetData?.items ?? []).filter((item) => {
        if (item.roomStatus !== "renting") return false;
        if (selectedArea && String(item.areaId) !== String(selectedArea)) {
          return false;
        }
        return true;
      }),
    [sheetData, selectedArea]
  );

  // Chỉ hiển thị những bản ghi ĐÃ NHẬP của đúng tháng/năm đang chọn
  const recordedItems = useMemo(
    () => rentingItems.filter((item) => item.isRecorded),
    [rentingItems]
  );

  const filteredItems = useMemo(() => {
    const query = searchTerm.trim().toLocaleLowerCase("vi");
    return recordedItems.filter((item) => {
      if (selectedRoom && String(item.roomId) !== String(selectedRoom)) {
        return false;
      }
      if (!query) return true;
      const text = `${item.roomCode || ""} ${item.areaName || ""} ${item.tenantName || ""}`
        .toLocaleLowerCase("vi");
      return text.includes(query);
    });
  }, [recordedItems, searchTerm, selectedRoom]);

  const stats = useMemo(() => {
    let elecUsage = 0;
    let elecMoney = 0;
    let waterUsage = 0;
    let waterMoney = 0;

    for (const item of recordedItems) {
      elecUsage += Number(item.electricity?.usage) || 0;
      elecMoney += Number(item.electricity?.amount) || 0;
      waterUsage += Number(item.water?.usage) || 0;
      waterMoney += Number(item.water?.amount) || 0;
    }

    return {
      recordedCount: recordedItems.length,
      rentingCount: rentingItems.length,
      elecUsage,
      elecMoney,
      waterUsage,
      waterMoney,
      totalMoney: elecMoney + waterMoney,
    };
  }, [recordedItems, rentingItems]);

  const monthOptions = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => ({
        value: String(i + 1),
        label: `Tháng ${i + 1}`,
      })),
    []
  );

  const yearOptions = useMemo(
    () =>
      [2025, 2026, 2027].map((y) => ({
        value: String(y),
        label: `Năm ${y}`,
      })),
    []
  );

  const handleDelete = (readingId: number) => {
    setDeletingId(readingId);
    deleteMutation.mutate(readingId, {
      onSettled: () => setDeletingId(null),
    });
  };

  return (
    <div className="min-h-full space-y-4 text-[#20243c]">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[20px] font-extrabold tracking-[-0.5px] text-[#24283d]">
            Điện & nước
          </h1>
          <p className="mt-0.5 text-[12px] text-[#969baa]">
            Quản lý và tra cứu lịch sử chỉ số điện, nước đã chốt theo từng tháng
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <CustomSelect
            size="sm"
            value={String(month)}
            onChange={(val) => setMonth(Number(val))}
            options={monthOptions}
            className="w-[112px]"
          />
          <CustomSelect
            size="sm"
            value={String(year)}
            onChange={(val) => setYear(Number(val))}
            options={yearOptions}
            className="w-[108px]"
          />

          <button
            type="button"
            onClick={() => setIsInputModalOpen(true)}
            className="inline-flex h-9 items-center justify-center gap-1 rounded-xl bg-[#ff6d1b] px-3.5 text-[12px] font-semibold text-white shadow-xs transition hover:bg-[#e65c0e] cursor-pointer"
          >
            <Plus size={14} />
            Nhập điện nước T{month}/{year}
          </button>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          icon={CheckCircle2}
          label={`Đã chốt Tháng ${month}/${year}`}
          value={`${stats.recordedCount}/${stats.rentingCount} phòng`}
          subtext="Số phòng đang thuê đã ghi chỉ số"
          tone="bg-[#e3f8f0] text-[#159878]"
        />
        <StatCard
          icon={Zap}
          label="Tổng điện tiêu thụ"
          value={`${stats.elecUsage} kWh`}
          subtext={formatVnd(stats.elecMoney)}
          tone="bg-[#fff2de] text-[#d97706]"
        />
        <StatCard
          icon={Droplets}
          label="Tổng nước tiêu thụ"
          value={`${stats.waterUsage} m³`}
          subtext={formatVnd(stats.waterMoney)}
          tone="bg-[#e0f2fe] text-[#0284c7]"
        />
        <StatCard
          icon={Calculator}
          label="Tổng tiền điện + nước"
          value={formatVnd(stats.totalMoney)}
          subtext={`Kỳ tháng ${month}/${year}`}
          tone="bg-[#fff4ee] text-[#ff6d1b]"
        />
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-[#ebeaf3] bg-white p-2.5 shadow-[0_2px_12px_rgba(31,33,87,0.02)]">
        <div className="relative min-w-[240px] flex-1 sm:max-w-xs">
          <Search
            size={14}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#9da2b4]"
          />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Tìm mã phòng, tên khách thuê, khu vực..."
            className="h-9 w-full rounded-xl border border-[#e5e6ee] bg-[#f9f9fc] pl-9 pr-3 text-[12px] text-[#20243c] placeholder-[#9da2b4] transition focus:border-[#ff6d1b] focus:bg-white focus:outline-none"
          />
        </div>

        <AreaSearchDropdown
          areas={areas}
          selectedAreaId={selectedArea}
          onSelectArea={handleSelectArea}
          className="min-w-[180px]"
        />

        <RoomSearchDropdown
          rooms={rooms}
          areas={areas}
          selectedAreaId={selectedArea}
          selectedRoomId={selectedRoom}
          onSelectRoom={handleSelectRoom}
          className="min-w-[185px]"
        />

        <div className="ml-auto flex items-center gap-1.5 rounded-lg bg-[#fff4ee] px-2.5 py-1 text-[11px] font-semibold text-[#ff6d1b]">
          <span>Hiển thị:</span>
          <span className="font-bold">{filteredItems.length}</span>
          <span className="text-[#8c92a6]">/ {recordedItems.length}</span>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-[#ebeaf3] bg-white shadow-[0_4px_20px_rgba(31,33,87,0.03)]">
        {isLoading ? (
          <div className="flex h-64 items-center justify-center">
            <LoadingSpinner
              size="lg"
              text={`Đang tải dữ liệu điện nước Tháng ${month}/${year}...`}
            />
          </div>
        ) : isError ? (
          <div className="p-8 text-center text-xs text-[#dd5262]">
            Không thể tải dữ liệu điện nước. Vui lòng kiểm tra kết nối máy chủ!
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2.5 py-14 text-center">
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-[#fff4ee] text-[#ff6d1b]">
              <Zap size={22} />
            </div>
            <p className="text-xs font-semibold text-[#20243c]">
              Chưa có dữ liệu điện nước nào được ghi nhận trong Tháng {month}/{year}.
            </p>
            <p className="text-[11px] text-[#9298aa]">
              Khi nhập Tháng {month}/{year}, chỉ số cũ sẽ tự động lấy từ chỉ số mới của tháng trước.
            </p>
            <button
              type="button"
              onClick={() => setIsInputModalOpen(true)}
              className="mt-1 inline-flex h-8 items-center justify-center gap-1 rounded-xl border border-[#ffcfb5] bg-[#fff7f2] px-3 text-[11.5px] font-semibold text-[#ff6d1b] transition hover:bg-[#ffede2] cursor-pointer"
            >
              <Zap size={13} />
              Nhập điện nước Tháng {month}/{year}
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#eeeff6] bg-[#fafafc] text-[10.5px] font-extrabold uppercase tracking-wider text-[#8c92a6]">
                  <th className="px-4 py-3">Phòng & Khu</th>
                  <th className="px-3 py-3">Khách đại diện</th>
                  <th
                    colSpan={4}
                    className="border-l border-[#eeeff6] bg-amber-50/50 px-3 py-2 text-center text-amber-700"
                  >
                    <span className="inline-flex items-center gap-1">
                      <Zap size={12} className="text-amber-500" />
                      Điện (kWh) — Kỳ {month}/{year}
                    </span>
                  </th>
                  <th
                    colSpan={4}
                    className="border-l border-[#eeeff6] bg-sky-50/50 px-3 py-2 text-center text-sky-700"
                  >
                    <span className="inline-flex items-center gap-1">
                      <Droplets size={12} className="text-sky-500" />
                      Nước (m³) — Kỳ {month}/{year}
                    </span>
                  </th>
                  <th className="border-l border-[#eeeff6] px-4 py-3 text-right">
                    Tổng cộng
                  </th>
                </tr>
                <tr className="border-b border-[#eeeff6] bg-[#fcfcfe] text-[10.5px] font-semibold text-[#8c92a6]">
                  <th className="px-4 py-1.5">Mã phòng</th>
                  <th className="px-3 py-1.5">Người thuê</th>
                  <th className="border-l border-[#eeeff6] px-2.5 py-1.5 text-center">
                    Số cũ
                  </th>
                  <th className="px-2.5 py-1.5 text-center">Số mới</th>
                  <th className="px-2.5 py-1.5 text-center">Tiêu thụ</th>
                  <th className="px-2.5 py-1.5 text-right">Tiền điện</th>
                  <th className="border-l border-[#eeeff6] px-2.5 py-1.5 text-center">
                    Số cũ
                  </th>
                  <th className="px-2.5 py-1.5 text-center">Số mới</th>
                  <th className="px-2.5 py-1.5 text-center">Tiêu thụ</th>
                  <th className="px-2.5 py-1.5 text-right">Tiền nước</th>
                  <th className="border-l border-[#eeeff6] px-4 py-1.5 text-right">
                    Điện + Nước
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f2f3f8]">
                {filteredItems.map((item) => {
                  const isLocked = item.status === "invoiced" || item.status === "paid";
                  return (
                    <tr
                      key={item.roomId}
                      className="transition-colors hover:bg-[#fffaf7]"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <span className="inline-flex items-center rounded-lg bg-[#fff4ee] px-2 py-0.5 font-extrabold text-[#ff6d1b]">
                            {item.roomCode}
                          </span>
                          <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[9.5px] font-bold text-emerald-700">
                            T{month}/{year}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-[#9298aa]">
                          {item.areaName}
                          {item.row ? ` · ${item.row}` : ""}
                        </p>
                      </td>

                      <td className="px-3 py-3">
                        {item.tenantName ? (
                          <span className="font-semibold text-[#20243c]">
                            {item.tenantName}
                          </span>
                        ) : (
                          <span className="text-[#a0a5b8]">—</span>
                        )}
                      </td>

                      {/* Điện */}
                      <td className="border-l border-[#eeeff6] px-2.5 py-3 text-center font-semibold text-[#54596e]">
                        {item.electricity.oldIndex}
                      </td>
                      <td className="px-2.5 py-3 text-center font-extrabold text-[#20243c]">
                        {item.electricity.newIndex}
                      </td>
                      <td className="px-2.5 py-3 text-center font-bold text-amber-600">
                        {item.electricity.usage} kWh
                      </td>
                      <td className="px-2.5 py-3 text-right font-semibold text-[#20243c]">
                        {formatVnd(item.electricity.amount)}
                      </td>

                      {/* Nước */}
                      <td className="border-l border-[#eeeff6] px-2.5 py-3 text-center font-semibold text-[#54596e]">
                        {item.water.oldIndex}
                      </td>
                      <td className="px-2.5 py-3 text-center font-extrabold text-[#20243c]">
                        {item.water.newIndex}
                      </td>
                      <td className="px-2.5 py-3 text-center font-bold text-sky-600">
                        {item.water.usage} m³
                      </td>
                      <td className="px-2.5 py-3 text-right font-semibold text-[#20243c]">
                        {formatVnd(item.water.amount)}
                      </td>

                      {/* Tổng cộng */}
                      <td className="border-l border-[#eeeff6] px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <span className="text-[13px] font-extrabold text-[#ff6d1b]">
                            {formatVnd(item.totalAmount)}
                          </span>
                          {item.readingId && !isLocked && (
                            <button
                              type="button"
                              title="Xóa bản ghi này"
                              disabled={deleteMutation.isPending}
                              onClick={() => handleDelete(item.readingId!)}
                              className="grid h-7 w-7 place-items-center rounded-lg text-[#9da2b4] transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50 cursor-pointer"
                            >
                              {deletingId === item.readingId &&
                              deleteMutation.isPending ? (
                                <Loader2
                                  size={13}
                                  className="animate-spin text-rose-600"
                                />
                              ) : (
                                <Trash2 size={13} />
                              )}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal nhập / chỉnh sửa chỉ số */}
      <AreaUtilityModal
        isOpen={isInputModalOpen}
        onClose={() => setIsInputModalOpen(false)}
        areas={areas}
        defaultAreaId={selectedArea}
        defaultMonth={month}
        defaultYear={year}
      />
    </div>
  );
}
