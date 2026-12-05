import { useMemo, useState, useEffect } from "react";
import toast from "react-hot-toast";
import {
  X,
  Sparkles,
  Users,
  Phone,
  CreditCard,
  Layers,
  CalendarClock,
  Crown,
  DoorOpen,
  Trash2,
  TriangleAlert,
  Pencil,
  Check,
  Plus,
  Building2,
  Banknote,
  UserPlus,
  Wind,
  Flame,
  Wifi,
  Bed,
  Utensils,
  Laptop,
  Shirt,
  Tv,
  Box,
  FilePlus2,
  Eye,
  FileText,
} from "lucide-react";

// Hooks & Types của dự án TroEasy
import { useRoomDetail, useUpdateRoom, useDeleteRoom } from "../hooks/useRoom.ts";
import { useTenants } from "../hooks/useTenant.ts";
import { useContracts } from "../hooks/useContract.ts";
import { useBlocksByArea } from "../hooks/useBlock.ts";
import CreateTenantModal from "./CreateTenantModal.tsx";
import CreateContractModal from "./CreateContractModal.tsx";
import ContractDetailModal from "./ContractDetailModal.tsx";
import LoadingSpinner from "./LoadingSpinner.tsx";
import type { RoomResponse, RoomStatus } from "../types/room.ts";
import type { AreaResponse } from "../types/area.ts";
import type { TenantResponse } from "../types/tenant.ts";

// Cấu hình trạng thái phòng
const STATUS_CONFIG: Record<
  RoomStatus,
  { name: string; dot: string; badge: string }
> = {
  vacant: {
    name: "Trống",
    dot: "bg-rose-500",
    badge: "bg-white text-rose-700 border border-rose-100",
  },
  renting: {
    name: "Đang thuê",
    dot: "bg-emerald-500",
    badge: "bg-white text-emerald-700 border border-emerald-100",
  },
  deposit: {
    name: "Đã cọc",
    dot: "bg-[#ff6d1b]",
    badge: "bg-white text-[#ff6d1b] border border-[#ffd8c2]",
  },
  repair: {
    name: "Đang sửa",
    dot: "bg-amber-500",
    badge: "bg-white text-amber-700 border border-amber-100",
  },
  stop: {
    name: "Tạm ngưng",
    dot: "bg-slate-400",
    badge: "bg-white text-slate-700 border border-slate-100",
  },
};

const SUGGESTED_ASSETS = [
  "Điều hòa",
  "Bình nóng lạnh",
  "Tủ lạnh",
  "Gác lửng",
  "Kệ bếp",
  "Giường nệm",
  "Tủ quần áo",
  "Máy giặt",
  "Wifi",
  "Bàn làm việc",
];

// Hàm lấy icon phù hợp cho tiện ích nội thất
function getAssetIcon(name: string) {
  const lower = name.toLowerCase();
  if (lower.includes("điều hòa") || lower.includes("máy lạnh")) return Wind;
  if (lower.includes("nóng lạnh") || lower.includes("bình nước nóng")) return Flame;
  if (lower.includes("tủ lạnh")) return Box;
  if (lower.includes("wifi") || lower.includes("mạng")) return Wifi;
  if (lower.includes("giường") || lower.includes("nệm")) return Bed;
  if (lower.includes("bếp") || lower.includes("nấu")) return Utensils;
  if (lower.includes("bàn") || lower.includes("ghế")) return Laptop;
  if (lower.includes("tủ quần áo") || lower.includes("tủ")) return Shirt;
  if (lower.includes("tivi") || lower.includes("tv")) return Tv;
  return Sparkles;
}

const formatMoney = (value: number | string | null | undefined) => {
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

const getInitials = (name = "") => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  return parts.slice(-2).map((p) => p[0]).join("").toUpperCase();
};

interface InfoItemProps {
  icon: any;
  label: string;
  value: string;
  subvalue?: string;
}

function InfoItem({ icon: Icon, label, value, subvalue }: InfoItemProps) {
  return (
    <div className="flex items-start gap-2.5 rounded-xl border border-[#ebeaf2] bg-[#fbfbfe] px-3 py-2.5 transition hover:border-[#ffcfb5] hover:bg-[#fffbf9]">
      <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#fff4ee] text-[#ff6d1b]">
        <Icon size={14} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-bold uppercase tracking-wider text-[#8f95aa]">{label}</p>
        <p className="mt-0.5 truncate text-[12px] font-bold text-[#20243c]">{value}</p>
        {subvalue && <p className="mt-0.5 truncate text-[11px] text-[#8f95aa]">{subvalue}</p>}
      </div>
    </div>
  );
}

export interface RoomDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  room: RoomResponse | null;
  area?: AreaResponse | null;
  blockLabel?: string;
}

export default function RoomDetailModal({
  isOpen,
  onClose,
  room,
  area,
  blockLabel,
}: RoomDetailModalProps) {
  const roomId = room?.id;

  // 1. Lấy chi tiết phòng từ server
  const { data: fetchedRoom, isFetching: isFetchingRoom } = useRoomDetail(roomId);
  const currentRoom = fetchedRoom || room;

  // 2. Lấy danh sách khách thuê thuộc phòng này
  const { data: allTenants = [] } = useTenants();
  const roomTenants = useMemo(() => {
    if (!roomId) return [];
    return allTenants.filter((t: TenantResponse) => Number(t.roomId) === Number(roomId));
  }, [allTenants, roomId]);

  // 2b. Kiểm tra phòng đã có hợp đồng (active / draft) hay chưa
  const { data: allContracts = [] } = useContracts();
  const existingContract = useMemo(() => {
    if (!roomId) return null;
    return (
      allContracts.find(
        (c) =>
          Number(c.roomId) === Number(roomId) &&
          (c.status === "active" || c.status === "draft")
      ) || null
    );
  }, [allContracts, roomId]);
  const hasContract = Boolean(existingContract);

  // 3. Lấy danh sách dãy của khu để chọn khi sửa
  const areaId = area?.id || currentRoom?.areaId;
  const { data: blocks = [] } = useBlocksByArea(areaId);

  // Mutations
  const updateRoomMutation = useUpdateRoom();
  const deleteRoomMutation = useDeleteRoom();

  // State chế độ chỉnh sửa
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [editBlockId, setEditBlockId] = useState<number | null>(null);
  const [editPrice, setEditPrice] = useState("");
  const [editStatus, setEditStatus] = useState<RoomStatus>("vacant");
  const [editAssets, setEditAssets] = useState<string[]>([]);
  const [customAssetInput, setCustomAssetInput] = useState("");
  const [isConfirmDeleteOpen, setIsConfirmDeleteOpen] = useState(false);
  const [isAddTenantOpen, setIsAddTenantOpen] = useState(false);
  const [isCreateContractOpen, setIsCreateContractOpen] = useState(false);
  const [isContractDetailOpen, setIsContractDetailOpen] = useState(false);

  // Khóa cuộn trang và lắng nghe phím ESC để đóng
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (isConfirmDeleteOpen) {
          setIsConfirmDeleteOpen(false);
        } else if (isContractDetailOpen) {
          setIsContractDetailOpen(false);
        } else if (isCreateContractOpen) {
          setIsCreateContractOpen(false);
        } else if (isAddTenantOpen) {
          setIsAddTenantOpen(false);
        } else {
          onClose();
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
  }, [isOpen, onClose, isConfirmDeleteOpen, isAddTenantOpen, isCreateContractOpen, isContractDetailOpen]);

  // Reset & đồng bộ state khi mở hoặc phòng thay đổi
  useEffect(() => {
    if (isOpen && currentRoom) {
      setEditName(currentRoom.name || "");
      setEditBlockId(currentRoom.blockId || null);
      setEditPrice(String(currentRoom.price || ""));
      setEditStatus(currentRoom.status || "vacant");
      setEditAssets(Array.isArray(currentRoom.assets) ? [...currentRoom.assets] : []);
      setIsEditing(false);
      setCustomAssetInput("");
    }
  }, [isOpen, currentRoom]);

  const handleStartEditing = () => {
    if (!currentRoom) return;
    setEditName(currentRoom.name || "");
    setEditBlockId(currentRoom.blockId || null);
    setEditPrice(String(currentRoom.price || ""));
    setEditStatus(currentRoom.status || "vacant");
    setEditAssets(Array.isArray(currentRoom.assets) ? [...currentRoom.assets] : []);
    setIsEditing(true);
  };

  const handleCancelEditing = () => {
    setIsEditing(false);
  };

  const handleToggleAsset = (asset: string) => {
    setEditAssets((prev) =>
      prev.includes(asset) ? prev.filter((a) => a !== asset) : [...prev, asset]
    );
  };

  const handleAddCustomAsset = () => {
    const trimmed = customAssetInput.trim();
    if (!trimmed) return;
    if (!editAssets.includes(trimmed)) {
      setEditAssets((prev) => [...prev, trimmed]);
    }
    setCustomAssetInput("");
  };

  const handleSaveEdit = () => {
    if (!roomId) return;
    const trimmedName = editName.trim().toUpperCase();
    if (!trimmedName) {
      toast.error("Vui lòng nhập tên / số phòng.");
      return;
    }
    const priceNum = editPrice === "" ? 0 : Number(editPrice);
    if (Number.isNaN(priceNum) || priceNum <= 0) {
      toast.error("Giá phòng phải lớn hơn 0 VNĐ.");
      return;
    }
    if (!editBlockId) {
      toast.error("Vui lòng chọn dãy phòng.");
      return;
    }
    if (!areaId) {
      toast.error("Không tìm thấy khu vực của phòng này.");
      return;
    }

    updateRoomMutation.mutate(
      {
        id: roomId,
        data: {
          name: trimmedName,
          price: priceNum,
          status: editStatus,
          areaId,
          blockId: editBlockId,
          assets: editAssets,
        },
      },
      {
        onSuccess: () => {
          setIsEditing(false);
        },
      }
    );
  };

  const handleDeleteRoom = () => {
    if (!roomId) return;
    deleteRoomMutation.mutate(roomId, {
      onSuccess: () => {
        setIsConfirmDeleteOpen(false);
        onClose();
      },
    });
  };

  if (!isOpen || !currentRoom) return null;

  const statusInfo = STATUS_CONFIG[currentRoom.status] || STATUS_CONFIG.vacant;
  const currentBlockName =
    blockLabel ||
    currentRoom.blockName ||
    blocks.find((b) => b.id === currentRoom.blockId)?.name ||
    "Chưa phân dãy";
  const assets = Array.isArray(currentRoom.assets) ? currentRoom.assets : [];

  // Khách đại diện đứng đầu
  const sortedTenants = [...roomTenants].sort(
    (a, b) => Number(b.isRepresentative) - Number(a.isRepresentative)
  );
  const representativeTenant = sortedTenants.find((t) => t.isRepresentative);

  return (
    <>
      {/* ================= MODAL BACKDROP CHUẨN DỰ ÁN ================= */}
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#181b2e]/45 p-4 backdrop-blur-[2px]"
        onClick={onClose}
      >
        {/* ================= MODAL CONTAINER (BORDER-RADIUS 26PX LỚN & ĐỒNG BỘ DỰ ÁN) ================= */}
        <div
          className="relative w-full max-w-[820px] overflow-hidden rounded-[26px] border border-[#e7e7ef] bg-white shadow-2xl transition-all"
          onClick={(event) => event.stopPropagation()}
        >
          {/* Loading Overlay */}
          {(isFetchingRoom || updateRoomMutation.isPending) && (
            <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-white/80 backdrop-blur-[2px]">
              <LoadingSpinner size="lg" text="Đang tải dữ liệu phòng..." />
            </div>
          )}

          {/* ================= HEADER GRADIENT TÔNG CAM TROEASY CHUẨN ================= */}
          <div className="relative overflow-hidden bg-gradient-to-r from-[#ea5504] via-[#ff6d1b] to-[#ff8533] px-6 py-5 text-white">
            {/* Họa tiết mờ nhẹ tinh tế */}
            <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/12 blur-xl" />
            <div className="pointer-events-none absolute -bottom-10 right-28 h-32 w-32 rounded-full bg-white/10 blur-lg" />

            {/* Nút đóng (X) bấm tắt ngay lập tức */}
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng"
              className="absolute right-4.5 top-4.5 z-20 flex h-8 w-8 items-center justify-center rounded-xl bg-white/20 text-white shadow-xs backdrop-blur-sm transition-all hover:bg-white/35 hover:scale-105 active:scale-95 cursor-pointer"
            >
              <X size={18} />
            </button>

            <div className="relative flex flex-wrap items-center justify-between gap-4 pr-10">
              {/* Bên trái: Icon phòng + Tên phòng + Trạng thái + Khu vực */}
              <div className="flex items-center gap-3.5">
                <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl bg-white/20 ring-1 ring-white/30 shadow-xs backdrop-blur-sm">
                  <DoorOpen size={26} className="text-white" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-[21px] font-extrabold leading-tight tracking-tight text-white">
                      Phòng {isEditing ? editName || currentRoom.name : currentRoom.name}
                    </h2>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#20243c] shadow-2xs">
                      <span className={`h-1.5 w-1.5 rounded-full ${statusInfo.dot}`} />
                      {statusInfo.name}
                    </span>
                    {isEditing && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-300 px-2 py-0.5 text-[10px] font-extrabold text-amber-950 shadow-xs">
                        <Pencil size={10} /> Đang sửa
                      </span>
                    )}
                  </div>
                  <p className="mt-1 flex items-center gap-1.5 text-[12px] font-medium text-white/90">
                    <Building2 size={12} className="text-white/80" />
                    <span>{area?.name || currentRoom.areaName || "Khu trọ"}</span>
                    <span className="text-white/60">·</span>
                    <Layers size={12} className="text-white/80" />
                    <span>{currentBlockName}</span>
                  </p>
                </div>
              </div>

              {/* Bên phải: 2 Hộp Thống kê Nhanh (Giá thuê & Khách ở) */}
              <div className="flex items-center gap-2.5">
                <div className="rounded-xl border border-white/25 bg-white/18 px-3.5 py-2 backdrop-blur-sm">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-white/80">
                    Giá thuê
                  </p>
                  <p className="mt-0.5 text-sm font-extrabold text-white">
                    {formatMoney(isEditing ? editPrice : currentRoom.price)}
                    <span className="text-[10.5px] font-normal text-white/80"> /tháng</span>
                  </p>
                </div>
                <div className="rounded-xl border border-white/25 bg-white/18 px-3.5 py-2 text-center backdrop-blur-sm">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-white/80">
                    Đang ở
                  </p>
                  <p className="mt-0.5 text-sm font-extrabold text-white">
                    {sortedTenants.length} người
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* ================= BODY NỘI DUNG ================= */}
          <div className="grid grid-cols-1 gap-5 bg-white p-5 sm:p-6 md:grid-cols-5">
            {/* CỘT TRÁI: KHÁCH ĐANG CƯ TRÚ (CHIẾM 3 CỘT) */}
            <div className="flex flex-col space-y-3.5 md:col-span-3 min-h-0">
              <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
                <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#20243c]">
                  <Users size={15} className="text-[#ff6d1b]" />
                  Khách đang cư trú
                  <span className="rounded-md bg-[#fff2eb] px-1.5 py-0.5 text-[11px] font-bold text-[#ff6d1b]">
                    {sortedTenants.length}
                  </span>
                </h3>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (hasContract) {
                        setIsContractDetailOpen(true);
                      } else {
                        setIsCreateContractOpen(true);
                      }
                    }}
                    title={
                      existingContract
                        ? `Xem chi tiết hợp đồng ${existingContract.contractNumber}`
                        : "Tạo hợp đồng cho phòng này"
                    }
                    className="inline-flex h-7.5 items-center gap-1 rounded-lg border border-[#ffcfb5] bg-[#fff7f2] px-2.5 text-[11.5px] font-semibold text-[#ff6d1b] transition hover:bg-[#ffede2] active:scale-95 cursor-pointer"
                  >
                    {hasContract ? <Eye size={12} /> : <FilePlus2 size={12} />}
                    {hasContract ? "Xem hợp đồng" : "Tạo hợp đồng"}
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsAddTenantOpen(true)}
                    className="inline-flex h-7.5 items-center gap-1 rounded-lg bg-[#ff6d1b] px-2.5 text-[11.5px] font-semibold text-white shadow-2xs transition hover:bg-[#e65c0e] active:scale-95 cursor-pointer"
                  >
                    <UserPlus size={12} />
                    Thêm người
                  </button>
                </div>
              </div>

              {/* Cảnh báo chưa có người đại diện */}
              {sortedTenants.length > 0 && !representativeTenant && (
                <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/90 px-3 py-2 text-xs text-amber-900 shrink-0">
                  <TriangleAlert size={14} className="shrink-0 text-amber-600" />
                  <span className="font-semibold">
                    Phòng này hiện chưa có người đứng tên đại diện hợp đồng.
                  </span>
                </div>
              )}

              {/* Danh sách người thuê - Scroll gọn gàng bên trong */}
              {sortedTenants.length > 0 ? (
                <div className="max-h-[350px] overflow-y-auto pr-1.5 space-y-2.5 [scrollbar-width:thin] [scrollbar-color:#ffcfb5_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[#ffd0b8] hover:[&::-webkit-scrollbar-thumb]:bg-[#ff6d1b]">
                  {sortedTenants.map((tenant) => (
                    <div
                      key={tenant.id}
                      className={`rounded-xl border p-3 transition hover:shadow-xs ${
                        tenant.isRepresentative
                          ? "border-[#ffcfb5] bg-[#fffbf9]"
                          : "border-[#ebeaf2] bg-[#fbfbfe] hover:bg-white hover:border-[#ffcfb5]"
                      }`}
                    >
                      {/* Tên & Avatar */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-white shadow-2xs ${
                              tenant.isRepresentative
                                ? "bg-gradient-to-tr from-[#ff6d1b] to-[#ffa066]"
                                : "bg-gradient-to-tr from-slate-400 to-slate-500"
                            }`}
                          >
                            {getInitials(tenant.fullName)}
                          </div>

                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate text-[13px] font-bold text-[#20243c]">
                                {tenant.fullName}
                              </span>
                              {tenant.isRepresentative && (
                                <span className="inline-flex items-center gap-1 rounded-md bg-[#fff4dc] px-1.5 py-0.5 text-[9.5px] font-bold text-[#b9822f]">
                                  <Crown size={9} />
                                  Đại diện
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Quê quán */}
                        {tenant.address && (
                          <div className="shrink-0 text-right">
                            <p className="text-[10px] uppercase font-bold text-[#8f95aa]">Quê quán</p>
                            <p className="max-w-[120px] truncate text-xs font-bold text-[#20243c]">
                              {tenant.address}
                            </p>
                          </div>
                        )}
                      </div>

                      {/* Chi tiết phụ SĐT, CCCD, Ngày vào ở */}
                      <div className="mt-2.5 flex flex-wrap items-center gap-x-3.5 gap-y-1 border-t border-[#f0f0f6] pt-2 text-[11px] text-[#7d8398]">
                        <span className="inline-flex items-center gap-1">
                          <Phone size={11} className="text-[#9ea3b5]" />
                          <span className="font-semibold text-[#484d63]">{tenant.phone || "—"}</span>
                        </span>
                        {tenant.cccd && (
                          <span className="inline-flex items-center gap-1">
                            <CreditCard size={11} className="text-[#9ea3b5]" />
                            <span className="font-semibold text-[#484d63]">{tenant.cccd}</span>
                          </span>
                        )}
                        {tenant.startDate && (
                          <span className="inline-flex items-center gap-1">
                            <CalendarClock size={11} className="text-[#9ea3b5]" />
                            <span className="font-semibold text-[#484d63]">{formatDate(tenant.startDate)}</span>
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                /* Trạng thái chưa có người ở */
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#dfe1eb] bg-[#fcfcfe] px-4 py-10 text-center">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#fff2eb] text-[#ff6d1b]">
                    <Users size={20} />
                  </div>
                  <p className="mt-2.5 text-xs font-bold text-[#20243c]">Phòng chưa có người ở</p>
                  <p className="mt-0.5 text-[11px] text-[#8f95aa]">
                    Thêm người thuê vào danh sách để bắt đầu quản lý hồ sơ phòng này.
                  </p>
                  <button
                    type="button"
                    onClick={() => setIsAddTenantOpen(true)}
                    className="mt-3 inline-flex h-8 items-center gap-1.5 rounded-xl border border-[#ffcfb5] bg-[#fff7f2] px-3 text-[11.5px] font-bold text-[#ff6d1b] transition hover:bg-[#ffede2] cursor-pointer"
                  >
                    <UserPlus size={13} />
                    Thêm người thuê
                  </button>
                </div>
              )}
            </div>

            {/* CỘT PHẢI: THÔNG TIN PHÒNG & TIỆN ÍCH (CHIẾM 2 CỘT) */}
            <div className="space-y-4 md:col-span-2">
              {isEditing ? (
                /* ================= FORM SỬA TRỰC TIẾP ================= */
                <div className="space-y-3 rounded-2xl border border-[#ffcfb5] bg-[#fffbf9] p-3.5 shadow-2xs">
                  <div className="flex items-center justify-between border-b border-[#ffe8dc] pb-2">
                    <h4 className="flex items-center gap-1.5 text-[11.5px] font-extrabold uppercase tracking-wider text-[#ff6d1b]">
                      <Pencil size={12} />
                      Chỉnh sửa thông tin
                    </h4>
                    <button
                      type="button"
                      onClick={handleCancelEditing}
                      className="text-[11px] font-bold text-[#8c92a6] hover:text-[#20243c] cursor-pointer"
                    >
                      Hủy
                    </button>
                  </div>

                  {/* Tên phòng */}
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-[#4b5168]">
                      Tên / Mã phòng <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value.toUpperCase())}
                      placeholder="VD: P.101, P.202..."
                      className="h-8 w-full rounded-xl border border-[#e5e6ee] bg-white px-3 text-xs font-bold text-[#20243c] outline-none transition focus:border-[#ff6d1b]"
                    />
                  </div>

                  {/* Dãy phòng */}
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-[#4b5168]">
                      Dãy phòng <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={editBlockId || ""}
                      onChange={(e) => setEditBlockId(Number(e.target.value))}
                      className="h-8 w-full rounded-xl border border-[#e5e6ee] bg-white px-2.5 text-xs font-semibold text-[#20243c] outline-none transition focus:border-[#ff6d1b]"
                    >
                      <option value="" disabled>
                        -- Chọn dãy phòng --
                      </option>
                      {blocks.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Giá thuê */}
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-[#4b5168]">
                      Giá thuê cơ bản (VNĐ) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      value={editPrice}
                      onChange={(e) => setEditPrice(e.target.value)}
                      placeholder="VD: 3000000"
                      className="h-8 w-full rounded-xl border border-[#e5e6ee] bg-white px-3 text-xs font-bold text-[#20243c] outline-none transition focus:border-[#ff6d1b]"
                    />
                  </div>

                  {/* Trạng thái phòng */}
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-[#4b5168]">
                      Trạng thái phòng
                    </label>
                    <select
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value as RoomStatus)}
                      className="h-8 w-full rounded-xl border border-[#e5e6ee] bg-white px-2.5 text-xs font-semibold text-[#20243c] outline-none transition focus:border-[#ff6d1b]"
                    >
                      <option value="vacant">Trống</option>
                      <option value="renting">Đang thuê</option>
                      <option value="deposit">Đã cọc</option>
                      <option value="repair">Đang sửa</option>
                      <option value="stop">Tạm ngưng</option>
                    </select>
                  </div>

                  {/* Tiện ích */}
                  <div className="pt-1">
                    <label className="mb-1.5 block text-[11px] font-bold text-[#4b5168]">
                      Tiện ích & nội thất ({editAssets.length})
                    </label>
                    <div className="mb-2 flex flex-wrap gap-1.5">
                      {SUGGESTED_ASSETS.map((asset) => {
                        const isSelected = editAssets.includes(asset);
                        return (
                          <button
                            key={asset}
                            type="button"
                            onClick={() => handleToggleAsset(asset)}
                            className={`rounded-lg border px-2 py-0.5 text-[10.5px] font-semibold transition cursor-pointer ${
                              isSelected
                                ? "border-[#ff6d1b] bg-[#fff4ee] text-[#ff6d1b] font-bold"
                                : "border-[#e5e6ee] bg-white text-[#6b7280] hover:border-[#cfd3e4]"
                            }`}
                          >
                            {asset} {isSelected && "✓"}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={customAssetInput}
                        onChange={(e) => setCustomAssetInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleAddCustomAsset();
                          }
                        }}
                        placeholder="Thêm tiện ích khác..."
                        className="h-7 flex-1 rounded-lg border border-[#e5e6ee] bg-white px-2 text-[11px] outline-none focus:border-[#ff6d1b]"
                      />
                      <button
                        type="button"
                        onClick={handleAddCustomAsset}
                        className="inline-flex h-7 items-center gap-1 rounded-lg border border-[#ffcfb5] bg-[#fff7f2] px-2 text-[11px] font-bold text-[#ff6d1b] transition hover:bg-[#ffede2] cursor-pointer"
                      >
                        <Plus size={11} /> Thêm
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                /* ================= THÔNG TIN CƠ BẢN & TIỆN ÍCH ================= */
                <>
                  <div>
                    <h3 className="mb-2.5 text-[11px] font-extrabold uppercase tracking-[0.8px] text-[#8f95aa]">
                      Thông tin cơ bản
                    </h3>
                    <div className="space-y-2">
                      <InfoItem
                        icon={Banknote}
                        label="Giá thuê niêm yết"
                        value={`${formatMoney(currentRoom.price)} / tháng`}
                      />
                      <InfoItem icon={Layers} label="Dãy phòng" value={currentBlockName} />
                      <InfoItem
                        icon={Building2}
                        label="Khu trọ"
                        value={area?.name || currentRoom.areaName || "Khu trọ"}
                        subvalue={area?.address}
                      />
                      <InfoItem
                        icon={FileText}
                        label="Hợp đồng"
                        value={
                          existingContract
                            ? `${existingContract.contractNumber} (${existingContract.status === "active" ? "Đang hiệu lực" : "Bản nháp"})`
                            : "Chưa có hợp đồng"
                        }
                      />
                      <InfoItem
                        icon={CalendarClock}
                        label="Cập nhật gần nhất"
                        value={formatDate(currentRoom.updatedAt, true)}
                      />
                    </div>
                  </div>

                  <div>
                    <h3 className="mb-2 flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.8px] text-[#8f95aa]">
                      <Sparkles size={13} className="text-[#ff6d1b]" />
                      Tiện ích & nội thất ({assets.length})
                    </h3>
                    {assets.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {assets.map((item) => {
                          const Icon = getAssetIcon(item);
                          return (
                            <span
                              key={item}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#ffcfb5] bg-[#fff7f2] px-2.5 py-1 text-[11px] font-semibold text-[#e0580e] transition hover:border-[#ffb794]"
                            >
                              <Icon size={12} className="text-[#ff6d1b]" />
                              {item}
                            </span>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="rounded-lg border border-dashed border-[#dfe1eb] bg-[#fcfcfe] p-2.5 text-center text-[11px] text-[#8f95aa]">
                        Chưa thiết lập tiện ích cho phòng này.
                      </p>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* ================= FOOTER HÀNH ĐỘNG ================= */}
          <div className="flex items-center justify-between border-t border-[#f0f0f6] bg-[#fafafc] px-6 py-3.5">
            <div>
              {!isEditing ? (
                <button
                  type="button"
                  onClick={() => setIsConfirmDeleteOpen(true)}
                  className="inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-[#ffd0d6] bg-[#fff5f6] px-2.5 text-[11.5px] font-semibold text-[#dd5262] transition hover:bg-[#ffebee] hover:border-[#fca5af] cursor-pointer"
                >
                  <Trash2 size={13} />
                  Xóa phòng
                </button>
              ) : (
                <span className="text-[11px] font-medium text-[#8f95aa]">
                  * Nhấn Lưu thay đổi để hoàn tất cập nhật.
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {!isEditing ? (
                <>
                  <button
                    type="button"
                    onClick={handleStartEditing}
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
                    onClick={handleCancelEditing}
                    className="inline-flex h-8 items-center justify-center rounded-lg border border-[#e5e6ee] bg-white px-3.5 text-[11.5px] font-semibold text-[#54596e] transition hover:bg-[#f3f4f8] cursor-pointer"
                  >
                    Hủy
                  </button>
                  <button
                    type="button"
                    disabled={updateRoomMutation.isPending}
                    onClick={handleSaveEdit}
                    className="inline-flex h-8 items-center justify-center gap-1 rounded-lg bg-[#ff6d1b] px-3.5 text-[11.5px] font-semibold text-white transition hover:bg-[#e65c0e] disabled:opacity-60 cursor-pointer"
                  >
                    <Check size={13} />
                    {updateRoomMutation.isPending ? "Đang lưu..." : "Lưu thay đổi"}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ================= MODAL XÁC NHẬN XÓA PHÒNG ================= */}
      {isConfirmDeleteOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#181b2e]/55 p-4 backdrop-blur-2xs"
          onClick={() => !deleteRoomMutation.isPending && setIsConfirmDeleteOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-[24px] border border-[#e7e7ef] bg-white p-6 shadow-2xl text-center"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#ffedf0] text-[#dd5262]">
              <TriangleAlert size={24} />
            </div>
            <h3 className="mt-3.5 text-base font-extrabold text-[#20243c]">
              Xóa phòng {currentRoom.name}?
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#7d8398]">
              Phòng sẽ bị xóa vĩnh viễn khỏi {area?.name || "khu trọ"}.
              {sortedTenants.length > 0 && (
                <>
                  {" "}Hiện đang có{" "}
                  <span className="font-bold text-[#ff6d1b]">{sortedTenants.length} người thuê</span>{" "}
                  trong phòng này.
                </>
              )}
            </p>
            <div className="mt-5 flex gap-2">
              <button
                type="button"
                disabled={deleteRoomMutation.isPending}
                onClick={() => setIsConfirmDeleteOpen(false)}
                className="inline-flex h-8.5 flex-1 items-center justify-center rounded-xl border border-[#e5e6ee] bg-white text-[11.5px] font-semibold text-[#54596e] transition hover:bg-[#f6f7fb] disabled:opacity-50 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={deleteRoomMutation.isPending}
                onClick={handleDeleteRoom}
                className="inline-flex h-8.5 flex-1 items-center justify-center gap-1 rounded-xl bg-rose-600 text-[11.5px] font-semibold text-white shadow-xs transition hover:bg-rose-700 disabled:opacity-60 cursor-pointer"
              >
                <Trash2 size={13} />
                {deleteRoomMutation.isPending ? "Đang xóa..." : "Xóa phòng"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL THÊM KHÁCH THUÊ VÀO PHÒNG ================= */}
      <CreateTenantModal
        isOpen={isAddTenantOpen}
        onClose={() => setIsAddTenantOpen(false)}
        area={area}
        room={currentRoom}
      />

      {/* ================= MODAL TẠO HỢP ĐỒNG CHO PHÒNG ================= */}
      <CreateContractModal
        isOpen={isCreateContractOpen}
        onClose={() => setIsCreateContractOpen(false)}
        room={currentRoom}
        area={area}
        tenants={sortedTenants}
      />

      {/* ================= MODAL XEM CHI TIẾT HỢP ĐỒNG ================= */}
      <ContractDetailModal
        isOpen={isContractDetailOpen}
        onClose={() => setIsContractDetailOpen(false)}
        contract={existingContract}
      />
    </>
  );
}
