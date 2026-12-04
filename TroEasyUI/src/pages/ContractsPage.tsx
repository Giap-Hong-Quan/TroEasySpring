import { useMemo, useState } from "react";
import type { ElementType } from "react";
import {
  Search,
  FilePlus2,
  FileText,
  FileCheck2,
  CalendarClock,
  FileX2,
  MapPin,
  Crown,
} from "lucide-react";

// Hooks, Components & Types của dự án TroEasy
import AreaSearchDropdown from "../components/AreaSearchDropdown.tsx";
import RoomSearchDropdown from "../components/RoomSearchDropdown.tsx";
import LoadingSpinner from "../components/LoadingSpinner.tsx";
import { useContracts } from "../hooks/useContract.ts";
import { useAreas } from "../hooks/useArea.ts";
import { useRooms } from "../hooks/useRoom.ts";
// import { useTenants } from "../hooks/useTenant.ts";
import type { ContractResponse, ContractStatus } from "../types/contract.ts";
import type { RoomResponse } from "../types/room.ts";

// [TẠM COMMENT]: Các component modal chưa có trong dự án TroEasy, sẽ mở lại khi tạo Modal
// import CreateContractModal from "../components/CreateContractModal.tsx";
// import ContractDetailModal from "../components/ContractDetailModal.tsx";

const STATUS_TABS = [
  { value: "", label: "Tất cả" },
  { value: "active", label: "Đang hiệu lực" },
  { value: "expiring", label: "Sắp hết hạn" },
  { value: "expired", label: "Hết hạn" },
  { value: "terminated", label: "Đã thanh lý" },
  { value: "draft", label: "Nháp" },
];

const CONTRACT_STATUS: Record<
  ContractStatus,
  { label: string; dotClass: string; badgeClass: string }
> = {
  active: {
    label: "Đang hiệu lực",
    dotClass: "bg-[#168e70]",
    badgeClass: "border-[#b8e7d9] bg-[#e4f8f0] text-[#168e70]",
  },
  draft: {
    label: "Nháp",
    dotClass: "bg-[#d98218]",
    badgeClass: "border-[#f6dfbd] bg-[#fff3e4] text-[#bb833c]",
  },
  expired: {
    label: "Hết hạn",
    dotClass: "bg-[#df606d]",
    badgeClass: "border-[#f8d9dd] bg-[#fff0f0] text-[#df606d]",
  },
  terminated: {
    label: "Đã thanh lý",
    dotClass: "bg-[#8c92a6]",
    badgeClass: "border-[#dde0ea] bg-[#f4f5f9] text-[#6d7388]",
  },
};

function formatDate(dateStr?: string) {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function formatMoney(value?: number) {
  if (value === undefined || value === null) return "0 đ";
  return `${Number(value).toLocaleString("vi-VN")} đ`;
}

function daysUntil(dateStr?: string): number | null {
  if (!dateStr) return null;
  const parts = dateStr.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  const end = new Date(parts[0], parts[1] - 1, parts[2]);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.ceil((end.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

const isExpiring = (contract: ContractResponse) => {
  if (contract.status !== "active") return false;
  const remain = daysUntil(contract.endDate);
  return remain !== null && remain <= 30;
};

interface StatCardProps {
  icon: ElementType;
  label: string;
  value: number;
  tone: string;
}

function StatCard({ icon: Icon, label, value, tone }: StatCardProps) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-[#ebeaf3] bg-white p-3.5 shadow-[0_2px_12px_rgba(31,33,87,0.02)]">
      <div className={`grid h-10 w-10 place-items-center rounded-xl ${tone}`}>
        <Icon size={18} />
      </div>
      <div>
        <p className="text-[11px] font-semibold text-[#8c92a6]">{label}</p>
        <p className="text-lg font-extrabold leading-tight text-[#20243c]">{value}</p>
      </div>
    </div>
  );
}

export default function ContractsPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedArea, setSelectedArea] = useState("");
  const [selectedRoom, setSelectedRoom] = useState("");
  const [statusTab, setStatusTab] = useState("");

  // [TẠM COMMENT]: State mở Modal tạo & chi tiết hợp đồng (sẽ mở lại khi gắn Modal)
  // const [isCreateOpen, setIsCreateOpen] = useState(false);
  // const [selectedContract, setSelectedContract] = useState<ContractResponse | null>(null);

  // 1. Lấy danh sách Hợp đồng, Khu vực & Phòng bằng hook chuẩn TroEasy
  const { data: contracts = [], isLoading, isError } = useContracts();
  const { data: areas = [] } = useAreas();
  const { data: rooms = [] } = useRooms();

  // [TẠM COMMENT]: Dữ liệu khách dùng để truyền vào CreateContractModal
  // const { data: tenants = [] } = useTenants();

  const handleSelectArea = (areaId: string) => {
    setSelectedArea(areaId);
    if (areaId && selectedRoom) {
      const currentRoom = rooms.find((r) => String(r.id) === String(selectedRoom));
      if (currentRoom && String(currentRoom.areaId) !== String(areaId)) {
        setSelectedRoom("");
      }
    }
  };

  const handleSelectRoom = (roomId: string, roomObj: RoomResponse | null) => {
    setSelectedRoom(roomId);
    if (roomObj && String(selectedArea) !== String(roomObj.areaId)) {
      setSelectedArea(String(roomObj.areaId));
    }
  };
  // const busyRoomIds = useMemo(
  //   () => new Set(contracts.filter((c) => c.status === "active").map((c) => c.roomId)),
  //   [contracts]
  // );

  const stats = useMemo(
    () => ({
      total: contracts.length,
      active: contracts.filter((c) => c.status === "active").length,
      expiring: contracts.filter(isExpiring).length,
      closed: contracts.filter((c) => c.status === "expired" || c.status === "terminated").length,
    }),
    [contracts]
  );

  const filteredContracts = useMemo(() => {
    const query = searchTerm.trim().toLocaleLowerCase("vi");
    return contracts.filter((c) => {
      if (selectedArea && String(c.areaId) !== String(selectedArea)) return false;
      if (selectedRoom && String(c.roomId) !== String(selectedRoom)) return false;
      if (statusTab === "expiring" && !isExpiring(c)) return false;
      if (statusTab && statusTab !== "expiring" && c.status !== statusTab) return false;
      if (!query) return true;
      const text = `${c.contractNumber || ""} ${c.roomName || ""} ${c.tenantName || ""} ${c.tenantPhone || ""}`
        .toLocaleLowerCase("vi");
      return text.includes(query);
    });
  }, [contracts, searchTerm, selectedArea, selectedRoom, statusTab]);

  return (
    <div className="min-h-full space-y-4 text-[#20243c]">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[20px] font-extrabold tracking-[-0.5px] text-[#24283d]">
            Hợp đồng
          </h1>
          <p className="mt-0.5 text-[12px] text-[#969baa]">
            Quản lý hợp đồng thuê phòng, thời hạn và gia hạn
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            // [TẠM COMMENT]: Mở CreateContractModal khi đã tạo
            // setIsCreateOpen(true);
          }}
          className="inline-flex h-8 items-center justify-center gap-1 rounded-[8px] bg-[#ff6d1b] px-3 text-[11.5px] font-semibold text-white transition-colors hover:bg-[#e65c0e] cursor-pointer shadow-xs"
        >
          <FilePlus2 size={13} />
          Tạo hợp đồng
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          icon={FileText}
          label="Tổng hợp đồng"
          value={stats.total}
          tone="bg-[#fff4ee] text-[#ff6d1b]"
        />
        <StatCard
          icon={FileCheck2}
          label="Đang hiệu lực"
          value={stats.active}
          tone="bg-[#e3f8f0] text-[#159878]"
        />
        <StatCard
          icon={CalendarClock}
          label="Sắp hết hạn (≤30 ngày)"
          value={stats.expiring}
          tone="bg-[#fff2de] text-[#bf8a37]"
        />
        <StatCard
          icon={FileX2}
          label="Hết hạn / Thanh lý"
          value={stats.closed}
          tone="bg-[#edf0f4] text-[#7f8794]"
        />
      </div>

      {/* Filter bar */}
      <div className="space-y-2.5 rounded-2xl border border-[#ebeaf3] bg-white p-2.5 shadow-[0_2px_12px_rgba(31,33,87,0.02)]">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-[240px] flex-1 sm:max-w-xs">
            <Search
              size={14}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#9da2b4]"
            />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm mã HĐ, phòng, tên khách, SĐT..."
              className="h-9 w-full rounded-xl border border-[#e5e6ee] bg-[#f9f9fc] pl-9 pr-3 text-[12px] text-[#20243c] placeholder-[#9da2b4] transition focus:border-[#ff6d1b] focus:bg-white focus:outline-none"
            />
          </div>

          <AreaSearchDropdown
            areas={areas}
            selectedAreaId={selectedArea}
            onSelectArea={handleSelectArea}
            className="min-w-[180px]"
          />

          <RoomSearchDropdown
            rooms={rooms}
            areas={areas}
            selectedAreaId={selectedArea}
            selectedRoomId={selectedRoom}
            onSelectRoom={handleSelectRoom}
            className="min-w-[185px]"
          />

          <div className="ml-auto flex items-center gap-1.5 rounded-lg bg-[#fff4ee] px-2.5 py-1 text-[11px] font-semibold text-[#ff6d1b]">
            <span>Hiển thị:</span>
            <span className="font-bold">{filteredContracts.length}</span>
            <span className="text-[#8c92a6]">/ {contracts.length}</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setStatusTab(tab.value)}
              className={`rounded-lg border px-2.5 py-1 text-[11.5px] font-semibold transition cursor-pointer ${
                statusTab === tab.value
                  ? "border-[#ffcfb5] bg-[#fff4ee] text-[#ff6d1b]"
                  : "border-[#ececf3] bg-white text-[#6b7086] hover:border-[#ffcfb5]"
              }`}
            >
              {tab.label}
              {tab.value === "expiring" && stats.expiring > 0 && (
                <span className="ml-1 rounded bg-[#fff2de] px-1 text-[10px] font-bold text-[#bf8a37]">
                  {stats.expiring}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-[#ebeaf3] bg-white shadow-[0_4px_20px_rgba(31,33,87,0.03)]">
        {isLoading ? (
          <div className="flex h-64 items-center justify-center">
            <LoadingSpinner size="lg" text="Đang tải danh sách hợp đồng..." />
          </div>
        ) : isError ? (
          <div className="p-8 text-center text-xs text-[#dd5262]">
            Không thể tải danh sách hợp đồng. Vui lòng kiểm tra kết nối máy chủ!
          </div>
        ) : (
          <div className="w-full overflow-x-auto">
            <table className="w-full min-w-[860px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#ebeaf3] bg-[#fafafc]">
                  {[
                    "Mã hợp đồng",
                    "Phòng",
                    "Người đại diện",
                    "Thời hạn",
                    "Giá thuê",
                    "Tiền cọc",
                    "Trạng thái",
                  ].map((h) => (
                    <th
                      key={h}
                      className="px-4 py-3 text-[11px] font-extrabold uppercase tracking-wider text-[#8c92a6]"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f2f3f8]">
                {filteredContracts.map((c) => {
                  const status = CONTRACT_STATUS[c.status] || CONTRACT_STATUS.active;
                  const remain = daysUntil(c.endDate);
                  const expiring = isExpiring(c);
                  return (
                    <tr
                      key={c.id}
                      onClick={() => {
                        // [TẠM COMMENT]: Mở ContractDetailModal khi đã tạo
                        // setSelectedContract(c);
                      }}
                      className="cursor-pointer transition-colors hover:bg-[#fffaf7]"
                    >
                      <td className="px-4 py-3.5">
                        <p className="font-bold text-[#20243c]">{c.contractNumber}</p>
                        <p className="text-[10.5px] text-[#9095aa]">
                          Tạo {formatDate(c.createdAt)}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        {c.roomName ? (
                          <span className="inline-flex items-center rounded-lg bg-[#fff4ee] px-2.5 py-1 text-xs font-bold text-[#ff6d1b]">
                            {c.roomName}
                          </span>
                        ) : (
                          <span className="text-[11px] italic text-[#a4a9bc]">Đã xóa</span>
                        )}
                        <p className="mt-1 flex items-center gap-1 text-[10.5px] text-[#9095aa]">
                          <MapPin size={10} /> {c.areaName || "—"}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="flex items-center gap-1 font-bold text-[#20243c]">
                          <Crown size={11} className="text-[#b9822f]" />
                          {c.tenantName || "—"}
                        </p>
                        <p className="font-mono text-[10.5px] text-[#9095aa]">
                          {c.tenantPhone || ""}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-[#4b5168]">
                        <p className="font-semibold">
                          {formatDate(c.startDate)} → {formatDate(c.endDate)}
                        </p>
                        {c.status === "active" && remain !== null && (
                          <p
                            className={`text-[10.5px] font-semibold ${
                              expiring
                                ? remain < 0
                                  ? "text-[#d4515e]"
                                  : "text-[#bf8a37]"
                                : "text-[#9095aa]"
                            }`}
                          >
                            {remain < 0
                              ? `Quá hạn ${Math.abs(remain)} ngày`
                              : `Còn ${remain} ngày`}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 font-bold text-[#2b3046]">
                        {formatMoney(c.rentalPrice)}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-[#54596e]">
                        {formatMoney(c.deposit)}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10.5px] font-semibold ${status.badgeClass}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${status.dotClass}`} />
                          {status.label}
                        </span>
                      </td>
                    </tr>
                  );
                })}

                {filteredContracts.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center">
                      <div className="mx-auto flex max-w-xs flex-col items-center">
                        <div className="grid h-12 w-12 place-items-center rounded-2xl bg-[#fff4ee] text-[#ff6d1b]">
                          <FileText size={24} />
                        </div>
                        <p className="mt-3 text-xs font-semibold text-[#20243c]">
                          Chưa có hợp đồng nào
                        </p>
                        <p className="mt-1 text-[11px] text-[#9095aa]">
                          Bấm &ldquo;Tạo hợp đồng&rdquo; để lập hợp đồng thuê phòng đầu tiên.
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

      {/* [TẠM COMMENT]: Gắn Modal tạo & chi tiết hợp đồng sau khi hoàn thiện UI Modal */}
      {/* <CreateContractModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        areas={areas}
        rooms={rooms}
        tenants={tenants}
        busyRoomIds={busyRoomIds}
      />

      <ContractDetailModal
        isOpen={Boolean(selectedContract)}
        onClose={() => setSelectedContract(null)}
        contract={selectedContract}
      /> */}
    </div>
  );
}
