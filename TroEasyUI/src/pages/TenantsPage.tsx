import { useEffect, useMemo, useRef, useState } from "react";
import {
    Search,
    Phone,
    MapPin,
    Building2,
    Loader2,
    CreditCard,
    Crown,
    LogOut,
    Calendar,
    ChevronDown,
    Home,
} from "lucide-react";

// Hooks & Types của dự án TroEasy
import { useTenants, useDeleteTenant } from "../hooks/useTenant.ts";
import { useAreas } from "../hooks/useArea.ts";
import type { TenantResponse } from "../types/tenant.ts";
import type { AreaResponse } from "../types/area.ts";
import CheckoutTenantModal from "../components/CheckoutTenantModal.tsx";

// [TẠM COMMENT]: Các component modal dự án khác chưa có trong dự án TroEasy sẽ làm sau
// import SelectRepresentativeModal from "../components/SelectRepresentativeModal.jsx";
// import TenantDetailModal from "../components/TenantDetailModal.jsx";

function getAvatarInitial(name?: string) {
    if (!name) return "?";
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
        return parts[parts.length - 1].charAt(0).toUpperCase();
    }
    return name.charAt(0).toUpperCase();
}

interface TenantsPageProps {
    onViewTenant?: (tenant: TenantResponse) => void;
    onCheckoutTenant?: (tenant: TenantResponse) => void;
}

export default function TenantsPage({
    onViewTenant,
    onCheckoutTenant,
}: TenantsPageProps) {
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedAreaId, setSelectedAreaId] = useState<number | null>(null);
    const [areaQuery, setAreaQuery] = useState("");
    const [areaDropdownOpen, setAreaDropdownOpen] = useState(false);
    const [roleFilter, setRoleFilter] = useState<"all" | "rep" | "member">("all");
    const [tenantToCheckout, setTenantToCheckout] = useState<TenantResponse | null>(null);

    // [TẠM COMMENT]: State cho modal chi tiết & đổi đại diện (sẽ dùng khi tạo Modal)
    // const [selectedTenant, setSelectedTenant] = useState<TenantResponse | null>(null);
    // const [repPicker, setRepPicker] = useState<any>(null);

    const areaSelectRef = useRef<HTMLDivElement>(null);

    // Đóng dropdown khu vực khi click ra ngoài
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (areaSelectRef.current && !areaSelectRef.current.contains(event.target as Node)) {
                setAreaDropdownOpen(false);
            }
        };
        if (areaDropdownOpen) {
            document.addEventListener("mousedown", handleClickOutside);
        }
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [areaDropdownOpen]);

    // 1. Gọi hook lấy danh sách Khách thuê từ Backend TroEasy
    const {
        data: tenantsData = [],
        isLoading: isLoadingTenants,
        isError: isTenantsError,
    } = useTenants();

    // 2. Gọi hook lấy danh sách Khu vực
    const { data: areasData = [] } = useAreas();

    // 3. Hook xóa / trả phòng khách thuê
    const deleteTenantMutation = useDeleteTenant();

    // Xử lý mở modal xác nhận trả phòng
    const handleCheckoutTenant = (tenant: TenantResponse) => {
        if (onCheckoutTenant) {
            onCheckoutTenant(tenant);
            return;
        }
        setTenantToCheckout(tenant);
    };

    // Xác nhận trả phòng (kèm người đại diện mới nếu có)
    const handleConfirmCheckout = async (tenantId: number, newRepresentativeId?: number) => {
        await deleteTenantMutation.mutateAsync({
            id: tenantId,
            newRepresentativeId,
        });
        setTenantToCheckout(null);
    };

    // Thống kê vai trò người đại diện / ở cùng
    const roleCounts = useMemo(() => {
        const rep = tenantsData.filter((t: TenantResponse) => t.isRepresentative).length;
        const member = tenantsData.length - rep;
        return { all: tenantsData.length, rep, member };
    }, [tenantsData]);

    // Lọc danh sách hiển thị
    const filteredTenants = useMemo(() => {
        const query = searchTerm.trim().toLocaleLowerCase("vi");

        return tenantsData.filter((tenant: TenantResponse) => {
            // Lọc theo khu
            const matchesArea = selectedAreaId === null || tenant.areaId === selectedAreaId;

            // Lọc theo vai trò (Đại diện / Ở cùng)
            const matchesRole =
                roleFilter === "all" ||
                (roleFilter === "rep" && tenant.isRepresentative) ||
                (roleFilter === "member" && !tenant.isRepresentative);

            // Tìm kiếm đa năng: Tên, Phòng, SĐT, CCCD, Quê quán
            const searchableText = `${tenant.roomName || ""} ${tenant.fullName || ""} ${tenant.phone || ""} ${tenant.cccd || ""} ${tenant.address || ""}`
                .toLocaleLowerCase("vi");

            const matchesSearch = !query || searchableText.includes(query);

            return matchesArea && matchesRole && matchesSearch;
        });
    }, [tenantsData, searchTerm, selectedAreaId, roleFilter]);

    // Lọc danh sách khu vực trong combobox
    const filteredAreasList = useMemo(() => {
        if (!areaQuery.trim()) return areasData;
        const q = areaQuery.toLowerCase();
        return areasData.filter((a: AreaResponse) => a.name.toLowerCase().includes(q));
    }, [areasData, areaQuery]);

    return (
        <div className="w-full space-y-4 px-2 py-3 lg:px-4 lg:py-4">
            {/* Tiêu đề trang */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-[20px] font-extrabold tracking-tight text-[#20243c] sm:text-[22px]">
                        Danh sách khách thuê
                    </h1>
                    <p className="mt-0.5 text-xs text-[#8c92a6]">
                        Quản lý khách thuê và hồ sơ cư trú · <span className="font-semibold text-[#ff6d1b]">{tenantsData.length}</span> khách trong hệ thống
                    </p>
                </div>
            </div>

            {/* Thanh tìm kiếm & bộ lọc */}
            <div className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-[#ebeaf3] bg-white p-2.5 shadow-[0_2px_12px_rgba(31,33,87,0.02)]">
                {/* Ô tìm kiếm */}
                <div className="relative min-w-[240px] flex-1 sm:max-w-xs">
                    <Search
                        size={14}
                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#9da2b4]"
                    />
                    <input
                        type="text"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder="Tìm tên khách, phòng, SĐT, CCCD..."
                        className="h-9 w-full rounded-xl border border-[#e5e6ee] bg-[#f9f9fc] pl-9 pr-3 text-[12px] text-[#20243c] placeholder-[#9da2b4] transition focus:border-[#ff6d1b] focus:bg-white focus:outline-none"
                    />
                </div>

                {/* Dropdown Lọc theo khu trọ (tích hợp chuẩn dữ liệu TroEasy) */}
                <div ref={areaSelectRef} className="relative min-w-[180px]">
                    <div
                        onClick={() => setAreaDropdownOpen(!areaDropdownOpen)}
                        className="flex h-9 cursor-pointer items-center justify-between rounded-xl border border-[#e5e6ee] bg-[#f9f9fc] px-3 text-[12px] text-[#20243c] transition hover:border-[#ff6d1b]"
                    >
                        <span className="truncate">
                            {selectedAreaId !== null
                                ? areasData.find((a: AreaResponse) => a.id === selectedAreaId)?.name || "Khu vực"
                                : "Tất cả khu vực"}
                        </span>
                        <ChevronDown size={14} className="text-[#9da2b4]" />
                    </div>

                    {areaDropdownOpen && (
                        <div className="absolute left-0 top-10 z-20 w-60 rounded-xl border border-[#e8e9f0] bg-white p-1.5 shadow-xl">
                            <input
                                type="text"
                                value={areaQuery}
                                onChange={(e) => setAreaQuery(e.target.value)}
                                placeholder="Tìm khu vực..."
                                className="mb-1 h-8 w-full rounded-lg border border-[#e5e6ee] bg-[#f9f9fc] px-2 text-[11px] outline-none focus:border-[#ff6d1b]"
                            />
                            <div className="max-h-48 overflow-y-auto">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSelectedAreaId(null);
                                        setAreaDropdownOpen(false);
                                    }}
                                    className={`w-full rounded-lg px-2.5 py-1.5 text-left text-[11.5px] transition ${
                                        selectedAreaId === null
                                            ? "bg-[#fff4ee] font-bold text-[#ff6d1b]"
                                            : "hover:bg-[#f9f9fc] text-[#484d63]"
                                    }`}
                                >
                                    Tất cả khu vực
                                </button>
                                {filteredAreasList.map((area: AreaResponse) => (
                                    <button
                                        key={area.id}
                                        type="button"
                                        onClick={() => {
                                            setSelectedAreaId(area.id);
                                            setAreaDropdownOpen(false);
                                        }}
                                        className={`w-full rounded-lg px-2.5 py-1.5 text-left text-[11.5px] transition ${
                                            selectedAreaId === area.id
                                                ? "bg-[#fff4ee] font-bold text-[#ff6d1b]"
                                                : "hover:bg-[#f9f9fc] text-[#484d63]"
                                        }`}
                                    >
                                        {area.name}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* Lọc theo vai trò (Tất cả / Đại diện / Ở cùng) */}
                <div className="flex flex-wrap items-center gap-1 rounded-xl border border-[#e8e7f2] bg-[#f9f9fc] p-1">
                    {[
                        { value: "all", label: "Tất cả", count: roleCounts.all },
                        { value: "rep", label: "Đại diện", count: roleCounts.rep },
                        { value: "member", label: "Ở cùng", count: roleCounts.member },
                    ].map((opt) => {
                        const active = roleFilter === opt.value;
                        return (
                            <button
                                key={opt.value}
                                type="button"
                                onClick={() => setRoleFilter(opt.value as any)}
                                className={`inline-flex h-7 items-center gap-1.5 rounded-lg px-2.5 text-[11.5px] font-semibold transition ${
                                    active
                                        ? "bg-[#ff6d1b] text-white shadow-xs"
                                        : "text-[#5f657d] hover:bg-white hover:text-[#20243c]"
                                }`}
                            >
                                <span>{opt.label}</span>
                                <span
                                    className={`rounded-md px-1.5 py-0.2 text-[10px] font-bold ${
                                        active ? "bg-white/25 text-white" : "bg-[#fff2eb] text-[#ff6d1b]"
                                    }`}
                                >
                                    {opt.count}
                                </span>
                            </button>
                        );
                    })}
                </div>

                {/* Thống kê hiển thị */}
                <div className="ml-auto flex items-center gap-1.5 rounded-lg bg-[#fff4ee] px-2.5 py-1 text-[11px] font-semibold text-[#ff6d1b]">
                    <span>Hiển thị:</span>
                    <span className="font-bold">{filteredTenants.length}</span>
                    <span className="text-[#a0a5b8]">/ {tenantsData.length}</span>
                </div>
            </div>

            {/* Bảng danh sách khách thuê */}
            <div className="overflow-hidden rounded-2xl border border-[#ebeaf3] bg-white shadow-[0_4px_20px_rgba(31,33,87,0.03)]">
                {isLoadingTenants ? (
                    <div className="flex h-64 flex-col items-center justify-center gap-2">
                        <Loader2 className="animate-spin text-[#ff6d1b]" size={30} />
                        <p className="text-xs text-[#8c92a6]">Đang tải danh sách khách thuê...</p>
                    </div>
                ) : isTenantsError ? (
                    <div className="p-8 text-center text-xs text-[#dd5262]">
                        Không thể tải danh sách khách thuê. Vui lòng kiểm tra lại kết nối mạng hoặc server!
                    </div>
                ) : (
                    <div className="w-full overflow-x-auto">
                        <table className="w-full min-w-[860px] border-collapse text-left text-xs">
                            <thead>
                                <tr className="border-b border-[#ebeaf3] bg-[#fafafc]">
                                    <th className="px-4 py-3 text-[11px] font-extrabold uppercase tracking-wider text-[#8c92a6]">
                                        Phòng
                                    </th>
                                    <th className="px-4 py-3 text-[11px] font-extrabold uppercase tracking-wider text-[#8c92a6]">
                                        Khu vực / Dãy
                                    </th>
                                    <th className="px-4 py-3 text-[11px] font-extrabold uppercase tracking-wider text-[#8c92a6]">
                                        Khách thuê
                                    </th>
                                    <th className="px-4 py-3 text-[11px] font-extrabold uppercase tracking-wider text-[#8c92a6]">
                                        Số điện thoại
                                    </th>
                                    <th className="px-4 py-3 text-[11px] font-extrabold uppercase tracking-wider text-[#8c92a6]">
                                        Số CCCD
                                    </th>
                                    <th className="px-4 py-3 text-[11px] font-extrabold uppercase tracking-wider text-[#8c92a6]">
                                        Quê quán
                                    </th>
                                    <th className="px-4 py-3 text-[11px] font-extrabold uppercase tracking-wider text-[#8c92a6]">
                                        Ngày vào ở
                                    </th>
                                    <th className="px-4 py-3 text-right text-[11px] font-extrabold uppercase tracking-wider text-[#8c92a6]">
                                        Thao tác
                                    </th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-[#f2f3f8]">
                                {filteredTenants.map((tenant: TenantResponse) => (
                                    <tr
                                        key={tenant.id}
                                        className="group transition-colors hover:bg-[#fffdfb]"
                                    >
                                        {/* Phòng */}
                                        <td className="px-4 py-3.5">
                                            {tenant.roomName ? (
                                                <span className="inline-flex items-center gap-1 rounded-lg border border-[#ffcfb5]/80 bg-[#fff7f2] px-2.5 py-1 text-xs font-bold text-[#ff6d1b]">
                                                    <Home size={12} />
                                                    {tenant.roomName}
                                                </span>
                                            ) : (
                                                <span className="text-[11px] italic text-[#a4a9bc]">
                                                    Chưa gán
                                                </span>
                                            )}
                                        </td>

                                        {/* Khu vực / Dãy */}
                                        <td className="px-4 py-3.5 font-medium text-[#4b5168]">
                                            <div className="flex flex-col">
                                                <div className="flex items-center gap-1 text-[12px] font-semibold text-[#2b3046]">
                                                    <MapPin size={12} className="text-[#ff6d1b]" />
                                                    <span>{tenant.areaName || "—"}</span>
                                                </div>
                                                {tenant.blockName && (
                                                    <span className="text-[11px] text-[#9095aa] pl-4">
                                                        {tenant.blockName}
                                                    </span>
                                                )}
                                            </div>
                                        </td>

                                        {/* Khách thuê */}
                                        <td
                                            className="px-4 py-3.5 cursor-pointer"
                                            onClick={() => {
                                                if (onViewTenant) onViewTenant(tenant);
                                            }}
                                        >
                                            <div className="flex items-center gap-2.5 group/name">
                                                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-[#ff6d1b] to-[#ffa066] text-[11px] font-bold text-white shadow-xs transition group-hover/name:scale-110">
                                                    {getAvatarInitial(tenant.fullName)}
                                                </div>
                                                <div>
                                                    <div className="flex items-center gap-1.5">
                                                        <p className="font-bold text-[#20243c] group-hover/name:text-[#ff6d1b] transition-colors">
                                                            {tenant.fullName}
                                                        </p>
                                                        {tenant.isRepresentative && (
                                                            <span title="Người đại diện phòng">
                                                                <Crown size={12} className="shrink-0 text-[#f59e0b]" />
                                                            </span>
                                                        )}
                                                    </div>
                                                    <span className={`text-[10.5px] font-semibold ${tenant.isRepresentative ? "text-[#f59e0b]" : "text-[#9095aa]"}`}>
                                                        {tenant.isRepresentative ? "Đại diện hợp đồng" : "Ở cùng"}
                                                    </span>
                                                </div>
                                            </div>
                                        </td>

                                        {/* SĐT */}
                                        <td className="px-4 py-3.5 text-[#54596e]">
                                            {tenant.phone ? (
                                                <div className="flex items-center gap-1 font-mono text-[11.5px]">
                                                    <Phone size={12} className="text-[#a4a9bc]" />
                                                    <span>{tenant.phone}</span>
                                                </div>
                                            ) : (
                                                <span className="text-[#a4a9bc]">—</span>
                                            )}
                                        </td>

                                        {/* CCCD */}
                                        <td className="px-4 py-3.5 text-[#54596e]">
                                            {tenant.cccd ? (
                                                <div className="flex items-center gap-1 font-mono text-[11.5px]">
                                                    <CreditCard size={12} className="text-[#a4a9bc]" />
                                                    <span>{tenant.cccd}</span>
                                                </div>
                                            ) : (
                                                <span className="text-[#a4a9bc]">—</span>
                                            )}
                                        </td>

                                        {/* Quê quán */}
                                        <td className="px-4 py-3.5 text-[#4b5168]">
                                            <span>{tenant.address || "—"}</span>
                                        </td>

                                        {/* Ngày vào ở */}
                                        <td className="px-4 py-3.5 text-[#54596e]">
                                            {tenant.startDate ? (
                                                <div className="flex items-center gap-1 text-[11.5px]">
                                                    <Calendar size={12} className="text-[#a4a9bc]" />
                                                    <span>{tenant.startDate}</span>
                                                </div>
                                            ) : (
                                                <span className="text-[#a4a9bc]">—</span>
                                            )}
                                        </td>

                                        {/* Thao tác */}
                                        <td className="px-4 py-3.5 text-right">
                                            <div className="flex items-center justify-end gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        if (onViewTenant) onViewTenant(tenant);
                                                    }}
                                                    className="inline-flex h-8 items-center justify-center rounded-[8px] border border-[#e5e6ee] bg-white px-2.5 text-[11.5px] font-semibold text-[#54596e] transition-colors hover:border-[#ffcfb5] hover:bg-[#fff7f2] hover:text-[#ff6d1b]"
                                                >
                                                    Chi tiết
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() => handleCheckoutTenant(tenant)}
                                                    className="inline-flex h-8 items-center justify-center gap-1 rounded-[8px] border border-[#ffd0d6] bg-[#fff5f6] px-2.5 text-[11.5px] font-semibold text-[#dd5262] transition-colors hover:bg-[#ffebee] hover:border-[#fca5af]"
                                                >
                                                    <LogOut size={12} />
                                                    Trả phòng
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}

                                {filteredTenants.length === 0 && (
                                    <tr>
                                        <td colSpan={8} className="px-4 py-12 text-center">
                                            <div className="mx-auto flex max-w-xs flex-col items-center justify-center">
                                                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#fff4ee] text-[#ff6d1b]">
                                                    <Building2 size={24} />
                                                </div>
                                                <p className="mt-3 text-xs font-semibold text-[#20243c]">
                                                    Chưa có khách thuê nào
                                                </p>
                                                <p className="mt-1 text-[11px] text-[#9095aa]">
                                                    Không tìm thấy kết quả phù hợp với bộ lọc hiện tại.
                                                </p>
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Modal Trả phòng / Chuyển giao đại diện chuẩn TroEasy */}
            <CheckoutTenantModal
                isOpen={tenantToCheckout !== null}
                onClose={() => setTenantToCheckout(null)}
                tenant={tenantToCheckout}
                allTenants={tenantsData}
                onConfirmCheckout={handleConfirmCheckout}
                isSubmitting={deleteTenantMutation.isPending}
            />
        </div>
    );
}
