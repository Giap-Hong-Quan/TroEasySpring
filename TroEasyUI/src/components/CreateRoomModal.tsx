import { useEffect, useMemo, useRef, useState } from "react";
import { X, Plus, ChevronDown, Check } from "lucide-react";
import toast from "react-hot-toast";

// Hooks & Types của dự án TroEasy
import { useCreateRoom } from "../hooks/useRoom.ts";
import { useBlocksByArea, useCreateBlock } from "../hooks/useBlock.ts";
import { useAreas } from "../hooks/useArea.ts";
import CustomSelect from "./CustomSelect.tsx";
import type { RoomStatus } from "../types/room.ts";
import type { AreaResponse } from "../types/area.ts";
import type { BlockResponse } from "../types/block.ts";

const STATUS_OPTIONS: { value: RoomStatus; label: string }[] = [
    { value: "vacant", label: "Trống" },
    { value: "renting", label: "Đang thuê" },
    { value: "deposit", label: "Đã cọc" },
    { value: "repair", label: "Đang sửa" },
    { value: "stop", label: "Tạm ngưng" },
];

const SUGGESTED_ASSETS = [
    "Điều hòa",
    "Bình nóng lạnh",
    "Tủ lạnh",
    "Gác lửng",
    "Kệ bếp",
    "Giường nệm",
    "Tủ quần áo",
    "Wifi",
];

interface CreateRoomModalProps {
    isOpen: boolean;
    onClose: () => void;
    areas?: AreaResponse[];
    defaultAreaId?: number | string;
    defaultBlockId?: number | string;
}

export default function CreateRoomModal({
    isOpen,
    onClose,
    areas: initialAreas,
    defaultAreaId = "",
    defaultBlockId = "",
}: CreateRoomModalProps) {
    // 1. Lấy danh sách khu vực nếu không được truyền từ props
    const { data: fetchedAreas = [] } = useAreas();
    const areas = initialAreas && initialAreas.length > 0 ? initialAreas : fetchedAreas;

    // Khu vực được chọn
    const [areaId, setAreaId] = useState<number | null>(() => {
        if (defaultAreaId) return Number(defaultAreaId);
        return areas[0]?.id || null;
    });

    // Cập nhật khi defaultAreaId thay đổi hoặc modal mở
    useEffect(() => {
        if (isOpen) {
            if (defaultAreaId) {
                setAreaId(Number(defaultAreaId));
            } else if (areas[0]?.id) {
                setAreaId(areas[0].id);
            }
        }
    }, [isOpen, defaultAreaId, areas]);

    // 2. Lấy danh sách dãy phòng theo khu vực
    const { data: blocksData = [] } = useBlocksByArea(areaId || undefined);

    // Dãy phòng được chọn
    const [blockId, setBlockId] = useState<number | null>(() => {
        if (defaultBlockId) return Number(defaultBlockId);
        return null;
    });

    // Tự động chọn dãy đầu tiên nếu chưa chọn hoặc khi đổi khu
    useEffect(() => {
        if (defaultBlockId) {
            setBlockId(Number(defaultBlockId));
        } else if (blocksData.length > 0) {
            setBlockId(blocksData[0].id);
        } else {
            setBlockId(null);
        }
    }, [defaultBlockId, blocksData]);

    const blockDropdownRef = useRef<HTMLDivElement>(null);
    const [blockDropdownOpen, setBlockDropdownOpen] = useState(false);
    const [isAddingBlockInline, setIsAddingBlockInline] = useState(false);
    const [newBlockName, setNewBlockName] = useState("");

    // Form states
    const [name, setName] = useState("");
    const [price, setPrice] = useState("");
    const [status, setStatus] = useState<RoomStatus>("vacant");
    const [selectedAssets, setSelectedAssets] = useState<string[]>([]);
    const [customAsset, setCustomAsset] = useState("");
    const [errorMessage, setErrorMessage] = useState("");

    // Reset form khi modal đóng/mở
    useEffect(() => {
        if (isOpen) {
            setName("");
            setPrice("");
            setStatus("vacant");
            setSelectedAssets([]);
            setCustomAsset("");
            setErrorMessage("");
            setIsAddingBlockInline(false);
            setBlockDropdownOpen(false);
        }
    }, [isOpen]);

    // Đóng dropdown dãy khi click ra ngoài
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (blockDropdownRef.current && !blockDropdownRef.current.contains(event.target as Node)) {
                setBlockDropdownOpen(false);
                setIsAddingBlockInline(false);
            }
        };
        if (blockDropdownOpen) {
            document.addEventListener("mousedown", handleClickOutside);
        }
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [blockDropdownOpen]);

    const selectedArea = useMemo(
        () => areas.find((a: AreaResponse) => a.id === areaId) || null,
        [areas, areaId]
    );

    const selectedBlockObj = useMemo(
        () => blocksData.find((b: BlockResponse) => b.id === blockId) || null,
        [blocksData, blockId]
    );

    // 3. Mutation tạo dãy phòng nhanh ngay tại chỗ
    const createBlockMutation = useCreateBlock();

    const handleCreateInlineBlock = () => {
        const trimmed = newBlockName.trim();
        if (!trimmed) {
            toast.error("Vui lòng nhập tên dãy phòng.");
            return;
        }
        if (!areaId) {
            toast.error("Không xác định được khu vực.");
            return;
        }

        createBlockMutation.mutate(
            { areaId, name: trimmed },
            {
                onSuccess: (newBlock) => {
                    setBlockId(newBlock.id);
                    setNewBlockName("");
                    setIsAddingBlockInline(false);
                    setBlockDropdownOpen(false);
                },
            }
        );
    };

    // 4. Mutation tạo phòng mới
    const createRoomMutation = useCreateRoom();

    const toggleAsset = (assetName: string) => {
        setSelectedAssets((prev) =>
            prev.includes(assetName)
                ? prev.filter((item) => item !== assetName)
                : [...prev, assetName]
        );
    };

    const handleAddCustomAsset = () => {
        const trimmed = customAsset.trim();
        if (!trimmed) return;
        if (!selectedAssets.includes(trimmed)) {
            setSelectedAssets((prev) => [...prev, trimmed]);
        }
        setCustomAsset("");
    };

    const handleSubmit = (event: React.FormEvent) => {
        event.preventDefault();
        setErrorMessage("");

        if (!areaId) {
            setErrorMessage("Vui lòng chọn khu vực.");
            return;
        }
        if (!blockId) {
            setErrorMessage("Vui lòng chọn hoặc tạo dãy phòng.");
            return;
        }
        if (!name.trim()) {
            setErrorMessage("Vui lòng nhập tên / mã phòng.");
            return;
        }

        const roomPrice = price !== "" && !Number.isNaN(Number(price)) ? Number(price) : 0;

        createRoomMutation.mutate(
            {
                name: name.trim().toUpperCase(),
                price: roomPrice,
                status,
                areaId,
                blockId,
                assets: selectedAssets.length > 0 ? selectedAssets : undefined,
            },
            {
                onSuccess: () => {
                    onClose();
                },
                onError: (error: any) => {
                    const msg = error?.response?.data?.message || error?.message || "Tạo phòng thất bại.";
                    setErrorMessage(msg);
                },
            }
        );
    };

    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#181b2e]/45 p-4 backdrop-blur-[2px]"
            onClick={onClose}
        >
            <div
                className="relative w-full max-w-lg rounded-[20px] border border-[#e7e7ef] bg-white shadow-2xl overflow-visible"
                onClick={(event) => event.stopPropagation()}
            >
                {/* Modal Header */}
                <div className="flex items-center justify-between border-b border-[#eeeff6] px-6 py-4 rounded-t-[20px] bg-white">
                    <div>
                        <h2 className="text-lg font-extrabold text-[#20243c]">Thêm phòng mới</h2>
                        <p className="mt-0.5 text-xs text-[#9298aa]">Nhập thông tin phòng cho khu trọ</p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Đóng"
                        className="grid h-8 w-8 place-items-center rounded-lg text-[#8c92a6] transition-colors hover:bg-[#fff4ee] hover:text-[#ff6d1b] cursor-pointer"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Modal Form */}
                <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
                    {/* Khu vực (Cho phép chọn nếu mở từ toolbar chung, hoặc cố định nếu mở từ card khu) */}
                    <div>
                        <label className="mb-1.5 block text-xs font-bold text-[#3e435b]">
                            Khu vực <span className="text-red-500">*</span>
                        </label>
                        {defaultAreaId ? (
                            <div className="flex h-10 w-full items-center rounded-[10px] border border-[#e5e6ee] bg-[#f7f8fc] px-3 text-[13px] font-semibold text-[#20243c]">
                                {selectedArea?.name || `Khu vực #${defaultAreaId}`}
                            </div>
                        ) : (
                            <select
                                value={areaId || ""}
                                onChange={(e) => setAreaId(Number(e.target.value))}
                                className="flex h-10 w-full items-center rounded-[10px] border border-[#e5e6ee] bg-white px-3 text-[13px] font-semibold text-[#20243c] outline-none transition focus:border-[#ff6d1b] focus:ring-2 focus:ring-[#ff6d1b]/15"
                            >
                                {areas.map((a: AreaResponse) => (
                                    <option key={a.id} value={a.id}>
                                        {a.name}
                                    </option>
                                ))}
                            </select>
                        )}
                    </div>

                    {/* Mã phòng & Dãy phòng */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <label htmlFor="room-name" className="mb-1.5 block text-xs font-bold text-[#3e435b]">
                                Mã / Tên phòng <span className="text-red-500">*</span>
                            </label>
                            <input
                                id="room-name"
                                type="text"
                                value={name}
                                onChange={(event) => setName(event.target.value)}
                                placeholder="VD: P107"
                                required
                                className="h-10 w-full rounded-[10px] border border-[#e5e6ee] bg-white px-3 text-[13px] uppercase font-bold text-[#20243c] outline-none transition placeholder:normal-case placeholder:font-normal placeholder:text-[#a0a5b8] focus:border-[#ff6d1b] focus:ring-2 focus:ring-[#ff6d1b]/15"
                            />
                        </div>

                        {/* Select Dãy phòng + Thêm dãy ngay tại chỗ */}
                        <div className="relative" ref={blockDropdownRef}>
                            <label className="mb-1.5 block text-xs font-bold text-[#3e435b]">
                                Dãy phòng <span className="text-red-500">*</span>
                            </label>
                            <button
                                type="button"
                                onClick={() => setBlockDropdownOpen((prev) => !prev)}
                                className={`flex h-10 w-full items-center justify-between rounded-[10px] border bg-white px-3 text-left text-[13px] text-[#20243c] outline-none transition-colors cursor-pointer ${
                                    blockDropdownOpen
                                        ? "border-[#ff6d1b] ring-2 ring-[#ff6d1b]/15"
                                        : "border-[#e5e6ee] hover:border-[#ffcfb5]"
                                }`}
                            >
                                <span className={selectedBlockObj ? "text-[#20243c] font-medium" : "text-[#a0a5b8]"}>
                                    {selectedBlockObj ? selectedBlockObj.name : "-- Chọn dãy phòng --"}
                                </span>
                                <ChevronDown size={15} className={`text-[#8c92a6] transition-transform ${blockDropdownOpen ? "rotate-180 text-[#ff6d1b]" : ""}`} />
                            </button>

                            {blockDropdownOpen && (
                                <div className="absolute left-0 right-0 top-[68px] z-30 rounded-xl border border-[#ffcfb5]/80 bg-white p-1.5 shadow-xl shadow-orange-950/10 transition-all animate-in fade-in zoom-in-95">
                                    <div className="max-h-44 overflow-y-auto">
                                        {blocksData.length > 0 ? (
                                            blocksData.map((b: BlockResponse) => {
                                                const isSelected = b.id === blockId;
                                                return (
                                                    <button
                                                        key={b.id}
                                                        type="button"
                                                        onClick={() => {
                                                            setBlockId(b.id);
                                                            setBlockDropdownOpen(false);
                                                            setIsAddingBlockInline(false);
                                                        }}
                                                        className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[13px] transition-colors cursor-pointer ${
                                                            isSelected
                                                                ? "bg-[#fff4ee] font-semibold text-[#ff6d1b]"
                                                                : "text-[#3e435b] hover:bg-[#fffbf9] hover:text-[#ff6d1b]"
                                                        }`}
                                                    >
                                                        <span>{b.name}</span>
                                                        {isSelected && <Check size={14} className="text-[#ff6d1b]" />}
                                                    </button>
                                                );
                                            })
                                        ) : (
                                            <p className="px-3 py-2 text-xs text-[#9298aa]">
                                                Khu này chưa có dãy phòng nào.
                                            </p>
                                        )}
                                    </div>

                                    {/* Nút thêm dãy inline */}
                                    <div className="mt-1 border-t border-[#f5f5fa] pt-1.5">
                                        {!isAddingBlockInline ? (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setIsAddingBlockInline(true);
                                                    setNewBlockName(`Dãy ${blocksData.length + 1}`);
                                                }}
                                                className="flex w-full items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-bold text-[#ff6d1b] transition-colors hover:bg-[#fff4ee] cursor-pointer"
                                            >
                                                <Plus size={14} /> Thêm dãy mới
                                            </button>
                                        ) : (
                                            <div className="space-y-1.5 p-1">
                                                <input
                                                    type="text"
                                                    autoFocus
                                                    value={newBlockName}
                                                    onChange={(event) => setNewBlockName(event.target.value)}
                                                    onKeyDown={(event) => {
                                                        if (event.key === "Enter") {
                                                            event.preventDefault();
                                                            handleCreateInlineBlock();
                                                        }
                                                        if (event.key === "Escape") {
                                                            setIsAddingBlockInline(false);
                                                        }
                                                    }}
                                                    placeholder="Nhập tên dãy (VD: Dãy 3)"
                                                    className="h-8 w-full rounded-lg border border-[#e5e6ee] px-2.5 text-xs text-[#20243c] outline-none focus:border-[#ff6d1b] focus:ring-1 focus:ring-[#ff6d1b]/20"
                                                />
                                                <div className="flex items-center justify-end gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => setIsAddingBlockInline(false)}
                                                        className="h-7 rounded-md px-2 text-[11px] font-semibold text-[#70778d] hover:bg-slate-100 cursor-pointer"
                                                    >
                                                        Hủy
                                                    </button>
                                                    <button
                                                        type="button"
                                                        disabled={createBlockMutation.isPending}
                                                        onClick={handleCreateInlineBlock}
                                                        className="h-7 rounded-md bg-[#ff6d1b] px-2.5 text-[11px] font-bold text-white hover:bg-[#e65c0e] disabled:opacity-60 cursor-pointer"
                                                    >
                                                        {createBlockMutation.isPending ? "Đang lưu..." : "Lưu & chọn"}
                                                    </button>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Giá cơ bản & Trạng thái */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <label htmlFor="room-price" className="mb-1.5 block text-xs font-bold text-[#3e435b]">
                                Giá thuê cơ bản (VNĐ)
                            </label>
                            <input
                                id="room-price"
                                type="number"
                                min="0"
                                step="50000"
                                value={price}
                                onChange={(event) => setPrice(event.target.value)}
                                placeholder="VD: 3000000"
                                className="h-10 w-full rounded-[10px] border border-[#e5e6ee] bg-white px-3 text-[13px] text-[#20243c] outline-none transition placeholder:text-[#a0a5b8] focus:border-[#ff6d1b] focus:ring-2 focus:ring-[#ff6d1b]/15"
                            />
                        </div>

                        <div>
                            <label className="mb-1.5 block text-xs font-bold text-[#3e435b]">
                                Trạng thái
                            </label>
                            <CustomSelect
                                value={status}
                                onChange={(val) => setStatus(val as RoomStatus)}
                                options={STATUS_OPTIONS}
                                size="md"
                                className="w-full"
                            />
                        </div>
                    </div>

                    {/* Tiện ích / Tài sản phòng */}
                    <div>
                        <label className="mb-1.5 block text-xs font-bold text-[#3e435b]">
                            Tiện ích phòng
                        </label>
                        <div className="flex flex-wrap gap-1.5">
                            {SUGGESTED_ASSETS.map((asset) => {
                                const active = selectedAssets.includes(asset);
                                return (
                                    <button
                                        key={asset}
                                        type="button"
                                        onClick={() => toggleAsset(asset)}
                                        className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                                            active
                                                ? "border-[#ffcfb5] bg-[#fff4ee] text-[#ff6d1b] font-bold"
                                                : "border-[#e5e6ee] bg-[#fafaff] text-[#666b80] hover:bg-[#fffbf9] hover:text-[#ff6d1b]"
                                        }`}
                                    >
                                        {asset}
                                    </button>
                                );
                            })}
                        </div>

                        <div className="mt-2.5 flex gap-2">
                            <input
                                type="text"
                                value={customAsset}
                                onChange={(event) => setCustomAsset(event.target.value)}
                                onKeyDown={(event) => {
                                    if (event.key === "Enter") {
                                        event.preventDefault();
                                        handleAddCustomAsset();
                                    }
                                }}
                                placeholder="Thêm tiện ích khác..."
                                className="h-9 flex-1 rounded-[10px] border border-[#e5e6ee] bg-white px-3 text-xs text-[#20243c] outline-none placeholder:text-[#a0a5b8] transition focus:border-[#ff6d1b] focus:ring-2 focus:ring-[#ff6d1b]/15"
                            />
                            <button
                                type="button"
                                onClick={handleAddCustomAsset}
                                className="inline-flex h-9 items-center justify-center gap-1 rounded-[8px] border border-[#ffcfb5] bg-[#fff4ee] px-3 text-[11.5px] font-semibold text-[#ff6d1b] transition-colors hover:bg-[#ffeade] cursor-pointer"
                            >
                                <Plus size={13} /> Thêm
                            </button>
                        </div>

                        {selectedAssets.length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-1.5">
                                {selectedAssets.map((item) => (
                                    <span
                                        key={item}
                                        className="inline-flex items-center gap-1 rounded-full bg-[#fff4ee] border border-[#ffcfb5] px-2.5 py-1 text-[11px] font-semibold text-[#ff6d1b]"
                                    >
                                        {item}
                                        <button
                                            type="button"
                                            onClick={() => toggleAsset(item)}
                                            className="text-[#ff8533] hover:text-[#ea5504] cursor-pointer"
                                        >
                                            <X size={12} />
                                        </button>
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>

                    {errorMessage && (
                        <p className="rounded-lg bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-600">
                            {errorMessage}
                        </p>
                    )}

                    {/* Modal Footer */}
                    <div className="flex items-center justify-end gap-2 border-t border-[#eeeff6] pt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={createRoomMutation.isPending}
                            className="inline-flex h-8 items-center justify-center rounded-[8px] border border-[#e5e6ee] bg-white px-3 text-[11.5px] font-semibold text-[#54596e] transition-colors hover:bg-slate-50 cursor-pointer"
                        >
                            Hủy
                        </button>
                        <button
                            type="submit"
                            disabled={createRoomMutation.isPending}
                            className="inline-flex h-8 items-center justify-center gap-1 rounded-[8px] bg-[#ff6d1b] px-3 text-[11.5px] font-semibold text-white transition-colors hover:bg-[#e65c0e] active:scale-95 disabled:opacity-60 cursor-pointer shadow-xs"
                        >
                            <Plus size={13} />
                            {createRoomMutation.isPending ? "Đang tạo..." : "Tạo phòng"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
