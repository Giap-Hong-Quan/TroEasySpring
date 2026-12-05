import { useState, useRef, useEffect } from "react";
import { ChevronDown, Check } from "lucide-react";

export interface SelectOption {
  value: string;
  label: string;
}

interface CustomSelectProps {
  value?: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  className?: string;
  size?: "sm" | "md";
}

export default function CustomSelect({
  value,
  onChange,
  options,
  placeholder = "Chọn...",
  className = "",
  size = "sm",
}: CustomSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((opt) => opt.value === value);

  // Đóng khi click ra ngoài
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

  const handleSelect = (val: string) => {
    onChange(val);
    setIsOpen(false);
  };

  const isMedium = size === "md";

  return (
    <div className={`relative ${className}`} ref={containerRef}>
      {/* Nút trigger */}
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
        <span
          className={`truncate font-semibold ${
            selectedOption ? "text-[#20243c]" : "text-[#a0a5b8]"
          }`}
        >
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          size={14}
          className={`shrink-0 text-[#9da2b4] transition-transform duration-200 ${
            isOpen ? "rotate-180 text-[#ff6d1b]" : ""
          }`}
        />
      </button>

      {/* Menu dropdown chuẩn phong cách TroEasy */}
      {isOpen && (
        <div
          className={`absolute left-0 z-50 max-h-56 w-full min-w-[120px] overflow-y-auto rounded-xl border border-[#ffcfb5]/80 bg-white p-1.5 shadow-xl shadow-orange-950/10 transition-all animate-in fade-in zoom-in-95 ${
            isMedium ? "top-[46px]" : "top-10.5"
          }`}
        >
          <div className="space-y-0.5">
            {options.map((opt) => {
              const isSelected = opt.value === value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => handleSelect(opt.value)}
                  className={`flex w-full items-center justify-between rounded-lg ${
                    isMedium ? "px-3 py-2 text-[13px]" : "px-2.5 py-1.5 text-xs"
                  } transition cursor-pointer ${
                    isSelected
                      ? "bg-[#fff4ee] font-bold text-[#ff6d1b]"
                      : "font-medium text-[#3b4055] hover:bg-[#fff9f5] hover:text-[#ff6d1b]"
                  }`}
                >
                  <span>{opt.label}</span>
                  {isSelected && <Check size={13} className="text-[#ff6d1b] shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
