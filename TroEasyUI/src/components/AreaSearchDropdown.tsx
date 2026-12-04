import { useEffect, useMemo, useRef, useState } from "react";
import { Search, ChevronDown, X } from "lucide-react";

interface AreaItem {
  id?: number | string;
  _id?: number | string;
  name: string;
}

interface AreaSearchDropdownProps {
  areas?: AreaItem[];
  selectedAreaId?: string | number;
  onSelectArea?: (areaId: string, areaObj: AreaItem | null) => void;
  className?: string;
  placeholder?: string;
}

export default function AreaSearchDropdown({
  areas = [],
  selectedAreaId = "",
  onSelectArea,
  className = "w-full sm:w-[220px]",
  placeholder = "Tìm và chọn khu...",
}: AreaSearchDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Tìm khu vực đang chọn hiện tại để lấy tên hiển thị
  const currentArea = useMemo(() => {
    if (!selectedAreaId) return null;
    return (
      areas.find((a) => String(a.id || a._id) === String(selectedAreaId)) ||
      null
    );
  }, [areas, selectedAreaId]);

  // Đóng dropdown khi click ra ngoài
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
        setQuery("");
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  // Giá trị hiển thị trong ô input: khi mở thì dùng query gõ tìm, khi đóng hiển thị tên khu đang chọn
  const displayValue = isOpen ? query : (currentArea ? currentArea.name : "");

  // Lọc danh sách khu theo từ khóa tìm kiếm
  const matchingAreas = useMemo(() => {
    const keyword = query.trim().toLocaleLowerCase("vi");
    if (!keyword) {
      return areas;
    }
    return areas.filter((a) =>
      (a.name || "").toLocaleLowerCase("vi").includes(keyword),
    );
  }, [areas, query]);

  const handleOpen = () => {
    if (!isOpen) {
      setQuery("");
      setIsOpen(true);
    }
  };

  const handleSelect = (area: AreaItem | null) => {
    setQuery("");
    if (!area) {
      // Chọn tất cả khu
      onSelectArea?.("", null);
    } else {
      const aId = String(area.id || area._id);
      onSelectArea?.(aId, area);
    }
    setIsOpen(false);
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {/* Icon Search */}
      <Search
        size={14}
        className={`pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 ${
          isOpen || currentArea ? "text-[#ff6d1b]" : "text-[#a2a6b7]"
        }`}
      />

      {/* Input Combobox */}
      <input
        ref={inputRef}
        type="text"
        role="combobox"
        aria-label="Tìm và chọn khu vực"
        aria-expanded={isOpen}
        value={displayValue}
        onFocus={handleOpen}
        onClick={handleOpen}
        onChange={(e) => {
          setQuery(e.target.value);
          if (!isOpen) setIsOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            setIsOpen(false);
            setQuery("");
            inputRef.current?.blur();
          }
          if (e.key === "Enter" && matchingAreas.length === 1) {
            e.preventDefault();
            handleSelect(matchingAreas[0]);
            inputRef.current?.blur();
          }
        }}
        placeholder={currentArea ? currentArea.name : placeholder}
        className={`h-9 w-full rounded-xl border bg-white pl-8 pr-8 text-[12px] outline-none placeholder:text-[#9298aa] transition focus:border-[#ff6d1b] focus:ring-2 focus:ring-[#ff6d1b]/15 cursor-pointer ${
          currentArea
            ? "border-[#ffcfb5] bg-[#fffaf7] font-semibold text-[#20243c]"
            : "border-[#e5e6ee] text-[#20243c]"
        }`}
      />

      {/* Nút xóa nhanh hoặc Chevron Icon */}
      {currentArea && !isOpen ? (
        <button
          type="button"
          title="Bỏ lọc khu vực"
          onClick={(e) => {
            e.stopPropagation();
            handleSelect(null);
          }}
          className="absolute right-2 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-md text-[#9298aa] transition hover:bg-[#fff4ee] hover:text-[#ff6d1b]"
        >
          <X size={13} />
        </button>
      ) : (
        <ChevronDown
          size={13}
          onClick={() => {
            if (isOpen) {
              setIsOpen(false);
              setQuery("");
            } else {
              inputRef.current?.focus();
            }
          }}
          className={`absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-[#a2a6b7] transition-transform duration-200 ${
            isOpen ? "rotate-180 text-[#ff6d1b]" : ""
          }`}
        />
      )}

      {/* Dropdown Menu */}
      {isOpen && (
        <div
          role="listbox"
          className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 max-h-56 overflow-y-auto rounded-xl border border-[#ffcfb5]/80 bg-white p-1 shadow-xl shadow-orange-950/10"
        >
          {/* Lựa chọn Tất cả khu */}
          <button
            type="button"
            role="option"
            aria-selected={!selectedAreaId}
            onClick={() => handleSelect(null)}
            className={`w-full rounded-lg px-2.5 py-1.5 text-left text-[12px] transition-colors cursor-pointer ${
              !selectedAreaId
                ? "bg-[#fff4ee] font-semibold text-[#ff6d1b]"
                : "text-[#60667c] hover:bg-[#fffbf9]"
            }`}
          >
            Tất cả khu
          </button>

          {/* Danh sách các khu vực */}
          {matchingAreas.map((area) => {
            const aId = String(area.id || area._id);
            const isSelected = String(selectedAreaId) === aId;

            return (
              <button
                key={aId}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => handleSelect(area)}
                className={`w-full rounded-lg px-2.5 py-1.5 text-left text-[12px] transition-colors cursor-pointer ${
                  isSelected
                    ? "bg-[#fff4ee] font-semibold text-[#ff6d1b]"
                    : "text-[#3e435b] hover:bg-[#fffbf9]"
                }`}
              >
                {area.name}
              </button>
            );
          })}

          {matchingAreas.length === 0 && (
            <div className="px-3 py-2 text-center text-[11px] text-[#9298aa]">
              Không tìm thấy khu vực nào
            </div>
          )}
        </div>
      )}
    </div>
  );
}
