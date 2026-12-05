import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowUpRight,
  Home,
  TrendingUp,
  Wallet,
  Wrench,
  Zap,
  Droplets,
  Users,
  FileCheck2,
  CalendarClock,
  Building2,
  CheckCircle2,
} from "lucide-react";

import AreaSearchDropdown from "../components/AreaSearchDropdown.tsx";
import CustomSelect from "../components/CustomSelect.tsx";
import LoadingSpinner from "../components/LoadingSpinner.tsx";
import { useAreas } from "../hooks/useArea.ts";
import { useDashboardOverview } from "../hooks/useDashboard.ts";

function formatMoney(value?: number | string | null) {
  return `${Math.round(Number(value) || 0).toLocaleString("vi-VN")} đ`;
}

function formatCompactMoney(value?: number | string | null) {
  const num = Number(value) || 0;
  const abs = Math.abs(num);
  if (abs >= 1_000_000_000) {
    return `${(num / 1_000_000_000).toFixed(2).replace(/\.00$/, "")} tỷ`;
  }
  if (abs >= 1_000_000) {
    return `${(num / 1_000_000).toFixed(2).replace(/\.?0+$/, "")} tr`;
  }
  return `${Math.round(num).toLocaleString("vi-VN")} đ`;
}

function daysUntil(dateStr?: string | null) {
  if (!dateStr) return null;
  const target = new Date(dateStr);
  if (Number.isNaN(target.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  target.setHours(0, 0, 0, 0);
  return Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const now = useMemo(() => new Date(), []);
  const [month, setMonth] = useState(() => now.getMonth() + 1);
  const [year, setYear] = useState(() => now.getFullYear());
  const [selectedAreaId, setSelectedAreaId] = useState("");

  const { data: areas = [] } = useAreas();
  const { data: overview, isLoading, isError } = useDashboardOverview({
    areaId: selectedAreaId ? Number(selectedAreaId) : undefined,
    month,
    year,
  });

  const monthOptions = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => ({
        value: String(i + 1),
        label: `Tháng ${i + 1}`,
      })),
    []
  );

  const yearOptions = useMemo(
    () =>
      [2025, 2026, 2027].map((y) => ({
        value: String(y),
        label: `Năm ${y}`,
      })),
    []
  );

  const totalRooms = overview?.totalRooms ?? 0;
  const rentingRooms = overview?.rentingRooms ?? 0;
  const occupancyRate = overview?.occupancyRate ?? 0;
  const utilityProgress =
    rentingRooms > 0
      ? Math.min(Math.round(((overview?.utilityRecordedRooms ?? 0) * 100) / rentingRooms), 100)
      : 0;

  return (
    <div className="space-y-5 text-[#20243c]">
      {/* 1. HERO BANNER CAM TROEASY */}
      <div className="relative overflow-hidden rounded-[24px] bg-gradient-to-r from-[#ea5504] via-[#ff6d1b] to-[#ff8533] p-6 text-white shadow-[0_12px_36px_rgba(255,109,27,0.22)] md:p-7">
        <div className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full bg-white/12 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-16 right-36 h-48 w-48 rounded-full bg-[#b83f00]/20 blur-xl" />

        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/18 px-3 py-1 text-[11px] font-bold tracking-wider text-white backdrop-blur-md">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
              KHÔNG GIAN QUẢN LÝ TROEASY
            </span>

            <h1 className="mt-3 text-2xl font-black tracking-tight text-white sm:text-[28px]">
              Vận hành khu trọ, gọn nhẹ mỗi ngày.
            </h1>

            <p className="mt-1.5 text-xs leading-relaxed text-white/85 sm:text-[13.5px]">
              Theo dõi tỷ lệ lấp đầy, hợp đồng, điện nước, chi phí và bảo trì theo thời gian thực.
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => navigate("/rooms")}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-white px-4 text-xs font-bold text-[#ea5504] shadow-sm transition hover:bg-white/92 active:scale-95 cursor-pointer"
              >
                Xem sơ đồ phòng
                <ArrowUpRight size={14} />
              </button>
              <button
                type="button"
                onClick={() => navigate("/utilities")}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-white/18 px-4 text-xs font-bold text-white backdrop-blur-sm transition hover:bg-white/28 active:scale-95 cursor-pointer"
              >
                <Zap size={14} />
                Chốt điện nước
              </button>
              <button
                type="button"
                onClick={() => navigate("/contracts")}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-white/18 px-4 text-xs font-bold text-white backdrop-blur-sm transition hover:bg-white/28 active:scale-95 cursor-pointer"
              >
                <FileCheck2 size={14} />
                Hợp đồng ({overview?.activeContracts ?? 0})
              </button>
            </div>
          </div>

          {/* Card tỷ lệ lấp đầy thực tế */}
          <div className="flex shrink-0 items-center gap-4 rounded-2xl border border-white/20 bg-white/12 p-4 backdrop-blur-md sm:p-5">
            <div className="relative flex h-16 w-16 items-center justify-center">
              <svg className="h-full w-full -rotate-90" viewBox="0 0 36 36">
                <path
                  className="text-white/20"
                  strokeWidth="3.2"
                  stroke="currentColor"
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
                <path
                  className="text-white transition-all duration-500 ease-out"
                  strokeDasharray={`${occupancyRate}, 100`}
                  strokeLinecap="round"
                  strokeWidth="3.2"
                  stroke="currentColor"
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
              </svg>
              <span className="absolute text-xs font-extrabold text-white">
                {occupancyRate}%
              </span>
            </div>

            <div>
              <p className="text-[11px] font-medium text-white/80">Tỷ lệ lấp đầy</p>
              <p className="text-base font-black text-white">
                {rentingRooms}/{totalRooms} phòng
              </p>
              <p className="mt-0.5 flex items-center gap-1 text-[11px] text-white/80">
                <Users size={11} />
                <span>{overview?.totalTenants ?? 0} khách đang ở</span>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 2. HEADER & BỘ LỌC KỲ THỐNG KÊ */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-[18px] font-extrabold tracking-tight text-[#20243c]">
            Tổng quan hoạt động
          </h2>
          <p className="mt-0.5 text-[12px] text-[#8c92a6]">
            Tháng {month}/{year} · Số liệu tổng hợp từ cơ sở dữ liệu
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <AreaSearchDropdown
            areas={areas}
            selectedAreaId={selectedAreaId}
            onSelectArea={(aId) => setSelectedAreaId(aId)}
            className="min-w-[180px]"
          />
          <CustomSelect
            size="sm"
            value={String(month)}
            onChange={(val) => setMonth(Number(val))}
            options={monthOptions}
            className="w-[112px]"
          />
          <CustomSelect
            size="sm"
            value={String(year)}
            onChange={(val) => setYear(Number(val))}
            options={yearOptions}
            className="w-[108px]"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="flex h-64 items-center justify-center rounded-2xl border border-[#ebeaf3] bg-white">
          <LoadingSpinner size="lg" text="Đang tổng hợp số liệu thống kê..." />
        </div>
      ) : isError || !overview ? (
        <div className="rounded-2xl border border-[#ffd0d6] bg-white p-8 text-center text-xs font-semibold text-[#dd5262]">
          Không thể tải dữ liệu tổng quan. Vui lòng kiểm tra kết nối máy chủ!
        </div>
      ) : (
        <>
          {/* 3. 4 CARDS THỐNG KÊ CHÍNH */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {/* Card 1: Phòng đang thuê */}
            <div className="flex flex-col justify-between rounded-2xl border border-[#ebeaf3] bg-white p-5 shadow-[0_4px_20px_rgba(31,33,87,0.02)] transition hover:border-[#ffcfb5]">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#8c92a6]">
                    Phòng đang thuê
                  </span>
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#fff4ee] text-[#ff6d1b]">
                    <Home size={18} />
                  </div>
                </div>
                <div className="mt-2.5 flex items-baseline gap-1">
                  <span className="text-2xl font-black text-[#20243c]">
                    {overview.rentingRooms}
                  </span>
                  <span className="text-base font-extrabold text-[#8c92a6]">
                    /{overview.totalRooms}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-[#8c92a6]">
                  Trống <strong className="text-rose-600">{overview.vacantRooms}</strong> · Đã cọc{" "}
                  <strong className="text-[#ff6d1b]">{overview.depositRooms}</strong>
                </p>
              </div>
              <div className="mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-[#f0f0f7]">
                <div
                  className="h-full rounded-full bg-[#ff6d1b] transition-all duration-500"
                  style={{ width: `${overview.occupancyRate}%` }}
                />
              </div>
            </div>

            {/* Card 2: Dự kiến thu trong kỳ */}
            <div className="flex flex-col justify-between rounded-2xl border border-[#ebeaf3] bg-white p-5 shadow-[0_4px_20px_rgba(31,33,87,0.02)] transition hover:border-[#ffcfb5]">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#8c92a6]">
                    Ước tính thu T{month}/{year}
                  </span>
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                    <TrendingUp size={18} />
                  </div>
                </div>
                <div className="mt-2.5">
                  <span
                    className="text-2xl font-black text-[#20243c]"
                    title={formatMoney(overview.estimatedRevenue)}
                  >
                    {formatCompactMoney(overview.estimatedRevenue)}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-[#8c92a6]">
                  Phòng HĐ:{" "}
                  <strong className="text-[#159878]">
                    {formatCompactMoney(overview.totalContractRent)}
                  </strong>{" "}
                  · ĐN:{" "}
                  <strong className="text-[#ff6d1b]">
                    {formatCompactMoney(overview.totalUtilityAmount)}
                  </strong>
                </p>
              </div>
              <p className="mt-3 text-[11px] text-[#9298aa]">
                Từ {overview.activeContracts} hợp đồng hiệu lực
              </p>
            </div>

            {/* Card 3: Chi phí & Lợi nhuận ước tính */}
            <div className="flex flex-col justify-between rounded-2xl border border-[#ebeaf3] bg-white p-5 shadow-[0_4px_20px_rgba(31,33,87,0.02)] transition hover:border-[#ffcfb5]">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#8c92a6]">
                    Chênh lệch thu - chi T{month}/{year}
                  </span>
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#fff4ee] text-[#ff6d1b]">
                    <Wallet size={18} />
                  </div>
                </div>
                <div className="mt-2.5">
                  <span
                    className={`text-2xl font-black ${
                      overview.estimatedProfit >= 0 ? "text-[#20243c]" : "text-rose-600"
                    }`}
                    title={formatMoney(overview.estimatedProfit)}
                  >
                    {formatCompactMoney(overview.estimatedProfit)}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-[#8c92a6]">
                  Khoản chi T{month}:{" "}
                  <strong className="text-rose-600">
                    {formatMoney(overview.totalExpenseAmount)}
                  </strong>
                </p>
              </div>
              <p className="mt-3 text-[11px] text-[#9298aa]">
                {overview.expenseCount} khoản chi phát sinh trong kỳ
              </p>
            </div>

            {/* Card 4: Bảo trì & Hợp đồng sắp hết hạn */}
            <div className="flex flex-col justify-between rounded-2xl border border-[#ebeaf3] bg-white p-5 shadow-[0_4px_20px_rgba(31,33,87,0.02)] transition hover:border-[#ffcfb5]">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#8c92a6]">
                    Bảo trì & Cần xử lý
                  </span>
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                    <Wrench size={18} />
                  </div>
                </div>
                <div className="mt-2.5 flex items-baseline gap-1.5">
                  <span className="text-2xl font-black text-[#20243c]">
                    {overview.pendingMaintenancesCount}
                  </span>
                  <span className="text-xs font-semibold text-[#8c92a6]">phiếu bảo trì</span>
                </div>
                <p className="mt-1 text-[11px] text-[#8c92a6]">
                  Chờ: <strong className="text-amber-600">{overview.openMaintenances}</strong> · Đang sửa:{" "}
                  <strong className="text-[#ff6d1b]">{overview.inProgressMaintenances}</strong>
                </p>
              </div>
              <p className="mt-3 text-[11px] text-[#9298aa]">
                HĐ sắp hết hạn (≤30d):{" "}
                <strong className="text-[#20243c]">{overview.expiringContractsCount}</strong>
              </p>
            </div>
          </div>

          {/* 4. CHI TIẾT THEO KHU & CÁC MỤC CẦN CHÚ Ý */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Trái: Hiệu suất theo từng khu trọ */}
            <div className="rounded-2xl border border-[#ebeaf3] bg-white p-5 shadow-[0_4px_20px_rgba(31,33,87,0.02)] lg:col-span-7">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#fff4ee] text-[#ff6d1b]">
                    <Building2 size={16} />
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-[#20243c]">
                      Thống kê theo khu trọ
                    </h3>
                    <p className="text-[11px] text-[#8c92a6]">
                      Công suất phòng, tiền phòng HĐ, điện nước & chi phí T{month}/{year}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => navigate("/rooms")}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#e5e6ee] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#54596e] transition hover:border-[#ffcfb5] hover:text-[#ff6d1b] cursor-pointer"
                >
                  Sơ đồ phòng <ArrowUpRight size={12} />
                </button>
              </div>

              {overview.areaSummaries.length === 0 ? (
                <p className="rounded-xl border border-dashed border-[#e5e6ee] py-10 text-center text-xs text-[#9298aa]">
                  Chưa có dữ liệu khu trọ nào.
                </p>
              ) : (
                <div className="space-y-3">
                  {overview.areaSummaries.map((area) => (
                    <div
                      key={area.areaId}
                      className="rounded-xl border border-[#ebeaf2] bg-[#fbfbfe] p-3.5 transition hover:border-[#ffcfb5] hover:bg-[#fffbf9]"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-[13px] font-extrabold text-[#20243c]">
                            {area.areaName}
                          </span>
                          <span className="rounded-full bg-[#fff4ee] px-2 py-0.5 text-[10.5px] font-bold text-[#ff6d1b]">
                            {area.rentingRooms}/{area.totalRooms} phòng ({area.occupancyRate}%)
                          </span>
                        </div>
                        <span className="text-[11.5px] font-semibold text-[#54596e]">
                          {area.tenantCount} khách · Trống{" "}
                          <strong className="text-rose-600">{area.vacantRooms}</strong>
                        </span>
                      </div>

                      <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#ececf5]">
                        <div
                          className="h-full rounded-full bg-[#ff6d1b]"
                          style={{ width: `${area.occupancyRate}%` }}
                        />
                      </div>

                      <div className="mt-3 grid grid-cols-3 gap-2 border-t border-[#f0f0f6] pt-2.5 text-[11px]">
                        <div>
                          <span className="text-[#8c92a6]">Tiền phòng HĐ: </span>
                          <strong className="text-[#20243c]">
                            {formatMoney(area.monthlyRent)}
                          </strong>
                        </div>
                        <div>
                          <span className="text-[#8c92a6]">Điện nước: </span>
                          <strong className="text-[#ff6d1b]">
                            {formatMoney(area.utilityAmount)}
                          </strong>
                        </div>
                        <div className="text-right">
                          <span className="text-[#8c92a6]">Chi phí: </span>
                          <strong className="text-rose-600">
                            {formatMoney(area.expenseAmount)}
                          </strong>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Phải: Điện nước kỳ này + Hợp đồng sắp hết hạn + Bảo trì */}
            <div className="space-y-4 lg:col-span-5">
              {/* Điện nước trong kỳ */}
              <div className="rounded-2xl border border-[#ebeaf3] bg-white p-5 shadow-[0_4px_20px_rgba(31,33,87,0.02)]">
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                      <Zap size={16} />
                    </div>
                    <div>
                      <h3 className="text-sm font-extrabold text-[#20243c]">
                        Điện nước Tháng {month}/{year}
                      </h3>
                      <p className="text-[11px] text-[#8c92a6]">
                        Đã chốt {overview.utilityRecordedRooms}/{overview.rentingRooms} phòng đang thuê
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate("/utilities")}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#fff4ee] px-2.5 py-1 text-[11px] font-bold text-[#ff6d1b] hover:bg-[#ffe5d4] cursor-pointer"
                  >
                    Chi tiết <ArrowUpRight size={12} />
                  </button>
                </div>

                <div className="mb-3 h-2 w-full overflow-hidden rounded-full bg-[#f1f2f8]">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                    style={{ width: `${utilityProgress}%` }}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl border border-amber-100 bg-amber-50/50 p-3">
                    <p className="flex items-center gap-1 text-[11px] font-bold text-amber-700">
                      <Zap size={12} /> Điện tiêu thụ
                    </p>
                    <p className="mt-1 text-sm font-extrabold text-[#20243c]">
                      {Number(overview.elecUsage || 0).toLocaleString("vi-VN")} kWh
                    </p>
                    <p className="text-[11px] font-semibold text-amber-700">
                      {formatMoney(overview.elecAmount)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-sky-100 bg-sky-50/50 p-3">
                    <p className="flex items-center gap-1 text-[11px] font-bold text-sky-700">
                      <Droplets size={12} /> Nước tiêu thụ
                    </p>
                    <p className="mt-1 text-sm font-extrabold text-[#20243c]">
                      {Number(overview.waterUsage || 0).toLocaleString("vi-VN")} m³
                    </p>
                    <p className="text-[11px] font-semibold text-sky-700">
                      {formatMoney(overview.waterAmount)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Hợp đồng sắp hết hạn */}
              <div className="rounded-2xl border border-[#ebeaf3] bg-white p-5 shadow-[0_4px_20px_rgba(31,33,87,0.02)]">
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#fff4ee] text-[#ff6d1b]">
                      <CalendarClock size={16} />
                    </div>
                    <h3 className="text-sm font-extrabold text-[#20243c]">
                      Hợp đồng sắp hết hạn ({overview.expiringContractsCount})
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate("/contracts")}
                    className="text-[11px] font-bold text-[#ff6d1b] hover:underline cursor-pointer"
                  >
                    Xem tất cả
                  </button>
                </div>

                {overview.expiringSoonContracts.length === 0 ? (
                  <div className="flex items-center gap-2 rounded-xl border border-dashed border-[#e5e6ee] bg-[#fcfcfe] px-3 py-4 text-xs text-[#8c92a6]">
                    <CheckCircle2 size={15} className="text-emerald-500" />
                    <span>Chưa có hợp đồng nào sắp hết hạn trong 30 ngày tới.</span>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {overview.expiringSoonContracts.map((c) => {
                      const remain = daysUntil(c.endDate);
                      return (
                        <div
                          key={c.id}
                          onClick={() => navigate("/contracts")}
                          className="flex items-center justify-between rounded-xl border border-[#ebeaf2] bg-[#fbfbfe] px-3 py-2 text-xs transition hover:border-[#ffcfb5] cursor-pointer"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-bold text-[#20243c]">
                              {c.roomName} · {c.tenantName}
                            </p>
                            <p className="text-[10.5px] text-[#8c92a6]">
                              {c.contractNumber} · {c.areaName}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-bold ${
                              remain !== null && remain < 0
                                ? "bg-rose-50 text-rose-600"
                                : "bg-amber-50 text-amber-700"
                            }`}
                          >
                            {remain === null
                              ? "—"
                              : remain < 0
                                ? `Quá ${Math.abs(remain)}d`
                                : `Còn ${remain}d`}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Bảo trì chưa xử lý */}
              <div className="rounded-2xl border border-[#ebeaf3] bg-white p-5 shadow-[0_4px_20px_rgba(31,33,87,0.02)]">
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                      <Wrench size={16} />
                    </div>
                    <h3 className="text-sm font-extrabold text-[#20243c]">
                      Bảo trì chờ xử lý ({overview.pendingMaintenancesCount})
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate("/maintenance")}
                    className="text-[11px] font-bold text-[#ff6d1b] hover:underline cursor-pointer"
                  >
                    Xem tất cả
                  </button>
                </div>

                {overview.pendingMaintenances.length === 0 ? (
                  <div className="flex items-center gap-2 rounded-xl border border-dashed border-[#e5e6ee] bg-[#fcfcfe] px-3 py-4 text-xs text-[#8c92a6]">
                    <CheckCircle2 size={15} className="text-emerald-500" />
                    <span>Không có phiếu bảo trì tồn đọng.</span>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {overview.pendingMaintenances.map((m) => (
                      <div
                        key={m.id}
                        onClick={() => navigate("/maintenance")}
                        className="flex items-center justify-between rounded-xl border border-[#ebeaf2] bg-[#fbfbfe] px-3 py-2 text-xs transition hover:border-[#ffcfb5] cursor-pointer"
                      >
                        <div className="min-w-0 pr-2">
                          <p className="truncate font-bold text-[#20243c]">{m.title}</p>
                          <p className="truncate text-[10.5px] text-[#8c92a6]">
                            {m.roomName} · {m.areaName}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-bold ${
                            m.status === "in_progress"
                              ? "bg-[#fff4ee] text-[#ff6d1b]"
                              : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {m.status === "in_progress" ? "Đang sửa" : "Chờ xử lý"}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
