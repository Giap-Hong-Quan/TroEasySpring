import { useEffect, useMemo, useState } from "react";
import { Check, Loader2, Plus, Wrench, X } from "lucide-react";
import CustomSelect from "./CustomSelect.tsx";
import { useCreateMaintenance, useUpdateMaintenance } from "../hooks/useMaintenance.ts";
import type { MaintenanceResponse, MaintenanceStatus } from "../types/maintenance.ts";

const STATUS_OPTIONS = [
  { value: "open", label: "Chờ xử lý" },
  { value: "in_progress", label: "Đang sửa" },
  { value: "resolved", label: "Đã xong" },
];

interface AreaItem {
  id: number;
  name: string;
}

interface RoomItem {
  id: number;
  name?: string;
  code?: string;
  areaId: number;
  blockName?: string;
  row?: string;
}

interface CreateMaintenanceModalProps {
  open: boolean;
  onClose: () => void;
  areas?: AreaItem[];
  rooms?: RoomItem[];
  defaultAreaId?: string | number;
  editingTicket?: MaintenanceResponse | null;
}

export default function CreateMaintenanceModal({
  open,
  onClose,
  areas = [],
  rooms = [],
  defaultAreaId = "",
  editingTicket = null,
}: CreateMaintenanceModalProps) {
  const isEdit = Boolean(editingTicket);

  const createMutation = useCreateMaintenance();
  const updateMutation = useUpdateMaintenance();
  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  const [areaId, setAreaId] = useState("");
  const [roomId, setRoomId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<MaintenanceStatus>("open");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    if (!open) return;
    if (editingTicket) {
      setAreaId(String(editingTicket.areaId || ""));
      setRoomId(String(editingTicket.roomId || ""));
      setTitle(editingTicket.title || "");
      setDescription(editingTicket.description || "");
      setStatus(editingTicket.status || "open");
    } else {
      const nextArea =
        String(defaultAreaId) || String(areas[0]?.id || "");
      setAreaId(nextArea);
      setRoomId("");
      setTitle("");
      setDescription("");
      setStatus("open");
    }
    setErrorMessage("");
  }, [open, editingTicket, defaultAreaId, areas]);

  const areaRooms = useMemo(() => {
    if (!areaId) return rooms;
    return rooms.filter(
      (r) => String(r.areaId) === String(areaId)
    );
  }, [rooms, areaId]);

  if (!open) return null;

  const handleAreaChange = (nextAreaId: string) => {
    setAreaId(nextAreaId);
    setRoomId("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");

    if (!areaId) {
      setErrorMessage("Vui lòng chọn khu vực.");
      return;
    }
    if (!roomId) {
      setErrorMessage("Vui lòng chọn phòng.");
      return;
    }
    if (!title.trim()) {
      setErrorMessage("Vui lòng nhập tên bảo trì / sự cố.");
      return;
    }

    const payload = {
      areaId: Number(areaId),
      roomId: Number(roomId),
      title: title.trim(),
      description: description.trim(),
      status,
    };

    try {
      if (isEdit && editingTicket) {
        await updateMutation.mutateAsync({ id: editingTicket.id, data: payload });
      } else {
        await createMutation.mutateAsync(payload);
      }
      onClose();
    } catch {
      // Error is handled in mutation hooks
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        onClick={() => !isSubmitting && onClose?.()}
        className="absolute inset-0 bg-[#181b2e]/45 backdrop-blur-[2px]"
      />
      <section
        role="dialog"
        aria-modal="true"
        className="relative z-10 w-full max-w-md overflow-visible rounded-[20px] border border-[#e7e7ef] bg-white shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#eeeff6] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-[#fff4ee] text-[#ff6d1b]">
              <Wrench size={18} />
            </div>
            <div>
              <h2 className="text-[17px] font-extrabold text-[#20243c]">
                {isEdit ? "Cập nhật bảo trì" : "Thêm bảo trì mới"}
              </h2>
              <p className="mt-0.5 text-xs text-[#9298aa]">
                Nhập tên sự cố, mô tả và trạng thái xử lý
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="grid h-8 w-8 place-items-center rounded-lg text-[#8c92a6] hover:bg-[#fff4ee] hover:text-[#ff6d1b] cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          {errorMessage && (
            <div className="rounded-lg bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-600">
              {errorMessage}
            </div>
          )}

          {/* Khu vực & Phòng */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#3e435b]">
                Khu vực <span className="text-red-500">*</span>
              </label>
              <CustomSelect
                size="md"
                value={areaId}
                onChange={handleAreaChange}
                placeholder="-- Chọn khu --"
                options={areas.map((a) => ({
                  value: String(a.id),
                  label: a.name,
                }))}
                className="w-full"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#3e435b]">
                Phòng <span className="text-red-500">*</span>
              </label>
              <CustomSelect
                size="md"
                value={roomId}
                onChange={(val) => setRoomId(val)}
                placeholder="-- Chọn phòng --"
                options={areaRooms.map((r) => ({
                  value: String(r.id),
                  label: `${r.name || r.code || `Phòng ${r.id}`}${r.blockName || r.row ? ` · ${r.blockName || r.row}` : ""}`,
                }))}
                className="w-full"
              />
            </div>
          </div>

          {/* Tên bảo trì */}
          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#3e435b]">
              Tên bảo trì / sự cố <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="VD: Hỏng vòi nước, Điều hòa không lạnh..."
              className="h-10 w-full rounded-[10px] border border-[#e5e6ee] bg-white px-3 text-[13px] text-[#20243c] outline-none placeholder:text-[#a0a5b8] focus:border-[#ff6d1b] focus:ring-2 focus:ring-[#ff6d1b]/15"
            />
          </div>

          {/* Mô tả */}
          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#3e435b]">
              Mô tả
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Mô tả ngắn gọn tình trạng cần sửa chữa..."
              className="w-full rounded-[10px] border border-[#e5e6ee] bg-white px-3 py-2 text-[13px] text-[#20243c] outline-none placeholder:text-[#a0a5b8] focus:border-[#ff6d1b] focus:ring-2 focus:ring-[#ff6d1b]/15 resize-none"
            />
          </div>

          {/* Trạng thái */}
          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#3e435b]">
              Trạng thái
            </label>
            <CustomSelect
              size="md"
              value={status}
              onChange={(val) => setStatus(val as MaintenanceStatus)}
              options={STATUS_OPTIONS}
              className="w-full"
            />
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-2 border-t border-[#eeeff6] pt-4">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="inline-flex h-8 items-center justify-center rounded-[8px] border border-[#e5e6ee] bg-white px-3 text-[11.5px] font-semibold text-[#54596e] hover:bg-slate-50 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex h-8 items-center justify-center gap-1 rounded-[8px] bg-[#ff6d1b] px-3 text-[11.5px] font-semibold text-white hover:bg-[#e65c0e] disabled:opacity-60 cursor-pointer"
            >
              {isSubmitting ? (
                <Loader2 size={13} className="animate-spin" />
              ) : isEdit ? (
                <Check size={13} />
              ) : (
                <Plus size={13} />
              )}
              {isEdit ? "Lưu thay đổi" : "Tạo bảo trì"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
