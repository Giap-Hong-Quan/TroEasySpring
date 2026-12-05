import { useEffect, useMemo, useRef, useState } from "react";
import {
  X,
  FileText,
  DoorOpen,
  Building2,
  UserCheck,
  Phone,
  CreditCard,
  Calendar,
  Banknote,
  ShieldCheck,
  Clock,
  Pencil,
  Check,
  Trash2,
  TriangleAlert,
  Crown,
} from "lucide-react";

import {
  useContractDetail,
  useUpdateContract,
  useUpdateContractStatus,
  useDeleteContract,
} from "../hooks/useContract.ts";
import { useTenants } from "../hooks/useTenant.ts";
import CustomDatePicker from "./CustomDatePicker.tsx";
import CustomSelect from "./CustomSelect.tsx";
import LoadingSpinner from "./LoadingSpinner.tsx";
import type { ContractResponse, ContractStatus } from "../types/contract.ts";
import type { TenantResponse } from "../types/tenant.ts";

const STATUS_META: Record<
  ContractStatus,
  { label: string; dot: string; badge: string }
> = {
  active: {
    label: "Đang hiệu lực",
    dot: "bg-emerald-500",
    badge: "bg-white text-emerald-700 border border-emerald-200",
  },
  draft: {
    label: "Bản nháp",
    dot: "bg-slate-400",
    badge: "bg-white text-slate-700 border border-slate-200",
  },
  expired: {
    label: "Hết hạn",
    dot: "bg-amber-500",
    badge: "bg-white text-amber-700 border border-amber-200",
  },
  terminated: {
    label: "Đã thanh lý",
    dot: "bg-rose-500",
    badge: "bg-white text-rose-700 border border-rose-200",
  },
};

const QUICK_STATUS_OPTIONS: { value: ContractStatus; label: string }[] = [
  { value: "active", label: "Đang hiệu lực" },
  { value: "draft", label: "Bản nháp" },
  { value: "expired", label: "Hết hạn" },
  { value: "terminated", label: "Đã thanh lý" },
];

const formatMoney = (value?: number | string | null) => {
  if (value === undefined || value === null || value === "") return "0 đ";
  return `${Number(value).toLocaleString("vi-VN")} đ`;
};

const formatDate = (dateStr?: string | null, withTime = false) => {
  if (!dateStr) return "—";
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
};

const daysUntil = (dateStr?: string | null) => {
  if (!dateStr) return null;
  const target = new Date(dateStr);
  if (Number.isNaN(target.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  target.setHours(0, 0, 0, 0);
  return Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
};

const billingDayToDateStr = (day: number | string, refDateStr?: string): string => {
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
};

export interface ContractDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  contract: ContractResponse | null;
}

export default function ContractDetailModal({
  isOpen,
  onClose,
  contract,
}: ContractDetailModalProps) {
  const contractId = contract?.id;
  const { data: fetchedContract, isFetching } = useContractDetail(
    isOpen ? contractId : undefined
  );
  const current = fetchedContract || contract;

  const updateContractMutation = useUpdateContract();
  const updateStatusMutation = useUpdateContractStatus();
  const deleteContractMutation = useDeleteContract();

  const [isEditing, setIsEditing] = useState(false);
  const [isConfirmDeleteOpen, setIsConfirmDeleteOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // Edit form states
  const [editNumber, setEditNumber] = useState("");
  const [editTenantId, setEditTenantId] = useState("");
  const [editStartDate, setEditStartDate] = useState("");
  const [editEndDate, setEditEndDate] = useState("");
  const [editRentalPrice, setEditRentalPrice] = useState("");
  const [editDeposit, setEditDeposit] = useState("");
  const [editBillingDay, setEditBillingDay] = useState("5");
  const [editStatus, setEditStatus] = useState<ContractStatus>("active");
  const [editNote, setEditNote] = useState("");

  const { data: roomTenants = [] } = useTenants(
    current?.roomId ? { roomId: current.roomId } : undefined
  );

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (isConfirmDeleteOpen) {
          setIsConfirmDeleteOpen(false);
        } else if (isEditing) {
          setIsEditing(false);
        } else {
          onCloseRef.current();
        }
      }
    };
    if (isOpen) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, isConfirmDeleteOpen, isEditing]);

  useEffect(() => {
    if (isOpen) {
      setIsEditing(false);
      setIsConfirmDeleteOpen(false);
      setErrorMessage("");
    }
  }, [isOpen, contractId]);

  const tenantOptions = useMemo(() => {
    const sorted = [...roomTenants].sort(
      (a: TenantResponse, b: TenantResponse) =>
        Number(b.isRepresentative) - Number(a.isRepresentative)
    );
    if (
      current?.tenantId &&
      !sorted.some((t) => Number(t.id) === Number(current.tenantId))
    ) {
      return [
        {
          value: String(current.tenantId),
          label: `${current.tenantName}${current.tenantPhone ? ` · ${current.tenantPhone}` : ""}`,
        },
        ...sorted.map((t) => ({
          value: String(t.id),
          label: `${t.fullName}${t.isRepresentative ? " (Đại diện)" : ""} · ${t.phone}`,
        })),
      ];
    }
    return sorted.map((t) => ({
      value: String(t.id),
      label: `${t.fullName}${t.isRepresentative ? " (Đại diện)" : ""} · ${t.phone}`,
    }));
  }, [roomTenants, current?.tenantId, current?.tenantName, current?.tenantPhone]);

  const handleStartEdit = () => {
    if (!current) return;
    setEditNumber(current.contractNumber || "");
    setEditTenantId(String(current.tenantId || ""));
    setEditStartDate(current.startDate || "");
    setEditEndDate(current.endDate || "");
    setEditRentalPrice(String(current.rentalPrice ?? ""));
    setEditDeposit(String(current.deposit ?? ""));
    setEditBillingDay(String(current.billingDay ?? 5));
    setEditStatus(current.status || "active");
    setEditNote(current.note || "");
    setErrorMessage("");
    setIsEditing(true);
  };

  const handleSaveEdit = () => {
    if (!current) return;
    setErrorMessage("");

    if (!editNumber.trim()) {
      setErrorMessage("Vui lòng nhập mã hợp đồng.");
      return;
    }
    if (!editTenantId) {
      setErrorMessage("Vui lòng chọn người đại diện.");
      return;
    }
    if (!editStartDate || !editEndDate || editEndDate <= editStartDate) {
      setErrorMessage("Ngày kết thúc phải sau ngày bắt đầu.");
      return;
    }
    const rentalNum = Number(editRentalPrice);
    if (Number.isNaN(rentalNum) || rentalNum <= 0) {
      setErrorMessage("Giá thuê phải lớn hơn 0 đ.");
      return;
    }
    const depositNum = editDeposit === "" ? 0 : Number(editDeposit);
    if (Number.isNaN(depositNum) || depositNum < 0) {
      setErrorMessage("Tiền cọc không được âm.");
      return;
    }

    updateContractMutation.mutate(
      {
        id: current.id,
        data: {
          contractNumber: editNumber.trim(),
          roomId: current.roomId,
          tenantId: Number(editTenantId),
          startDate: editStartDate,
          endDate: editEndDate,
          rentalPrice: rentalNum,
          deposit: depositNum,
          billingDay: Number(editBillingDay) || 1,
          status: editStatus,
          note: editNote.trim() || undefined,
        },
      },
      {
        onSuccess: () => {
          setIsEditing(false);
        },
        onError: (err: any) => {
          setErrorMessage(
            err?.response?.data?.message ||
              err?.message ||
              "Không thể cập nhật hợp đồng."
          );
        },
      }
    );
  };

  const handleDelete = () => {
    if (!current) return;
    deleteContractMutation.mutate(current.id, {
      onSuccess: () => {
        setIsConfirmDeleteOpen(false);
        onClose();
      },
    });
  };

  if (!isOpen || !current) return null;

  const statusInfo = STATUS_META[current.status] || STATUS_META.active;
  const remainDays = daysUntil(current.endDate);

  return (
    <>
      <div
        className="fixed inset-0 z-[65] flex items-center justify-center bg-[#181b2e]/50 p-4 backdrop-blur-[2px]"
        onClick={onClose}
      >
        <div
          className="relative w-full max-w-[680px] overflow-hidden rounded-[24px] border border-[#e7e7ef] bg-white shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          {(isFetching || updateContractMutation.isPending) && (
            <div className="absolute inset-0 z-30 flex items-center justify-center bg-white/80 backdrop-blur-[2px]">
              <LoadingSpinner size="lg" text="Đang xử lý dữ liệu hợp đồng..." />
            </div>
          )}

          {/* Header gradient cam chuẩn TroEasy */}
          <div className="relative overflow-hidden bg-gradient-to-r from-[#ea5504] via-[#ff6d1b] to-[#ff8533] px-6 py-5 text-white">
            <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-white/12 blur-xl" />
            <div className="pointer-events-none absolute -bottom-10 right-24 h-28 w-28 rounded-full bg-white/10 blur-lg" />

            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng"
              className="absolute right-4 top-4 z-20 flex h-8 w-8 items-center justify-center rounded-xl bg-white/20 text-white backdrop-blur-sm transition hover:bg-white/35 cursor-pointer"
            >
              <X size={17} />
            </button>

            <div className="relative flex flex-wrap items-center justify-between gap-4 pr-10">
              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/20 ring-1 ring-white/30 backdrop-blur-sm">
                  <FileText size={23} className="text-white" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-[19px] font-extrabold tracking-tight text-white">
                      {current.contractNumber}
                    </h2>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold shadow-2xs ${statusInfo.badge}`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${statusInfo.dot}`} />
                      {statusInfo.label}
                    </span>
                  </div>
                  <p className="mt-1 flex flex-wrap items-center gap-1.5 text-[12px] font-medium text-white/90">
                    <DoorOpen size={12} className="text-white/85" />
                    <span className="font-bold">Phòng {current.roomName}</span>
                    <span className="text-white/60">·</span>
                    <Building2 size={12} className="text-white/85" />
                    <span>{current.areaName}</span>
                    {current.blockName && (
                      <>
                        <span className="text-white/60">·</span>
                        <span>{current.blockName}</span>
                      </>
                    )}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="rounded-xl border border-white/25 bg-white/18 px-3 py-1.5 backdrop-blur-sm">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-white/80">
                    Giá thuê
                  </p>
                  <p className="mt-0.5 text-[13.5px] font-extrabold text-white">
                    {formatMoney(current.rentalPrice)}
                    <span className="text-[10px] font-normal text-white/80">/tháng</span>
                  </p>
                </div>
                {current.status === "active" && remainDays !== null && (
                  <div className="rounded-xl border border-white/25 bg-white/18 px-3 py-1.5 text-center backdrop-blur-sm">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-white/80">
                      Thời hạn
                    </p>
                    <p className="mt-0.5 text-[13px] font-extrabold text-white">
                      {remainDays < 0
                        ? `Quá ${Math.abs(remainDays)} ngày`
                        : `Còn ${remainDays} ngày`}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Body */}
          <div className="max-h-[70vh] overflow-y-auto p-6">
            {errorMessage && (
              <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[12px] font-semibold text-rose-700">
                <TriangleAlert size={14} className="shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {isEditing ? (
              <div className="space-y-3.5">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11.5px] font-bold text-[#3f445c]">
                      Mã hợp đồng <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={editNumber}
                      onChange={(e) => setEditNumber(e.target.value)}
                      maxLength={50}
                      className="h-9 w-full rounded-xl border border-[#e5e6ee] bg-[#fafbfe] px-3 text-[12.5px] font-semibold text-[#20243c] outline-none focus:border-[#ff6d1b] focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11.5px] font-bold text-[#3f445c]">
                      Người đại diện <span className="text-rose-500">*</span>
                    </label>
                    <CustomSelect
                      size="sm"
                      value={editTenantId}
                      onChange={setEditTenantId}
                      options={tenantOptions}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11.5px] font-bold text-[#3f445c]">
                      Ngày bắt đầu
                    </label>
                    <CustomDatePicker
                      size="sm"
                      value={editStartDate}
                      onChange={setEditStartDate}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11.5px] font-bold text-[#3f445c]">
                      Ngày kết thúc
                    </label>
                    <CustomDatePicker
                      size="sm"
                      value={editEndDate}
                      onChange={setEditEndDate}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11.5px] font-bold text-[#3f445c]">
                      Giá thuê (đ)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={editRentalPrice}
                      onChange={(e) => setEditRentalPrice(e.target.value)}
                      className="h-9 w-full rounded-xl border border-[#e5e6ee] bg-[#fafbfe] px-3 text-[12.5px] font-semibold text-[#20243c] outline-none focus:border-[#ff6d1b] focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11.5px] font-bold text-[#3f445c]">
                      Tiền cọc (đ)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={editDeposit}
                      onChange={(e) => setEditDeposit(e.target.value)}
                      className="h-9 w-full rounded-xl border border-[#e5e6ee] bg-[#fafbfe] px-3 text-[12.5px] font-semibold text-[#20243c] outline-none focus:border-[#ff6d1b] focus:bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11.5px] font-bold text-[#3f445c]">
                      Ngày thu tiền
                    </label>
                    <CustomDatePicker
                      size="sm"
                      placement="top"
                      value={billingDayToDateStr(editBillingDay, editStartDate)}
                      onChange={(dateStr) => {
                        const pickedDay = Number(dateStr.split("-")[2]);
                        if (!Number.isNaN(pickedDay) && pickedDay >= 1 && pickedDay <= 31) {
                          setEditBillingDay(String(pickedDay));
                        }
                      }}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11.5px] font-bold text-[#3f445c]">
                      Trạng thái
                    </label>
                    <CustomSelect
                      size="sm"
                      value={editStatus}
                      onChange={(val) => setEditStatus(val as ContractStatus)}
                      options={QUICK_STATUS_OPTIONS}
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[11.5px] font-bold text-[#3f445c]">
                    Ghi chú
                  </label>
                  <textarea
                    rows={2}
                    value={editNote}
                    onChange={(e) => setEditNote(e.target.value)}
                    maxLength={500}
                    className="w-full resize-none rounded-xl border border-[#e5e6ee] bg-[#fafbfe] px-3 py-2 text-[12px] text-[#20243c] outline-none focus:border-[#ff6d1b] focus:bg-white"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Người đại diện */}
                <div className="rounded-2xl border border-[#ffcfb5] bg-[#fffbf9] p-4">
                  <p className="mb-2 flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-wider text-[#ff6d1b]">
                    <UserCheck size={13} />
                    Người đứng tên đại diện hợp đồng
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-[14px] font-extrabold text-[#20243c]">
                        {current.tenantName || "—"}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-md bg-[#fff4dc] px-1.5 py-0.5 text-[10px] font-bold text-[#b9822f]">
                        <Crown size={10} /> Đại diện
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-4 text-[12px] text-[#5c6278]">
                      <span className="flex items-center gap-1 font-mono font-semibold">
                        <Phone size={12} className="text-[#ff6d1b]" />
                        {current.tenantPhone || "—"}
                      </span>
                      {current.tenantCccd && (
                        <span className="flex items-center gap-1 font-mono">
                          <CreditCard size={12} className="text-[#ff6d1b]" />
                          {current.tenantCccd}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Chi tiết thời hạn & tài chính */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="flex items-start gap-2.5 rounded-xl border border-[#ebeaf2] bg-[#fbfbfe] px-3.5 py-3">
                    <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#fff4ee] text-[#ff6d1b]">
                      <Calendar size={14} />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#8f95aa]">
                        Thời hạn hợp đồng
                      </p>
                      <p className="mt-0.5 text-[12.5px] font-bold text-[#20243c]">
                        {formatDate(current.startDate)} → {formatDate(current.endDate)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 rounded-xl border border-[#ebeaf2] bg-[#fbfbfe] px-3.5 py-3">
                    <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#fff4ee] text-[#ff6d1b]">
                      <Banknote size={14} />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#8f95aa]">
                        Tiền cọc & Ngày thu tiền
                      </p>
                      <p className="mt-0.5 text-[12.5px] font-bold text-[#20243c]">
                        {formatMoney(current.deposit)} · Ngày {current.billingDay || 1} hàng tháng
                      </p>
                    </div>
                  </div>
                </div>

                {/* Chuyển nhanh trạng thái */}
                <div className="rounded-xl border border-[#ebeaf2] bg-[#fafafc] px-3.5 py-3">
                  <p className="mb-2 flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-wider text-[#8f95aa]">
                    <ShieldCheck size={13} className="text-[#ff6d1b]" />
                    Cập nhật nhanh trạng thái
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_STATUS_OPTIONS.map((opt) => {
                      const active = current.status === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          disabled={active || updateStatusMutation.isPending}
                          onClick={() =>
                            updateStatusMutation.mutate({
                              id: current.id,
                              status: opt.value,
                            })
                          }
                          className={`rounded-lg border px-2.5 py-1 text-[11.5px] font-semibold transition ${
                            active
                              ? "border-[#ff6d1b] bg-[#ff6d1b] text-white"
                              : "border-[#e5e6ee] bg-white text-[#54596e] hover:border-[#ffcfb5] hover:bg-[#fff7f2] hover:text-[#ff6d1b] cursor-pointer"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Ghi chú & mốc thời gian */}
                <div className="space-y-2 rounded-xl border border-[#ebeaf2] bg-white px-3.5 py-3">
                  <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#8f95aa]">
                    Ghi chú hợp đồng
                  </p>
                  <p className="text-[12.5px] text-[#3a3f57]">
                    {current.note?.trim() || "Không có ghi chú bổ sung."}
                  </p>
                  <div className="flex flex-wrap items-center gap-4 border-t border-[#f2f3f8] pt-2 text-[11px] text-[#8f95aa]">
                    <span className="flex items-center gap-1">
                      <Clock size={11} /> Tạo: {formatDate(current.createdAt, true)}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock size={11} /> Cập nhật: {formatDate(current.updatedAt, true)}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between border-t border-[#f0f0f6] bg-[#fafafc] px-6 py-3.5">
            <div>
              {!isEditing ? (
                <button
                  type="button"
                  onClick={() => setIsConfirmDeleteOpen(true)}
                  className="inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-[#ffd0d6] bg-[#fff5f6] px-2.5 text-[11.5px] font-semibold text-[#dd5262] transition hover:bg-[#ffebee] cursor-pointer"
                >
                  <Trash2 size={13} />
                  Xóa hợp đồng
                </button>
              ) : (
                <span className="text-[11px] text-[#8f95aa]">
                  * Nhấn Lưu thay đổi để cập nhật hợp đồng.
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {!isEditing ? (
                <>
                  <button
                    type="button"
                    onClick={handleStartEdit}
                    className="inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-[#ffcfb5] bg-[#fff7f2] px-3 text-[11.5px] font-semibold text-[#ff6d1b] transition hover:bg-[#ffede2] cursor-pointer"
                  >
                    <Pencil size={12} />
                    Chỉnh sửa
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="inline-flex h-8 items-center justify-center rounded-lg border border-[#e5e6ee] bg-white px-3.5 text-[11.5px] font-semibold text-[#54596e] transition hover:bg-[#f3f4f8] cursor-pointer"
                  >
                    Đóng
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="inline-flex h-8 items-center justify-center rounded-lg border border-[#e5e6ee] bg-white px-3.5 text-[11.5px] font-semibold text-[#54596e] transition hover:bg-[#f3f4f8] cursor-pointer"
                  >
                    Hủy
                  </button>
                  <button
                    type="button"
                    disabled={updateContractMutation.isPending}
                    onClick={handleSaveEdit}
                    className="inline-flex h-8 items-center justify-center gap-1 rounded-lg bg-[#ff6d1b] px-3.5 text-[11.5px] font-semibold text-white transition hover:bg-[#e65c0e] disabled:opacity-60 cursor-pointer"
                  >
                    <Check size={13} />
                    {updateContractMutation.isPending ? "Đang lưu..." : "Lưu thay đổi"}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Confirm Delete */}
      {isConfirmDeleteOpen && (
        <div
          className="fixed inset-0 z-[75] flex items-center justify-center bg-[#181b2e]/55 p-4 backdrop-blur-2xs"
          onClick={() => !deleteContractMutation.isPending && setIsConfirmDeleteOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-[24px] border border-[#e7e7ef] bg-white p-6 text-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#ffedf0] text-[#dd5262]">
              <TriangleAlert size={24} />
            </div>
            <h3 className="mt-3.5 text-base font-extrabold text-[#20243c]">
              Xóa hợp đồng {current.contractNumber}?
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#7d8398]">
              Hành động này sẽ xóa vĩnh viễn hợp đồng của{" "}
              <span className="font-bold text-[#ff6d1b]">Phòng {current.roomName}</span>.
            </p>
            <div className="mt-5 flex gap-2">
              <button
                type="button"
                disabled={deleteContractMutation.isPending}
                onClick={() => setIsConfirmDeleteOpen(false)}
                className="inline-flex h-8.5 flex-1 items-center justify-center rounded-xl border border-[#e5e6ee] bg-white text-[11.5px] font-semibold text-[#54596e] hover:bg-[#f6f7fb] disabled:opacity-50 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={deleteContractMutation.isPending}
                onClick={handleDelete}
                className="inline-flex h-8.5 flex-1 items-center justify-center gap-1 rounded-xl bg-rose-600 text-[11.5px] font-semibold text-white hover:bg-rose-700 disabled:opacity-60 cursor-pointer"
              >
                <Trash2 size={13} />
                {deleteContractMutation.isPending ? "Đang xóa..." : "Xóa hợp đồng"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
