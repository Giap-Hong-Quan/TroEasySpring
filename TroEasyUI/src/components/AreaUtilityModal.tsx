import { useEffect, useMemo, useRef, useState } from "react";
import {
  X,
  Zap,
  Droplets,
  Check,
  Loader2,
  Trash2,
  Building2,
  TriangleAlert,
} from "lucide-react";
import toast from "react-hot-toast";

import AreaSearchDropdown from "./AreaSearchDropdown.tsx";
import CustomSelect from "./CustomSelect.tsx";
import LoadingSpinner from "./LoadingSpinner.tsx";
import {
  useUtilitySheet,
  useBulkSaveUtilityReadings,
  useDeleteUtilityReading,
} from "../hooks/useUtility.ts";
import type { AreaResponse } from "../types/area.ts";
import type {
  UtilityBulkItemRequest,
  UtilitySheetItemResponse,
} from "../types/utility.ts";

function formatVnd(value?: number | string | null) {
  return `${Math.round(Number(value) || 0).toLocaleString("vi-VN")} đ`;
}

interface RowDraft {
  elecOld: string;
  elecNew: string;
  elecPrice: string;
  waterOld: string;
  waterNew: string;
  waterPrice: string;
}

export interface AreaUtilityModalProps {
  isOpen: boolean;
  onClose: () => void;
  area?: AreaResponse | null;
  areas?: AreaResponse[];
  defaultAreaId?: string;
  defaultMonth?: number;
  defaultYear?: number;
}

export default function AreaUtilityModal({
  isOpen,
  onClose,
  area = null,
  areas = [],
  defaultAreaId = "",
  defaultMonth,
  defaultYear,
}: AreaUtilityModalProps) {
  const now = useMemo(() => new Date(), []);
  const [month, setMonth] = useState(() => defaultMonth || now.getMonth() + 1);
  const [year, setYear] = useState(() => defaultYear || now.getFullYear());
  const [selectedAreaId, setSelectedAreaId] = useState(
    () => (area?.id ? String(area.id) : defaultAreaId || "")
  );
  const [filterStatus, setFilterStatus] = useState<"" | "recorded" | "unrecorded">("");
  const [drafts, setDrafts] = useState<Record<number, RowDraft>>({});
  const [errorMessage, setErrorMessage] = useState("");
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Khóa cứng khu nếu mở từ AreaRoomCard, ngược lại dùng bộ lọc trong modal
  const activeAreaId = area?.id ? String(area.id) : selectedAreaId;

  const activeAreaName = useMemo(() => {
    if (area?.name) return area.name;
    if (!activeAreaId) return "Tất cả khu";
    const found = areas.find((a) => String(a.id) === String(activeAreaId));
    return found?.name || "Tất cả khu";
  }, [area, areas, activeAreaId]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
    };
    if (isOpen) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleKeyDown);
      if (defaultMonth) setMonth(defaultMonth);
      if (defaultYear) setYear(defaultYear);
      setSelectedAreaId(area?.id ? String(area.id) : defaultAreaId || "");
      setFilterStatus("");
      setDrafts({});
      setErrorMessage("");
    }
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, area?.id, defaultAreaId, defaultMonth, defaultYear]);

  useEffect(() => {
    setDrafts({});
    setErrorMessage("");
  }, [activeAreaId, month, year]);

  const { data: sheetData, isLoading } = useUtilitySheet(
    {
      areaId: activeAreaId ? Number(activeAreaId) : undefined,
      month,
      year,
    },
    Boolean(isOpen)
  );

  const saveMutation = useBulkSaveUtilityReadings();
  const deleteMutation = useDeleteUtilityReading();

  const items = useMemo(
    () =>
      (sheetData?.items ?? []).filter((item) => {
        if (item.roomStatus !== "renting") return false;
        if (activeAreaId && String(item.areaId) !== String(activeAreaId)) {
          return false;
        }
        return true;
      }),
    [sheetData, activeAreaId]
  );

  const filteredItems = useMemo(() => {
    if (filterStatus === "recorded") return items.filter((item) => item.isRecorded);
    if (filterStatus === "unrecorded") return items.filter((item) => !item.isRecorded);
    return items;
  }, [items, filterStatus]);

  const getRowValues = (item: UtilitySheetItemResponse): RowDraft => {
    const d = drafts[item.roomId];
    return {
      elecOld: d?.elecOld !== undefined ? d.elecOld : String(item.electricity.oldIndex ?? 0),
      elecNew:
        d?.elecNew !== undefined
          ? d.elecNew
          : item.isRecorded && item.electricity.newIndex !== null && item.electricity.newIndex !== undefined
            ? String(item.electricity.newIndex)
            : "",
      elecPrice: d?.elecPrice !== undefined ? d.elecPrice : String(item.electricity.unitPrice ?? 3500),
      waterOld: d?.waterOld !== undefined ? d.waterOld : String(item.water.oldIndex ?? 0),
      waterNew:
        d?.waterNew !== undefined
          ? d.waterNew
          : item.isRecorded && item.water.newIndex !== null && item.water.newIndex !== undefined
            ? String(item.water.newIndex)
            : "",
      waterPrice: d?.waterPrice !== undefined ? d.waterPrice : String(item.water.unitPrice ?? 20000),
    };
  };

  const handleFieldChange = (
    item: UtilitySheetItemResponse,
    field: keyof RowDraft,
    value: string
  ) => {
    setDrafts((prev) => {
      const current = getRowValues(item);
      return {
        ...prev,
        [item.roomId]: {
          ...current,
          [field]: value,
        },
      };
    });
  };

  const summary = useMemo(() => {
    let totalElecUsage = 0;
    let totalElecAmount = 0;
    let totalWaterUsage = 0;
    let totalWaterAmount = 0;

    for (const item of filteredItems) {
      const v = getRowValues(item);
      const eOld = Number(v.elecOld) || 0;
      const eNew = v.elecNew !== "" ? Number(v.elecNew) : null;
      const wOld = Number(v.waterOld) || 0;
      const wNew = v.waterNew !== "" ? Number(v.waterNew) : null;

      if (eNew !== null && eNew >= eOld) {
        const usage = eNew - eOld;
        totalElecUsage += usage;
        totalElecAmount += usage * (Number(v.elecPrice) || 0);
      }
      if (wNew !== null && wNew >= wOld) {
        const usage = wNew - wOld;
        totalWaterUsage += usage;
        totalWaterAmount += usage * (Number(v.waterPrice) || 0);
      }
    }

    return {
      totalElecUsage,
      totalElecAmount,
      totalWaterUsage,
      totalWaterAmount,
      totalAmount: totalElecAmount + totalWaterAmount,
    };
  }, [filteredItems, drafts]);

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

  if (!isOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");

    const readingsToSave: UtilityBulkItemRequest[] = [];
    for (const item of filteredItems) {
      const v = getRowValues(item);
      const hasChanged = Boolean(drafts[item.roomId]);
      const hasBothNew = v.elecNew !== "" && v.waterNew !== "";

      if (!hasBothNew) {
        if (hasChanged && (v.elecNew !== "" || v.waterNew !== "")) {
          setErrorMessage(
            `Phòng ${item.roomCode}: Vui lòng nhập đủ cả chỉ số điện mới và nước mới.`
          );
          return;
        }
        continue;
      }

      const eOld = Number(v.elecOld) || 0;
      const eNew = Number(v.elecNew);
      const wOld = Number(v.waterOld) || 0;
      const wNew = Number(v.waterNew);

      if (eNew < eOld) {
        setErrorMessage(
          `Phòng ${item.roomCode}: Chỉ số điện mới (${eNew}) không được nhỏ hơn số cũ (${eOld}).`
        );
        return;
      }
      if (wNew < wOld) {
        setErrorMessage(
          `Phòng ${item.roomCode}: Chỉ số nước mới (${wNew}) không được nhỏ hơn số cũ (${wOld}).`
        );
        return;
      }

      if (hasChanged || !item.isRecorded) {
        readingsToSave.push({
          roomId: item.roomId,
          electricity: {
            oldIndex: eOld,
            newIndex: eNew,
            unitPrice: Number(v.elecPrice) || 0,
          },
          water: {
            oldIndex: wOld,
            newIndex: wNew,
            unitPrice: Number(v.waterPrice) || 0,
          },
        });
      }
    }

    if (readingsToSave.length === 0) {
      toast("Chưa có chỉ số mới hoặc thay đổi nào để lưu.");
      return;
    }

    saveMutation.mutate(
      {
        month,
        year,
        readings: readingsToSave,
      },
      {
        onSuccess: () => {
          setDrafts({});
          setErrorMessage("");
          onClose();
        },
        onError: (err: any) => {
          const msg =
            err?.response?.data?.message ||
            err?.message ||
            "Lưu chỉ số điện nước thất bại. Vui lòng kiểm tra lại.";
          setErrorMessage(msg);
        },
      }
    );
  };

  const handleDeleteRow = (readingId: number) => {
    setDeletingId(readingId);
    deleteMutation.mutate(readingId, {
      onSettled: () => setDeletingId(null),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#181b2e]/45 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-[24px] border border-[#e7e7ef] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header gradient cam chuẩn TroEasy */}
        <div className="flex shrink-0 items-center justify-between border-b border-[#f0f0f6] bg-gradient-to-r from-[#fff5ef] via-[#fffaf7] to-white px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#ff6d1b] text-white shadow-xs">
              <Zap size={19} />
            </div>
            <div>
              <h2 className="text-[16px] font-extrabold text-[#20243c]">
                Nhập chỉ số điện nước
              </h2>
              <p className="mt-0.5 flex items-center gap-1.5 text-[11.5px] font-medium text-[#7c8297]">
                <Building2 size={12} className="text-[#ff6d1b]" />
                <span className="font-bold text-[#20243c]">{activeAreaName}</span>
                <span>·</span>
                <span>Số cũ tự động lấy từ số mới kỳ trước</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#e5e6ee] bg-white text-[#6f7489] transition hover:border-[#ffcfb5] hover:bg-[#fff4ee] hover:text-[#ff6d1b] cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSave} className="flex flex-1 flex-col overflow-hidden">
          {/* Thanh chọn Kỳ chốt, Khu vực & Bộ lọc */}
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[#f0f0f6] bg-[#fafafc] px-6 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-[#3e435b]">Kỳ chốt:</span>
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

              {!area && areas.length > 0 && (
                <AreaSearchDropdown
                  areas={areas}
                  selectedAreaId={selectedAreaId}
                  onSelectArea={(aId) => setSelectedAreaId(aId)}
                  className="w-[200px]"
                />
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {[
                { value: "" as const, label: `Tất cả (${items.length})` },
                {
                  value: "unrecorded" as const,
                  label: `Chưa chốt (${items.filter((i) => !i.isRecorded).length})`,
                },
                {
                  value: "recorded" as const,
                  label: `Đã chốt (${items.filter((i) => i.isRecorded).length})`,
                },
              ].map((tab) => {
                const active = filterStatus === tab.value;
                return (
                  <button
                    key={tab.value || "all"}
                    type="button"
                    onClick={() => setFilterStatus(tab.value)}
                    className={`h-8 rounded-lg border px-2.5 text-[11.5px] font-semibold transition-colors cursor-pointer ${
                      active
                        ? "border-[#ffcfb5] bg-[#fff4ee] text-[#ff6d1b]"
                        : "border-[#e5e6ee] bg-white text-[#66697c] hover:border-[#ffcfb5]"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Nội dung bảng nhập */}
          <div className="flex-1 overflow-y-auto px-6 py-4">
            {errorMessage && (
              <div className="mb-3 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                <TriangleAlert size={14} className="shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {isLoading ? (
              <div className="py-12">
                <LoadingSpinner size="lg" text="Đang tải bảng chỉ số điện nước..." />
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#dfe1eb] bg-[#fcfcfe] py-10 text-center text-xs text-[#8c92a6]">
                Không có phòng đang thuê nào trong danh sách này.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-[#e5e6ee]">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#eeeff6] bg-[#fafafd] text-[11px] font-bold text-[#54596e]">
                      <th className="px-3.5 py-2.5">Phòng / Khách</th>
                      <th
                        colSpan={3}
                        className="border-l border-[#eeeff6] bg-amber-50/60 px-3 py-2 text-center text-amber-700"
                      >
                        <span className="inline-flex items-center gap-1">
                          <Zap size={12} className="text-amber-500" />
                          Điện (kWh)
                        </span>
                      </th>
                      <th
                        colSpan={3}
                        className="border-l border-[#eeeff6] bg-sky-50/60 px-3 py-2 text-center text-sky-700"
                      >
                        <span className="inline-flex items-center gap-1">
                          <Droplets size={12} className="text-sky-500" />
                          Nước (m³)
                        </span>
                      </th>
                      <th className="border-l border-[#eeeff6] px-3.5 py-2.5 text-right">
                        Thành tiền
                      </th>
                    </tr>
                    <tr className="border-b border-[#eeeff6] bg-[#fcfcfe] text-[10.5px] font-semibold text-[#8c92a6]">
                      <th className="px-3.5 py-1.5">Mã phòng</th>
                      <th className="w-24 border-l border-[#eeeff6] px-2 py-1.5 text-center">
                        Số cũ
                      </th>
                      <th className="w-28 px-2 py-1.5 text-center">Số mới (T{month})</th>
                      <th className="w-24 px-2 py-1.5 text-center">Tiêu thụ</th>
                      <th className="w-24 border-l border-[#eeeff6] px-2 py-1.5 text-center">
                        Số cũ
                      </th>
                      <th className="w-28 px-2 py-1.5 text-center">Số mới (T{month})</th>
                      <th className="w-24 px-2 py-1.5 text-center">Tiêu thụ</th>
                      <th className="w-32 border-l border-[#eeeff6] px-3.5 py-1.5 text-right">
                        Điện + Nước
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f0f1f7]">
                    {filteredItems.map((item) => {
                      const v = getRowValues(item);
                      const eOld = Number(v.elecOld) || 0;
                      const eNew = v.elecNew !== "" ? Number(v.elecNew) : null;
                      const eInvalid = eNew !== null && eNew < eOld;
                      const eUsage = eNew !== null && !eInvalid ? eNew - eOld : 0;
                      const eAmount = eUsage * (Number(v.elecPrice) || 0);

                      const wOld = Number(v.waterOld) || 0;
                      const wNew = v.waterNew !== "" ? Number(v.waterNew) : null;
                      const wInvalid = wNew !== null && wNew < wOld;
                      const wUsage = wNew !== null && !wInvalid ? wNew - wOld : 0;
                      const wAmount = wUsage * (Number(v.waterPrice) || 0);

                      const rowTotal = eAmount + wAmount;
                      const hasPrev = Boolean(item.prevPeriod);
                      const isLocked = item.status === "invoiced" || item.status === "paid";

                      return (
                        <tr
                          key={item.roomId}
                          className="transition-colors hover:bg-[#fffaf7]"
                        >
                          {/* Phòng & Khách */}
                          <td className="px-3.5 py-2.5">
                            <div className="flex items-center gap-1.5">
                              <span className="font-extrabold text-[#20243c]">
                                {item.roomCode}
                              </span>
                              {item.isRecorded ? (
                                <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[9.5px] font-bold text-emerald-700">
                                  Đã chốt T{month}
                                </span>
                              ) : (
                                <span className="rounded bg-[#fff4ee] px-1.5 py-0.5 text-[9.5px] font-bold text-[#ff6d1b]">
                                  Chưa chốt
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 truncate text-[11px] text-[#8c92a6]">
                              {!area && item.areaName ? `${item.areaName} · ` : ""}
                              {item.tenantName || "Chưa có người đại diện"}
                            </p>
                          </td>

                          {/* Điện: Số cũ */}
                          <td className="border-l border-[#eeeff6] px-2 py-2 text-center">
                            <input
                              type="number"
                              min={0}
                              readOnly={hasPrev || isLocked}
                              title={
                                hasPrev
                                  ? `Tự động lấy từ số mới Tháng ${item.prevPeriod!.month}/${item.prevPeriod!.year}`
                                  : "Nhập chỉ số cũ ban đầu"
                              }
                              value={v.elecOld}
                              onChange={(e) =>
                                handleFieldChange(item, "elecOld", e.target.value)
                              }
                              className={`h-8 w-20 rounded-lg border border-[#e5e6ee] px-2 text-center text-xs font-semibold outline-none ${
                                hasPrev || isLocked
                                  ? "cursor-not-allowed bg-[#f2f3f8] text-[#6d7388]"
                                  : "bg-[#f8f9fc] text-[#54596e] focus:border-[#ff6d1b] focus:bg-white"
                              }`}
                            />
                            {hasPrev && (
                              <p className="mt-0.5 text-[9.5px] text-[#9298aa]">
                                Từ T{item.prevPeriod!.month}
                              </p>
                            )}
                          </td>

                          {/* Điện: Số mới */}
                          <td className="px-2 py-2 text-center">
                            <input
                              type="number"
                              min={0}
                              readOnly={isLocked}
                              placeholder="Nhập mới..."
                              value={v.elecNew}
                              onChange={(e) =>
                                handleFieldChange(item, "elecNew", e.target.value)
                              }
                              className={`h-8 w-24 rounded-lg border px-2 text-center text-xs font-bold outline-none placeholder:font-normal placeholder:text-[#b4b9c9] transition ${
                                eInvalid
                                  ? "border-rose-400 bg-rose-50 text-rose-600"
                                  : v.elecNew !== ""
                                    ? "border-[#ffcfb5] bg-[#fffaf7] text-[#20243c] focus:border-[#ff6d1b]"
                                    : "border-[#e5e6ee] bg-white text-[#20243c] focus:border-[#ff6d1b]"
                              }`}
                            />
                          </td>

                          {/* Điện: Tiêu thụ */}
                          <td className="px-2 py-2 text-center font-bold text-amber-600">
                            {eInvalid ? (
                              <span className="text-[10.5px] text-rose-600">
                                Mới &lt; Cũ
                              </span>
                            ) : eNew === null ? (
                              <span className="text-[#b4b9c9]">—</span>
                            ) : (
                              <div>
                                <span>{eUsage}</span>
                                <p className="text-[10px] font-normal text-[#9298aa]">
                                  {formatVnd(eAmount)}
                                </p>
                              </div>
                            )}
                          </td>

                          {/* Nước: Số cũ */}
                          <td className="border-l border-[#eeeff6] px-2 py-2 text-center">
                            <input
                              type="number"
                              min={0}
                              readOnly={hasPrev || isLocked}
                              title={
                                hasPrev
                                  ? `Tự động lấy từ số mới Tháng ${item.prevPeriod!.month}/${item.prevPeriod!.year}`
                                  : "Nhập chỉ số cũ ban đầu"
                              }
                              value={v.waterOld}
                              onChange={(e) =>
                                handleFieldChange(item, "waterOld", e.target.value)
                              }
                              className={`h-8 w-20 rounded-lg border border-[#e5e6ee] px-2 text-center text-xs font-semibold outline-none ${
                                hasPrev || isLocked
                                  ? "cursor-not-allowed bg-[#f2f3f8] text-[#6d7388]"
                                  : "bg-[#f8f9fc] text-[#54596e] focus:border-[#ff6d1b] focus:bg-white"
                              }`}
                            />
                            {hasPrev && (
                              <p className="mt-0.5 text-[9.5px] text-[#9298aa]">
                                Từ T{item.prevPeriod!.month}
                              </p>
                            )}
                          </td>

                          {/* Nước: Số mới */}
                          <td className="px-2 py-2 text-center">
                            <input
                              type="number"
                              min={0}
                              readOnly={isLocked}
                              placeholder="Nhập mới..."
                              value={v.waterNew}
                              onChange={(e) =>
                                handleFieldChange(item, "waterNew", e.target.value)
                              }
                              className={`h-8 w-24 rounded-lg border px-2 text-center text-xs font-bold outline-none placeholder:font-normal placeholder:text-[#b4b9c9] transition ${
                                wInvalid
                                  ? "border-rose-400 bg-rose-50 text-rose-600"
                                  : v.waterNew !== ""
                                    ? "border-[#ffcfb5] bg-[#fffaf7] text-[#20243c] focus:border-[#ff6d1b]"
                                    : "border-[#e5e6ee] bg-white text-[#20243c] focus:border-[#ff6d1b]"
                              }`}
                            />
                          </td>

                          {/* Nước: Tiêu thụ */}
                          <td className="px-2 py-2 text-center font-bold text-sky-600">
                            {wInvalid ? (
                              <span className="text-[10.5px] text-rose-600">
                                Mới &lt; Cũ
                              </span>
                            ) : wNew === null ? (
                              <span className="text-[#b4b9c9]">—</span>
                            ) : (
                              <div>
                                <span>{wUsage}</span>
                                <p className="text-[10px] font-normal text-[#9298aa]">
                                  {formatVnd(wAmount)}
                                </p>
                              </div>
                            )}
                          </td>

                          {/* Tổng cộng của phòng */}
                          <td className="border-l border-[#eeeff6] px-3.5 py-2 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <span className="font-extrabold text-[#ff6d1b]">
                                {eNew !== null && wNew !== null
                                  ? formatVnd(rowTotal)
                                  : "—"}
                              </span>
                              {item.readingId && !isLocked && (
                                <button
                                  type="button"
                                  title="Xóa bản ghi tháng này"
                                  disabled={deleteMutation.isPending}
                                  onClick={() => handleDeleteRow(item.readingId!)}
                                  className="grid h-6 w-6 place-items-center rounded text-[#9da2b4] transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50 cursor-pointer"
                                >
                                  {deletingId === item.readingId &&
                                  deleteMutation.isPending ? (
                                    <Loader2
                                      size={12}
                                      className="animate-spin text-rose-600"
                                    />
                                  ) : (
                                    <Trash2 size={12} />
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

          {/* Modal Footer */}
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-[#f0f0f6] bg-[#fafafc] px-6 py-3.5">
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <span className="text-[#54596e]">
                Điện:{" "}
                <strong className="text-amber-600">
                  {summary.totalElecUsage} kWh
                </strong>{" "}
                ({formatVnd(summary.totalElecAmount)})
              </span>
              <span className="text-[#54596e]">
                Nước:{" "}
                <strong className="text-sky-600">
                  {summary.totalWaterUsage} m³
                </strong>{" "}
                ({formatVnd(summary.totalWaterAmount)})
              </span>
              <span className="text-[#20243c]">
                Tổng cộng:{" "}
                <strong className="text-sm font-extrabold text-[#ff6d1b]">
                  {formatVnd(summary.totalAmount)}
                </strong>
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                disabled={saveMutation.isPending}
                className="inline-flex h-8.5 items-center justify-center rounded-xl border border-[#e5e6ee] bg-white px-4 text-[12px] font-semibold text-[#54596e] transition hover:bg-[#f4f5f9] cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="submit"
                disabled={saveMutation.isPending}
                className="inline-flex h-8.5 items-center justify-center gap-1.5 rounded-xl bg-[#ff6d1b] px-4 text-[12px] font-bold text-white shadow-xs transition hover:bg-[#e65c0e] disabled:opacity-60 cursor-pointer"
              >
                {saveMutation.isPending ? (
                  <>
                    <Loader2 size={13} className="animate-spin" />
                    Đang lưu...
                  </>
                ) : (
                  <>
                    <Check size={14} />
                    Lưu chỉ số T{month}/{year}
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
