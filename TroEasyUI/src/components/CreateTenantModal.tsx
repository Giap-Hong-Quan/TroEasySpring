import { useState, useEffect } from "react";
import {
  X,
  UserPlus,
  Phone,
  User,
  CreditCard,
  ShieldCheck,
  MapPin,
  Home,
  Check,
  Crown,
} from "lucide-react";
import toast from "react-hot-toast";

// Hooks & Types của TroEasy
import { useCreateTenant } from "../hooks/useTenant.ts";
import CustomDatePicker from "./CustomDatePicker.tsx";
import CustomSelect from "./CustomSelect.tsx";
import type { AreaResponse } from "../types/area.ts";
import type { RoomResponse } from "../types/room.ts";

function getTodayString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export interface CreateTenantModalProps {
  isOpen: boolean;
  onClose: () => void;
  area?: AreaResponse | null;
  room?: RoomResponse | null;
}

export default function CreateTenantModal({
  isOpen,
  onClose,
  area,
  room,
}: CreateTenantModalProps) {
  const roomId = room?.id;
  const roomName = room?.name || "";
  const areaName = area?.name || room?.areaName || "Khu trọ";

  // Form states
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [cccd, setCccd] = useState("");
  const [gender, setGender] = useState("Nam");
  const [address, setAddress] = useState("");
  const [startDate, setStartDate] = useState(getTodayString);
  const [isRepresentative, setIsRepresentative] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const createTenantMutation = useCreateTenant();

  // Khóa cuộn màn hình và bắt phím ESC để đóng
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleKeyDown);
      // Reset form khi mở
      setFullName("");
      setPhone("");
      setCccd("");
      setGender("Nam");
      setAddress("");
      setStartDate(getTodayString());
      setIsRepresentative(false);
      setErrorMessage("");
    }
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");

    if (!roomId) {
      setErrorMessage("Không xác định được phòng chỉ định.");
      return;
    }
    if (!fullName.trim()) {
      setErrorMessage("Vui lòng nhập họ và tên khách thuê.");
      return;
    }
    if (!phone.trim()) {
      setErrorMessage("Vui lòng nhập số điện thoại.");
      return;
    }

    createTenantMutation.mutate(
      {
        roomId,
        fullName: fullName.trim(),
        phone: phone.trim(),
        cccd: cccd.trim() || undefined,
        gender,
        address: address.trim() || undefined,
        startDate: startDate || getTodayString(),
        isRepresentative,
      },
      {
        onSuccess: () => {
          onClose();
        },
        onError: (error: any) => {
          const msg =
            error?.response?.data?.message ||
            error?.message ||
            "Không thể thêm khách thuê. Vui lòng thử lại.";
          setErrorMessage(msg);
          toast.error(msg);
        },
      }
    );
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[#181b2e]/45 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-[540px] rounded-[20px] border border-[#ebeaf2] bg-white shadow-2xl overflow-hidden transition-all"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Header Modal */}
        <div className="flex items-center justify-between border-b border-[#eeeff6] px-6 py-4.5 rounded-t-[20px] bg-white">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#fff4ee] text-[#ff6d1b]">
              <UserPlus size={20} />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-[#20243c]">
                Thêm khách vào {roomName ? `Phòng ${roomName}` : "phòng"}
              </h2>
              <p className="mt-0.5 text-xs text-[#8c92a6]">
                {areaName} · Nhập hồ sơ khách cư trú mới
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="flex h-8 w-8 items-center justify-center rounded-xl text-[#8c92a6] transition hover:bg-[#fff4ee] hover:text-[#ff6d1b] cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {errorMessage && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-600">
              {errorMessage}
            </div>
          )}

          {/* Khối gán phòng tự động */}
          <div className="flex items-center justify-between rounded-2xl border border-[#ffcfb5] bg-[#fffbf9] p-3.5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#fff4ee] text-[#ff6d1b]">
                <Home size={15} />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#ff6d1b]">
                  Phòng chỉ định
                </span>
                <p className="mt-0.5 text-xs font-bold text-[#20243c]">
                  {areaName} <span className="text-slate-400">›</span>{" "}
                  <span className="text-[#ff6d1b]">Phòng {roomName}</span>
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-[#ff6d1b] shadow-2xs border border-[#ffcfb5]/60">
              <ShieldCheck size={13} />
              <span>Tự động gán</span>
            </div>
          </div>

          {/* Họ và tên & Giới tính */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-bold text-[#3e435b]">
                Họ và tên khách <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <User
                  size={15}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#9da2b4]"
                />
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="VD: Nguyễn Văn An"
                  className="h-10 w-full rounded-[10px] border border-[#e5e6ee] bg-white pl-9.5 pr-3 text-[13px] text-[#20243c] outline-none transition placeholder:text-[#a0a5b8] focus:border-[#ff6d1b] focus:ring-2 focus:ring-[#ff6d1b]/15"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#3e435b]">
                Giới tính
              </label>
              <CustomSelect
                value={gender}
                onChange={setGender}
                size="md"
                options={[
                  { value: "Nam", label: "Nam" },
                  { value: "Nữ", label: "Nữ" },
                  { value: "Khác", label: "Khác" },
                ]}
                className="w-full"
              />
            </div>
          </div>

          {/* SĐT & Số CCCD */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#3e435b]">
                Số điện thoại <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Phone
                  size={15}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#9da2b4]"
                />
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="VD: 0912345678"
                  className="h-10 w-full rounded-[10px] border border-[#e5e6ee] bg-white pl-9.5 pr-3 text-[13px] text-[#20243c] outline-none transition placeholder:text-[#a0a5b8] focus:border-[#ff6d1b] focus:ring-2 focus:ring-[#ff6d1b]/15"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#3e435b]">
                Số CCCD / CMND
              </label>
              <div className="relative">
                <CreditCard
                  size={15}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#9da2b4]"
                />
                <input
                  type="text"
                  value={cccd}
                  onChange={(e) => setCccd(e.target.value)}
                  placeholder="VD: 04809800xxxx"
                  className="h-10 w-full rounded-[10px] border border-[#e5e6ee] bg-white pl-9.5 pr-3 text-[13px] text-[#20243c] outline-none transition placeholder:text-[#a0a5b8] focus:border-[#ff6d1b] focus:ring-2 focus:ring-[#ff6d1b]/15"
                />
              </div>
            </div>
          </div>

          {/* Quê quán & Ngày vào ở */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#3e435b]">
                Quê quán / Thường trú
              </label>
              <div className="relative">
                <MapPin
                  size={15}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#9da2b4]"
                />
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="VD: Đà Nẵng, Quảng Nam..."
                  className="h-10 w-full rounded-[10px] border border-[#e5e6ee] bg-white pl-9.5 pr-3 text-[13px] text-[#20243c] outline-none transition placeholder:text-[#a0a5b8] focus:border-[#ff6d1b] focus:ring-2 focus:ring-[#ff6d1b]/15"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#3e435b]">
                Ngày vào ở <span className="text-rose-500">*</span>
              </label>
              <CustomDatePicker
                value={startDate}
                onChange={setStartDate}
                placement="top"
                size="md"
                placeholder="Chọn ngày vào ở"
              />
            </div>
          </div>

          {/* Tùy chọn Đại diện hợp đồng */}
          <div className="rounded-[12px] border border-[#ebeaf2] bg-[#fbfbfe] p-3 transition hover:border-[#ffcfb5]">
            <label className="flex cursor-pointer items-center justify-between">
              <div className="flex items-center gap-2">
                <Crown size={15} className="text-[#f59e0b]" />
                <div>
                  <p className="text-xs font-bold text-[#20243c]">
                    Đại diện hợp đồng chính
                  </p>
                  <p className="text-[10.5px] text-[#8c92a6]">
                    Người đứng tên chính trong hợp đồng và liên hệ thanh toán
                  </p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={isRepresentative}
                onChange={(e) => setIsRepresentative(e.target.checked)}
                className="h-4.5 w-4.5 rounded border-slate-300 text-[#ff6d1b] focus:ring-[#ff6d1b] cursor-pointer"
              />
            </label>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-2 border-t border-[#f0f0f6] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-10 items-center justify-center rounded-[10px] border border-[#e5e6ee] bg-white px-5 text-[13px] font-semibold text-[#525866] transition hover:bg-[#f6f7fb] cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={createTenantMutation.isPending}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-[10px] bg-[#ff6d1b] px-5 text-[13px] font-bold text-white shadow-sm transition hover:bg-[#e65c0e] active:scale-95 disabled:opacity-50 cursor-pointer"
            >
              <Check size={15} />
              {createTenantMutation.isPending ? "Đang lưu..." : "Lưu khách thuê"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
