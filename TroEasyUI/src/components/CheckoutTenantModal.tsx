import { useMemo, useState, useEffect } from "react";
import { AlertCircle, Crown, LogOut, X, Loader2, UserCheck, ShieldAlert } from "lucide-react";
import type { TenantResponse } from "../types/tenant.ts";

function getAvatarInitial(name?: string) {
    if (!name) return "?";
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
        return parts[parts.length - 1].charAt(0).toUpperCase();
    }
    return name.charAt(0).toUpperCase();
}

interface CheckoutTenantModalProps {
    isOpen: boolean;
    onClose: () => void;
    tenant: TenantResponse | null;
    allTenants: TenantResponse[];
    onConfirmCheckout: (tenantId: number, newRepresentativeId?: number) => Promise<void>;
    isSubmitting?: boolean;
}

export default function CheckoutTenantModal({
    isOpen,
    onClose,
    tenant,
    allTenants,
    onConfirmCheckout,
    isSubmitting = false,
}: CheckoutTenantModalProps) {
    const [selectedNewRepId, setSelectedNewRepId] = useState<number | null>(null);

    // Lọc danh sách những người ở cùng phòng (trừ người đang được chọn xóa)
    const otherRoommates = useMemo(() => {
        if (!tenant || !tenant.roomId) return [];
        return allTenants.filter(
            (t) => t.roomId === tenant.roomId && t.id !== tenant.id
        );
    }, [tenant, allTenants]);

    const isRep = Boolean(tenant?.isRepresentative);
    const hasOtherRoommates = otherRoommates.length > 0;
    // Bắt buộc chọn người đại diện mới khi người bị xóa là đại diện VÀ phòng vẫn còn người khác
    const needsNewRep = isRep && hasOtherRoommates;

    // Reset lựa chọn khi mở modal hoặc đổi khách
    useEffect(() => {
        if (isOpen) {
            setSelectedNewRepId(null);
        }
    }, [isOpen, tenant]);

    if (!isOpen || !tenant) return null;

    const canSubmit = !needsNewRep || selectedNewRepId !== null;

    const handleConfirm = async () => {
        if (!canSubmit || isSubmitting) return;
        await onConfirmCheckout(tenant.id, selectedNewRepId ?? undefined);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop làm mờ phía sau */}
            <div
                className="fixed inset-0 bg-black/45 backdrop-blur-[2px] transition-opacity"
                onClick={() => !isSubmitting && onClose()}
            />

            {/* Modal Card chuẩn phong cách TroEasy */}
            <div className="relative z-10 w-full max-w-[500px] rounded-[24px] bg-white shadow-2xl border border-[#ebeaf2] overflow-hidden transition-all animate-in fade-in zoom-in-95 duration-150">
                {/* Header */}
                <div className="flex items-center justify-between border-b border-[#f0f0f6] px-6 py-4.5 bg-white">
                    <div className="flex items-center gap-3">
                        <div
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${
                                needsNewRep
                                    ? "bg-[#fff4ee] text-[#ff6d1b]"
                                    : "bg-rose-50 text-rose-600"
                            }`}
                        >
                            {needsNewRep ? <Crown size={20} /> : <LogOut size={20} />}
                        </div>
                        <div>
                            <h2 className="text-base font-extrabold text-[#20243c]">
                                {needsNewRep ? "Chỉ định đại diện & Trả phòng" : "Xác nhận trả phòng"}
                            </h2>
                            <p className="mt-0.5 text-xs text-[#8c92a6]">
                                Khách: <strong className="text-[#20243c]">{tenant.fullName}</strong>
                                {tenant.roomName ? ` · Phòng ${tenant.roomName}` : ""}
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isSubmitting}
                        aria-label="Đóng"
                        className="flex h-8 w-8 items-center justify-center rounded-xl text-[#8c92a6] transition hover:bg-[#fff4ee] hover:text-[#ff6d1b] cursor-pointer disabled:opacity-50"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Body */}
                <div className="space-y-4 p-6">
                    {/* TRƯỜNG HỢP 1: Người xóa là đại diện VÀ phòng vẫn còn người khác ở lại */}
                    {needsNewRep ? (
                        <>
                            {/* Cảnh báo màu hổ phách/cam */}
                            <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/80 p-3.5 text-xs text-amber-900">
                                <AlertCircle size={17} className="mt-0.5 shrink-0 text-amber-600" />
                                <div className="space-y-1">
                                    <p className="font-bold">Cần chuyển giao quyền đại diện hợp đồng</p>
                                    <p className="text-[11.5px] text-amber-800 leading-relaxed">
                                        Khách <strong>{tenant.fullName}</strong> hiện là đại diện đứng tên phòng{" "}
                                        <strong>{tenant.roomName}</strong>. Vì phòng vẫn còn{" "}
                                        <strong>{otherRoommates.length} khách khác</strong> đang cư trú, vui lòng tích
                                        chọn 1 người làm đại diện mới trước khi hoàn tất trả phòng.
                                    </p>
                                </div>
                            </div>

                            {/* Danh sách người ở cùng phòng */}
                            <div>
                                <div className="mb-2 flex items-center justify-between text-xs font-bold text-[#3e435b]">
                                    <span>
                                        Chọn người đại diện mới <span className="text-rose-500">*</span>
                                    </span>
                                    <span className="text-[11px] font-semibold text-[#8c92a6]">
                                        {otherRoommates.length} người ở cùng
                                    </span>
                                </div>

                                <div className="max-h-56 space-y-2 overflow-y-auto pr-1 [scrollbar-width:thin] [scrollbar-color:#ffcfb5_transparent]">
                                    {otherRoommates.map((roommate) => {
                                        const isSelected = selectedNewRepId === roommate.id;
                                        return (
                                            <div
                                                key={roommate.id}
                                                onClick={() => setSelectedNewRepId(roommate.id)}
                                                className={`flex items-center justify-between rounded-xl border p-3 transition-all cursor-pointer ${
                                                    isSelected
                                                        ? "border-[#ff6d1b] bg-[#fff5ee] ring-2 ring-[#ff6d1b]/20 shadow-xs"
                                                        : "border-[#e5e6ee] bg-[#fcfcff] hover:border-[#ffcfb5] hover:bg-white"
                                                }`}
                                            >
                                                <div className="flex items-center gap-3 min-w-0">
                                                    {/* Radio Indicator */}
                                                    <div
                                                        className={`flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border transition-all ${
                                                            isSelected
                                                                ? "border-[#ff6d1b] bg-[#ff6d1b] text-white"
                                                                : "border-[#ccd0df] bg-white"
                                                        }`}
                                                    >
                                                        {isSelected && <div className="h-1.5 w-1.5 rounded-full bg-white" />}
                                                    </div>

                                                    {/* Avatar */}
                                                    <div
                                                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-white shadow-2xs ${
                                                            isSelected
                                                                ? "bg-gradient-to-tr from-[#ff6d1b] to-[#ffa066]"
                                                                : "bg-slate-400"
                                                        }`}
                                                    >
                                                        {getAvatarInitial(roommate.fullName)}
                                                    </div>

                                                    {/* Thông tin người thuê */}
                                                    <div className="min-w-0">
                                                        <p
                                                            className={`truncate text-[13px] font-bold ${
                                                                isSelected ? "text-[#ff6d1b]" : "text-[#20243c]"
                                                            }`}
                                                        >
                                                            {roommate.fullName}
                                                        </p>
                                                        <p className="flex items-center gap-2 text-[11px] text-[#70768c]">
                                                            {roommate.phone && <span>SĐT: {roommate.phone}</span>}
                                                            {roommate.cccd && <span>· CCCD: {roommate.cccd}</span>}
                                                        </p>
                                                    </div>
                                                </div>

                                                {isSelected ? (
                                                    <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[#ff6d1b] px-2 py-0.5 text-[10.5px] font-bold text-white">
                                                        <Crown size={11} /> Đại diện mới
                                                    </span>
                                                ) : (
                                                    <span className="shrink-0 text-[11px] font-semibold text-[#8c92a6]">
                                                        Chọn
                                                    </span>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </>
                    ) : (
                        /* TRƯỜNG HỢP 2: Người xóa KHÔNG phải đại diện HOẶC phòng chỉ còn duy nhất 1 người này */
                        <div className="space-y-3">
                            <div className="rounded-xl border border-slate-200 bg-[#fbfbfe] p-4 text-xs text-[#484e66] leading-relaxed">
                                <p className="text-[13px] font-bold text-[#20243c]">
                                    Bạn có chắc chắn muốn trả phòng cho khách này?
                                </p>
                                <p className="mt-1.5 text-[12px] text-[#697089]">
                                    Khách <strong className="text-[#20243c]">"{tenant.fullName}"</strong> sẽ được hoàn
                                    tất thủ tục cư trú và xóa hồ sơ khỏi{" "}
                                    <strong>Phòng {tenant.roomName || ""}</strong>.
                                </p>
                            </div>

                            {isRep && !hasOtherRoommates ? (
                                <div className="flex items-start gap-2.5 rounded-xl border border-blue-200 bg-blue-50/70 p-3 text-xs text-blue-900">
                                    <ShieldAlert size={16} className="mt-0.5 shrink-0 text-blue-600" />
                                    <p className="text-[11.5px] text-blue-800">
                                        Khách là người cư trú cuối cùng trong phòng. Sau khi trả phòng, trạng thái{" "}
                                        <strong>Phòng {tenant.roomName}</strong> sẽ tự động chuyển về{" "}
                                        <strong>"Trống"</strong>.
                                    </p>
                                </div>
                            ) : (
                                <div className="flex items-center gap-2 text-[11.5px] text-[#8c92a6]">
                                    <UserCheck size={14} className="text-emerald-500 shrink-0" />
                                    <span>
                                        Khách là người ở cùng. Người đại diện hợp đồng của phòng vẫn được giữ nguyên.
                                    </span>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Footer Actions */}
                    <div className="flex items-center justify-end gap-2 border-t border-[#f0f0f6] pt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={isSubmitting}
                            className="inline-flex h-10 items-center justify-center rounded-[10px] border border-[#e5e6ee] bg-white px-5 text-[13px] font-semibold text-[#525866] transition hover:bg-[#f6f7fb] cursor-pointer disabled:opacity-50"
                        >
                            Hủy
                        </button>
                        <button
                            type="button"
                            onClick={handleConfirm}
                            disabled={!canSubmit || isSubmitting}
                            className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-[10px] px-5 text-[13px] font-bold text-white shadow-sm transition cursor-pointer ${
                                !canSubmit || isSubmitting
                                    ? "bg-rose-300 cursor-not-allowed opacity-60"
                                    : "bg-rose-600 hover:bg-rose-700 active:scale-95"
                            }`}
                        >
                            {isSubmitting ? (
                                <>
                                    <Loader2 size={15} className="animate-spin" />
                                    <span>Đang xử lý...</span>
                                </>
                            ) : (
                                <>
                                    <LogOut size={15} />
                                    <span>Trả phòng</span>
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
