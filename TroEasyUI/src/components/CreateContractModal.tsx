import { useEffect, useMemo, useRef, useState } from "react";
import {
  X,
  FilePlus2,
  DoorOpen,
  Building2,
  UserCheck,
  Banknote,
  ShieldCheck,
  Calendar,
  Hash,
  FileText,
  TriangleAlert,
} from "lucide-react";

import { useCreateContract } from "../hooks/useContract.ts";
import CustomDatePicker from "./CustomDatePicker.tsx";
import CustomSelect from "./CustomSelect.tsx";
import type { AreaResponse } from "../types/area.ts";
import type { RoomResponse } from "../types/room.ts";
import type { TenantResponse } from "../types/tenant.ts";
import type { ContractStatus } from "../types/contract.ts";

function formatDateInput(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function billingDayToDateStr(day: number | string, refDateStr?: string): string {
  const numericDay = Math.min(Math.max(Number(day) || 5, 1), 31);
  const now = new Date();
  let year = now.getFullYear();
  let month = now.getMonth() + 1;
  if (refDateStr) {
    const parts = refDateStr.split("-").map(Number);
    if (parts.length === 3 && !parts.some(Number.isNaN)) {
      year = parts[0];
      month = parts[1];
    }
  }
  const daysInMonth = new Date(year, month, 0).getDate();
  if (numericDay > daysInMonth) {
    month = 12;
  }
  return `${year}-${String(month).padStart(2, "0")}-${String(numericDay).padStart(2, "0")}`;
}

function getTodayString(): string {
  return formatDateInput(new Date());
}

function addMonthsToDateStr(dateStr: string, months: number): string {
  const parts = dateStr.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    const fallback = new Date();
    fallback.setMonth(fallback.getMonth() + months);
    return formatDateInput(fallback);
  }
  const date = new Date(parts[0], parts[1] - 1 + months, parts[2]);
  return formatDateInput(date);
}

function buildSuggestedContractNumber(room?: RoomResponse | null): string {
  const rawRoom = (room?.name || "PHONG").replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  const now = new Date();
  const ym = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}`;
  const suffix = String(now.getTime()).slice(-3);
  return `HD-${rawRoom}-${ym}-${suffix}`;
}

export interface CreateContractModalProps {
  isOpen: boolean;
  onClose: () => void;
  room?: RoomResponse | null;
  area?: AreaResponse | null;
  tenants?: TenantResponse[];
}

export default function CreateContractModal({
  isOpen,
  onClose,
  room,
  area,
  tenants = [],
}: CreateContractModalProps) {
  const roomId = room?.id;
  const areaName = area?.name || room?.areaName || "Khu trọ";
  const blockName = room?.blockName || "";

  const sortedTenants = useMemo(() => {
    const filtered = roomId
      ? tenants.filter((t) => Number(t.roomId) === Number(roomId))
      : tenants;
    return [...filtered].sort(
      (a, b) => Number(b.isRepresentative) - Number(a.isRepresentative)
    );
  }, [tenants, roomId]);

  const defaultTenant = sortedTenants[0] || null;

  const [contractNumber, setContractNumber] = useState("");
  const [tenantId, setTenantId] = useState("");
  const [startDate, setStartDate] = useState(getTodayString);
  const [endDate, setEndDate] = useState(() => addMonthsToDateStr(getTodayString(), 12));
  const [rentalPrice, setRentalPrice] = useState("");
  const [deposit, setDeposit] = useState("");
  const [billingDay, setBillingDay] = useState("5");
  const [status, setStatus] = useState<ContractStatus>("active");
  const [note, setNote] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const createContractMutation = useCreateContract();
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
    };
    if (isOpen) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const initialStart = defaultTenant?.startDate || getTodayString();
    const roomPrice = room?.price ? String(room.price) : "";

    setContractNumber(buildSuggestedContractNumber(room));
    setTenantId(defaultTenant ? String(defaultTenant.id) : "");
    setStartDate(initialStart);
    setEndDate(addMonthsToDateStr(initialStart, 12));
    setRentalPrice(roomPrice);
    setDeposit(roomPrice);
    setBillingDay("5");
    setStatus("active");
    setNote("");
    setErrorMessage("");
    // Chỉ reset form khi mở modal hoặc đổi sang phòng khác
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, room?.id]);

  const tenantOptions = useMemo(
    () =>
      sortedTenants.map((t) => ({
        value: String(t.id),
        label: `${t.fullName}${t.isRepresentative ? " (Đại diện)" : ""} · ${t.phone}`,
      })),
    [sortedTenants]
  );

  const statusOptions = [
    { value: "active", label: "Đang hiệu lực" },
    { value: "draft", label: "Bản nháp" },
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");

    if (!roomId) {
      setErrorMessage("Không xác định được phòng để tạo hợp đồng.");
      return;
    }
    if (!contractNumber.trim()) {
      setErrorMessage("Vui lòng nhập mã hợp đồng.");
      return;
    }
    if (!tenantId) {
      setErrorMessage("Phòng cần có ít nhất 1 khách thuê để đứng tên hợp đồng.");
      return;
    }
    if (!startDate || !endDate) {
      setErrorMessage("Vui lòng chọn ngày bắt đầu và ngày kết thúc.");
      return;
    }
    if (endDate <= startDate) {
      setErrorMessage("Ngày kết thúc phải sau ngày bắt đầu hợp đồng.");
      return;
    }

    const rentalNum = Number(rentalPrice);
    if (Number.isNaN(rentalNum) || rentalNum <= 0) {
      setErrorMessage("Giá thuê hàng tháng phải lớn hơn 0 đ.");
      return;
    }

    const depositNum = deposit === "" ? 0 : Number(deposit);
    if (Number.isNaN(depositNum) || depositNum < 0) {
      setErrorMessage("Tiền cọc không được âm.");
      return;
    }

    const billingNum = Number(billingDay);
    if (Number.isNaN(billingNum) || billingNum < 1 || billingNum > 31) {
      setErrorMessage("Ngày thu tiền phải từ 1 đến 31.");
      return;
    }

    createContractMutation.mutate(
      {
        contractNumber: contractNumber.trim(),
        roomId,
        tenantId: Number(tenantId),
        startDate,
        endDate,
        rentalPrice: rentalNum,
        deposit: depositNum,
        billingDay: billingNum,
        status,
        note: note.trim() || undefined,
      },
      {
        onSuccess: () => {
          onClose();
        },
        onError: (err: any) => {
          const msg =
            err?.response?.data?.message ||
            err?.message ||
            "Không thể tạo hợp đồng. Vui lòng kiểm tra lại.";
          setErrorMessage(msg);
        },
      }
    );
  };

  if (!isOpen || !room) return null;

  return (
    <div
      className="fixed inset-0 z-[65] flex items-center justify-center bg-[#181b2e]/55 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[540px] overflow-visible rounded-[24px] border border-[#e7e7ef] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="relative flex items-center justify-between rounded-t-[24px] border-b border-[#f0f0f6] bg-gradient-to-r from-[#fff5ef] via-[#fffaf7] to-white px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ff6d1b] text-white shadow-xs">
              <FilePlus2 size={19} />
            </div>
            <div>
              <h2 className="text-[16px] font-extrabold text-[#20243c]">
                Tạo hợp đồng
              </h2>
              <p className="mt-0.5 flex items-center gap-1.5 text-[11.5px] font-medium text-[#7c8297]">
                <Building2 size={12} className="text-[#ff6d1b]" />
                <span>{areaName}</span>
                <span>·</span>
                <DoorOpen size={12} className="text-[#ff6d1b]" />
                <span className="font-bold text-[#20243c]">Phòng {room.name}</span>
                {blockName && (
                  <>
                    <span>·</span>
                    <span>{blockName}</span>
                  </>
                )}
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
        <form onSubmit={handleSubmit} className="space-y-3.5 px-6 py-5">
          {errorMessage && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[12px] font-semibold text-rose-700">
              <TriangleAlert size={14} className="shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {sortedTenants.length === 0 && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-[12px] text-amber-900">
              <TriangleAlert size={15} className="mt-0.5 shrink-0 text-amber-600" />
              <div>
                <p className="font-bold">Phòng chưa có khách thuê</p>
                <p className="mt-0.5 text-[11px] text-amber-800">
                  Vui lòng bấm <strong>Thêm người</strong> vào phòng trước khi tạo hợp đồng đứng tên đại diện.
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {/* Mã hợp đồng */}
            <div>
              <label className="mb-1 flex items-center gap-1 text-[11.5px] font-bold text-[#3f445c]">
                <Hash size={12} className="text-[#ff6d1b]" />
                Mã hợp đồng <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={contractNumber}
                onChange={(e) => setContractNumber(e.target.value)}
                placeholder="VD: HD-P104-001"
                maxLength={50}
                className="h-9 w-full rounded-xl border border-[#e5e6ee] bg-[#fafbfe] px-3 text-[12.5px] font-semibold text-[#20243c] outline-none transition focus:border-[#ff6d1b] focus:bg-white focus:ring-2 focus:ring-[#ff6d1b]/15"
              />
            </div>

            {/* Người đại diện */}
            <div>
              <label className="mb-1 flex items-center gap-1 text-[11.5px] font-bold text-[#3f445c]">
                <UserCheck size={12} className="text-[#ff6d1b]" />
                Người đại diện <span className="text-rose-500">*</span>
              </label>
              <CustomSelect
                size="sm"
                value={tenantId}
                onChange={setTenantId}
                options={tenantOptions}
                placeholder={
                  sortedTenants.length > 0
                    ? "Chọn khách đứng tên..."
                    : "Chưa có khách trong phòng"
                }
              />
            </div>
          </div>

          {/* Thời hạn hợp đồng */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 flex items-center gap-1 text-[11.5px] font-bold text-[#3f445c]">
                <Calendar size={12} className="text-[#ff6d1b]" />
                Ngày bắt đầu <span className="text-rose-500">*</span>
              </label>
              <CustomDatePicker
                size="sm"
                value={startDate}
                onChange={(nextStart) => {
                  setStartDate(nextStart);
                  if (endDate <= nextStart) {
                    setEndDate(addMonthsToDateStr(nextStart, 12));
                  }
                }}
              />
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1 text-[11.5px] font-bold text-[#3f445c]">
                <Calendar size={12} className="text-[#ff6d1b]" />
                Ngày kết thúc <span className="text-rose-500">*</span>
              </label>
              <CustomDatePicker
                size="sm"
                value={endDate}
                onChange={setEndDate}
              />
            </div>
          </div>

          {/* Giá thuê & Tiền cọc */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 flex items-center gap-1 text-[11.5px] font-bold text-[#3f445c]">
                <Banknote size={12} className="text-[#ff6d1b]" />
                Giá thuê (đ) <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                min={1}
                value={rentalPrice}
                onChange={(e) => setRentalPrice(e.target.value)}
                placeholder="3800000"
                className="h-9 w-full rounded-xl border border-[#e5e6ee] bg-[#fafbfe] px-3 text-[12.5px] font-semibold text-[#20243c] outline-none transition focus:border-[#ff6d1b] focus:bg-white focus:ring-2 focus:ring-[#ff6d1b]/15"
              />
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1 text-[11.5px] font-bold text-[#3f445c]">
                <Banknote size={12} className="text-[#ff6d1b]" />
                Tiền cọc (đ)
              </label>
              <input
                type="number"
                min={0}
                value={deposit}
                onChange={(e) => setDeposit(e.target.value)}
                placeholder="3800000"
                className="h-9 w-full rounded-xl border border-[#e5e6ee] bg-[#fafbfe] px-3 text-[12.5px] font-semibold text-[#20243c] outline-none transition focus:border-[#ff6d1b] focus:bg-white focus:ring-2 focus:ring-[#ff6d1b]/15"
              />
            </div>
          </div>

          {/* Ngày thu tiền & Trạng thái */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 flex items-center gap-1 text-[11.5px] font-bold text-[#3f445c]">
                <Calendar size={12} className="text-[#ff6d1b]" />
                Ngày thu tiền
              </label>
              <CustomDatePicker
                size="sm"
                placement="top"
                value={billingDayToDateStr(billingDay, startDate)}
                onChange={(dateStr) => {
                  const pickedDay = Number(dateStr.split("-")[2]);
                  if (!Number.isNaN(pickedDay) && pickedDay >= 1 && pickedDay <= 31) {
                    setBillingDay(String(pickedDay));
                  }
                }}
              />
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1 text-[11.5px] font-bold text-[#3f445c]">
                <ShieldCheck size={12} className="text-[#ff6d1b]" />
                Trạng thái
              </label>
              <CustomSelect
                size="sm"
                value={status}
                onChange={(val) => setStatus(val as ContractStatus)}
                options={statusOptions}
              />
            </div>
          </div>

          {/* Ghi chú */}
          <div>
            <label className="mb-1 flex items-center gap-1 text-[11.5px] font-bold text-[#3f445c]">
              <FileText size={12} className="text-[#ff6d1b]" />
              Ghi chú
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={500}
              placeholder="Điều khoản bổ sung, thỏa thuận điện nước, giữ xe..."
              className="w-full resize-none rounded-xl border border-[#e5e6ee] bg-[#fafbfe] px-3 py-2 text-[12px] text-[#20243c] outline-none transition focus:border-[#ff6d1b] focus:bg-white focus:ring-2 focus:ring-[#ff6d1b]/15"
            />
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-2 border-t border-[#f0f0f6] pt-3.5">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-9 items-center justify-center rounded-xl border border-[#e5e6ee] bg-white px-4 text-[12px] font-semibold text-[#54596e] transition hover:bg-[#f4f5f9] cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={createContractMutation.isPending || sortedTenants.length === 0}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-[#ff6d1b] px-4 text-[12px] font-bold text-white shadow-xs transition hover:bg-[#e65c0e] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              <FilePlus2 size={14} />
              {createContractMutation.isPending ? "Đang tạo..." : "Tạo hợp đồng"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
