import { useState, useRef, useEffect, useMemo } from "react";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from "lucide-react";

interface CustomDatePickerProps {
  value?: string; // YYYY-MM-DD
  onChange: (dateStr: string) => void;
  placeholder?: string;
  className?: string;
  placement?: "top" | "bottom";
  size?: "sm" | "md";
}

const WEEKDAYS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

function formatDisplayDate(dateStr?: string) {
  if (!dateStr) return "";
  const [year, month, day] = dateStr.split("-");
  if (!year || !month || !day) return dateStr;
  return `${day}/${month}/${year}`;
}

function getTodayString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function CustomDatePicker({
  value,
  onChange,
  placeholder = "Chọn ngày...",
  className = "",
  placement = "bottom",
  size = "md",
}: CustomDatePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Khởi tạo tháng và năm đang xem từ value hoặc ngày hôm nay
  const initialDate = useMemo(() => {
    if (value) {
      const parts = value.split("-").map(Number);
      if (parts.length === 3 && !isNaN(parts[0]) && !isNaN(parts[1])) {
        return new Date(parts[0], parts[1] - 1, parts[2] || 1);
      }
    }
    return new Date();
  }, [value]);

  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth()); // 0-11

  // Khi value thay đổi bên ngoài, đồng bộ lại view
  useEffect(() => {
    if (value) {
      const parts = value.split("-").map(Number);
      if (parts.length === 3 && !isNaN(parts[0]) && !isNaN(parts[1])) {
        setViewYear(parts[0]);
        setViewMonth(parts[1] - 1);
      }
    }
  }, [value]);

  // Đóng khi click bên ngoài
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  const todayStr = useMemo(() => getTodayString(), []);

  // Tính các ngày trong tháng hiện tại
  const calendarCells = useMemo(() => {
    // Ngày đầu tiên trong tháng: 0 (Chủ nhật) - 6 (Thứ 7)
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    // Chuyển sang Thứ 2 là ngày đầu tuần: 0 (Thứ 2) - 6 (Chủ nhật)
    const startDay = (firstDay + 6) % 7;

    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

    const cells: {
      day: number;
      isCurrentMonth: boolean;
      dateStr: string;
    }[] = [];

    // Các ngày từ tháng trước
    for (let i = startDay - 1; i >= 0; i--) {
      const d = daysInPrevMonth - i;
      const prevM = viewMonth === 0 ? 11 : viewMonth - 1;
      const prevY = viewMonth === 0 ? viewYear - 1 : viewYear;
      const dateStr = `${prevY}-${String(prevM + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      cells.push({ day: d, isCurrentMonth: false, dateStr });
    }

    // Các ngày trong tháng này
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      cells.push({ day: d, isCurrentMonth: true, dateStr });
    }

    // Các ngày từ tháng sau để hoàn thiện lưới 35 hoặc 42 ô
    const totalSlots = cells.length > 35 ? 42 : 35;
    const remaining = totalSlots - cells.length;
    for (let d = 1; d <= remaining; d++) {
      const nextM = viewMonth === 11 ? 0 : viewMonth + 1;
      const nextY = viewMonth === 11 ? viewYear + 1 : viewYear;
      const dateStr = `${nextY}-${String(nextM + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      cells.push({ day: d, isCurrentMonth: false, dateStr });
    }

    return cells;
  }, [viewYear, viewMonth]);

  const handlePrevMonth = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((prev) => prev - 1);
    } else {
      setViewMonth((prev) => prev - 1);
    }
  };

  const handleNextMonth = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((prev) => prev + 1);
    } else {
      setViewMonth((prev) => prev + 1);
    }
  };

  const handleSelectDate = (dateStr: string) => {
    onChange(dateStr);
    setIsOpen(false);
  };

  const handleSelectToday = (e: React.MouseEvent) => {
    e.stopPropagation();
    const today = getTodayString();
    onChange(today);
    setIsOpen(false);
  };

  const isMedium = size === "md";

  return (
    <div className={`relative ${className}`} ref={containerRef}>
      {/* Input kích hoạt popover */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`flex w-full items-center justify-between border bg-white px-3 outline-none transition cursor-pointer ${
          isMedium
            ? "h-10 rounded-[10px] text-[13px]"
            : "h-9 rounded-xl text-xs bg-[#fcfcff]"
        } ${
          isOpen
            ? "border-[#ff6d1b] ring-2 ring-[#ff6d1b]/15"
            : "border-[#e5e6ee] hover:border-[#ffcfb5]"
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <CalendarIcon
            size={isMedium ? 15 : 14}
            className={`shrink-0 transition-colors ${
              isOpen ? "text-[#ff6d1b]" : "text-[#9da2b4]"
            }`}
          />
          <span
            className={`truncate font-semibold ${
              value ? "text-[#20243c]" : "text-[#a0a5b8]"
            }`}
          >
            {value ? formatDisplayDate(value) : placeholder}
          </span>
        </div>
        <span className="text-[11px] font-bold text-[#ff6d1b] bg-[#fff4ee] px-2 py-0.5 rounded-md">
          Chọn
        </span>
      </button>

      {/* Popover Lịch chuẩn TroEasy */}
      {isOpen && (
        <div
          className={`absolute right-0 ${
            placement === "top"
              ? "bottom-full mb-1.5"
              : isMedium
              ? "top-[46px]"
              : "top-10.5"
          } z-50 w-[275px] rounded-2xl border border-[#ffcfb5]/80 bg-white p-3.5 shadow-2xl shadow-orange-950/15 transition-all animate-in fade-in zoom-in-95`}
        >
          {/* Header Tháng / Năm */}
          <div className="flex items-center justify-between pb-2.5 border-b border-[#f5f5fa]">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-[#666c82] hover:bg-[#fff4ee] hover:text-[#ff6d1b] transition cursor-pointer"
              title="Tháng trước"
            >
              <ChevronLeft size={16} />
            </button>

            <span className="text-xs font-bold text-[#20243c]">
              Tháng {viewMonth + 1}, {viewYear}
            </span>

            <button
              type="button"
              onClick={handleNextMonth}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-[#666c82] hover:bg-[#fff4ee] hover:text-[#ff6d1b] transition cursor-pointer"
              title="Tháng sau"
            >
              <ChevronRight size={16} />
            </button>
          </div>

          {/* Hàng Tiêu đề thứ trong tuần */}
          <div className="grid grid-cols-7 pt-2 pb-1 text-center">
            {WEEKDAYS.map((day) => (
              <span
                key={day}
                className="text-[10px] font-bold text-[#9da2b4] uppercase tracking-wider"
              >
                {day}
              </span>
            ))}
          </div>

          {/* Lưới các ngày */}
          <div className="grid grid-cols-7 gap-1 text-center">
            {calendarCells.map((cell, idx) => {
              const isSelected = value === cell.dateStr;
              const isToday = todayStr === cell.dateStr;

              if (!cell.isCurrentMonth) {
                return (
                  <span
                    key={idx}
                    className="flex h-7 w-7 mx-auto items-center justify-center text-[11px] text-slate-300 select-none"
                  >
                    {cell.day}
                  </span>
                );
              }

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSelectDate(cell.dateStr)}
                  className={`flex h-7 w-7 mx-auto items-center justify-center rounded-lg text-xs font-semibold transition cursor-pointer ${
                    isSelected
                      ? "bg-[#ff6d1b] text-white font-bold shadow-xs scale-105"
                      : isToday
                      ? "border border-[#ff6d1b] text-[#ff6d1b] font-bold bg-[#fff4ee]/60 hover:bg-[#ff6d1b] hover:text-white"
                      : "text-[#2e334a] hover:bg-[#fff4ee] hover:text-[#ff6d1b]"
                  }`}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>

          {/* Footer nút Hôm nay & Đóng */}
          <div className="mt-2.5 pt-2 border-t border-[#f5f5fa] flex items-center justify-between">
            <button
              type="button"
              onClick={handleSelectToday}
              className="text-[11px] font-bold text-[#ff6d1b] hover:underline cursor-pointer"
            >
              Hôm nay
            </button>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="rounded-md px-2 py-0.5 text-[11px] font-semibold text-[#80869a] hover:bg-slate-100 cursor-pointer"
            >
              Đóng
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
