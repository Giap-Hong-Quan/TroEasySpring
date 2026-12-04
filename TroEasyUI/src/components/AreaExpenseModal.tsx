import { useEffect, useMemo, useRef, useState } from "react";
import {
  X,
  Plus,
  Trash2,
  Loader2,
  ReceiptText,
  Building2,
  TriangleAlert,
  Calendar,
} from "lucide-react";
import {
  useExpenses,
  useCreateExpense,
  useDeleteExpense,
} from "../hooks/useExpense.ts";
import LoadingSpinner from "./LoadingSpinner.tsx";
import type { AreaResponse } from "../types/area.ts";

function formatVnd(value?: number | string | null) {
  return `${Number(value || 0).toLocaleString("vi-VN")} đ`;
}

function formatDateTime(value?: string | null) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export interface AreaExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  area: AreaResponse | null;
}

export default function AreaExpenseModal({
  isOpen,
  onClose,
  area,
}: AreaExpenseModalProps) {
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const areaId = area?.id;
  const { data: expenses = [], isLoading } = useExpenses(
    areaId ? { areaId } : undefined,
    Boolean(isOpen && areaId)
  );

  const createMutation = useCreateExpense();
  const deleteMutation = useDeleteExpense();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
    };
    if (isOpen) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleKeyDown);
      setName("");
      setAmount("");
      setErrorMessage("");
    }
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, areaId]);

  const totalAmount = useMemo(
    () => expenses.reduce((sum, item) => sum + (Number(item.amount) || 0), 0),
    [expenses]
  );

  if (!isOpen || !area) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");

    const trimmedName = name.trim();
    if (!trimmedName) {
      setErrorMessage("Vui lòng nhập tên khoản chi.");
      return;
    }

    const numericAmount = Number(String(amount).replace(/[^\d.]/g, ""));
    if (amount === "" || Number.isNaN(numericAmount) || numericAmount <= 0) {
      setErrorMessage("Vui lòng nhập số tiền hợp lệ lớn hơn 0.");
      return;
    }

    createMutation.mutate(
      {
        areaId: area.id,
        name: trimmedName,
        amount: numericAmount,
      },
      {
        onSuccess: () => {
          setName("");
          setAmount("");
          setErrorMessage("");
        },
        onError: (err: any) => {
          const msg =
            err?.response?.data?.message ||
            err?.message ||
            "Không thể tạo khoản chi. Vui lòng thử lại.";
          setErrorMessage(msg);
        },
      }
    );
  };

  const handleDelete = (id: number) => {
    setDeletingId(id);
    deleteMutation.mutate(id, {
      onSettled: () => setDeletingId(null),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#181b2e]/45 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-[24px] border border-[#e7e7ef] bg-white shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Header gradient cam chuẩn TroEasy */}
        <div className="relative flex items-center justify-between border-b border-[#f0f0f6] bg-gradient-to-r from-[#fff5ef] via-[#fffaf7] to-white px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#ff6d1b] text-white shadow-xs">
              <ReceiptText size={19} />
            </div>
            <div>
              <h2 className="text-[16px] font-extrabold text-[#20243c]">
                Khoản chi khu trọ
              </h2>
              <p className="mt-0.5 flex items-center gap-1.5 text-[11.5px] font-medium text-[#7c8297]">
                <Building2 size={12} className="text-[#ff6d1b]" />
                <span className="font-bold text-[#20243c]">{area.name}</span>
                <span>·</span>
                <span>Ghi nhận chi phí phát sinh</span>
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

        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          {errorMessage && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[12px] font-semibold text-rose-700">
              <TriangleAlert size={14} className="shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {/* Tên khoản chi */}
            <div>
              <label className="mb-1.5 block text-[11.5px] font-bold text-[#3e435b]">
                Tên khoản chi <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                autoFocus
                maxLength={150}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="VD: Sửa máy bơm, Tiền rác..."
                className="h-9.5 w-full rounded-xl border border-[#e5e6ee] bg-[#fafbfe] px-3 text-[12.5px] font-medium text-[#20243c] outline-none placeholder:text-[#a0a5b8] transition focus:border-[#ff6d1b] focus:bg-white focus:ring-2 focus:ring-[#ff6d1b]/15"
              />
            </div>

            {/* Số tiền */}
            <div>
              <label className="mb-1.5 block text-[11.5px] font-bold text-[#3e435b]">
                Số tiền (VNĐ) <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                min={1}
                step="1000"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="VD: 250000"
                className="h-9.5 w-full rounded-xl border border-[#e5e6ee] bg-[#fafbfe] px-3 text-[12.5px] font-semibold text-[#20243c] outline-none placeholder:text-[#a0a5b8] transition focus:border-[#ff6d1b] focus:bg-white focus:ring-2 focus:ring-[#ff6d1b]/15"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="inline-flex h-8.5 items-center justify-center gap-1.5 rounded-xl bg-[#ff6d1b] px-3.5 text-[12px] font-bold text-white shadow-xs transition hover:bg-[#e65c0e] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
            >
              {createMutation.isPending ? (
                <>
                  <Loader2 size={13} className="animate-spin" />
                  Đang lưu...
                </>
              ) : (
                <>
                  <Plus size={14} />
                  Thêm khoản chi
                </>
              )}
            </button>
          </div>

          {/* Danh sách khoản chi */}
          <div className="border-t border-[#f0f0f6] pt-4">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-[11.5px] font-extrabold uppercase tracking-wider text-[#6f7489]">
                Lịch sử khoản chi ({expenses.length})
              </span>
              <span className="rounded-lg bg-[#fff4ee] px-2.5 py-1 text-[11.5px] font-bold text-[#20243c]">
                Tổng chi:{" "}
                <span className="text-rose-600">{formatVnd(totalAmount)}</span>
              </span>
            </div>

            {isLoading ? (
              <div className="py-8">
                <LoadingSpinner size="md" text="Đang tải danh sách khoản chi..." />
              </div>
            ) : expenses.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#dfe1eb] bg-[#fcfcfe] py-7 text-center text-xs text-[#8c92a6]">
                Chưa có khoản chi nào được ghi nhận cho khu này.
              </div>
            ) : (
              <div className="max-h-56 space-y-2 overflow-y-auto pr-1 [scrollbar-width:thin] [scrollbar-color:#ffcfb5_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[#ffd0b8]">
                {expenses.map((item) => {
                  const isDeletingThis = deletingId === item.id && deleteMutation.isPending;
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#ebeaf2] bg-[#fbfbfe] px-3.5 py-2.5 transition-colors hover:border-[#ffcfb5] hover:bg-[#fffbf9]"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-bold text-[#20243c]">
                          {item.name}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[#8f95aa]">
                          <Calendar size={11} className="text-[#ff6d1b]" />
                          <span>{formatDateTime(item.createdAt)}</span>
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[13px] font-extrabold text-rose-600">
                          -{formatVnd(item.amount)}
                        </span>
                        <button
                          type="button"
                          title="Xóa khoản chi"
                          disabled={deleteMutation.isPending}
                          onClick={() => handleDelete(item.id)}
                          className="grid h-7.5 w-7.5 place-items-center rounded-lg text-[#8c92a6] transition-colors hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50 cursor-pointer"
                        >
                          {isDeletingThis ? (
                            <Loader2 size={13} className="animate-spin text-rose-600" />
                          ) : (
                            <Trash2 size={14} />
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Modal Footer */}
          <div className="flex items-center justify-end border-t border-[#f0f0f6] pt-3.5">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-8.5 items-center justify-center rounded-xl border border-[#e5e6ee] bg-white px-4 text-[12px] font-semibold text-[#54596e] transition hover:bg-[#f4f5f9] cursor-pointer"
            >
              Đóng
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
