export type SpinnerSize = "xs" | "sm" | "md" | "lg" | "xl";
export type SpinnerVariant = "block" | "inline" | "card" | "fullscreen" | "overlay";

interface LoadingSpinnerProps {
  /** Kích thước vòng xoay */
  size?: SpinnerSize;
  /** Dòng chữ thông báo đi kèm (nếu có) */
  text?: string;
  /** Kiểu hiển thị bố cục */
  variant?: SpinnerVariant;
  /** Tùy biến class cho container */
  className?: string;
  /** Màu sắc vòng xoay (mặc định: cam TroEasy #ff6d1b) */
  color?: string;
}

const SIZE_MAP: Record<SpinnerSize, { spinner: string; text: string }> = {
  xs: {
    spinner: "h-3.5 w-3.5 border-2",
    text: "text-[11px]",
  },
  sm: {
    spinner: "h-4 w-4 border-2",
    text: "text-xs",
  },
  md: {
    spinner: "h-7 w-7 border-[2.5px]",
    text: "text-xs",
  },
  lg: {
    spinner: "h-9 w-9 border-3",
    text: "text-[13px]",
  },
  xl: {
    spinner: "h-12 w-12 border-4",
    text: "text-sm",
  },
};

export default function LoadingSpinner({
  size = "md",
  text,
  variant = "block",
  className = "",
  color = "#ff6d1b",
}: LoadingSpinnerProps) {
  const { spinner: spinnerSizeClass, text: textSizeClass } = SIZE_MAP[size];

  // Vòng xoay chuẩn phong cách TroEasy (cam gradient mượt mà)
  const spinnerElement = (
    <div
      style={{
        borderTopColor: color,
        borderRightColor: `${color}40`,
        borderBottomColor: `${color}15`,
        borderLeftColor: `${color}80`,
      }}
      className={`animate-spin rounded-full transition-all duration-300 ${spinnerSizeClass}`}
    />
  );

  // 1. Dạng inline (dùng trong nút bấm, badge hoặc hàng text)
  if (variant === "inline") {
    return (
      <span className={`inline-flex items-center gap-2 ${className}`}>
        {spinnerElement}
        {text && <span className={`font-semibold text-current ${textSizeClass}`}>{text}</span>}
      </span>
    );
  }

  // 2. Dạng overlay (phủ mờ phía trên để chặn thao tác khi đang lưu)
  if (variant === "overlay") {
    return (
      <div className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/25 backdrop-blur-[2px] ${className}`}>
        <div className="flex flex-col items-center justify-center rounded-2xl bg-white/95 px-6 py-5 shadow-2xl border border-[#ffcfb5]/50 animate-in fade-in zoom-in-95">
          {spinnerElement}
          {text && (
            <p className={`mt-3 font-bold text-[#20243c] ${textSizeClass}`}>
              {text}
            </p>
          )}
        </div>
      </div>
    );
  }

  // 3. Dạng fullscreen (khi mới mở app hoặc refresh toàn trang)
  if (variant === "fullscreen") {
    return (
      <div className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#fafafc] ${className}`}>
        <div className="flex flex-col items-center justify-center">
          <LoadingSpinner size="xl" color={color} />
          <p className="mt-4 font-bold text-[#20243c] text-sm tracking-wide">
            {text || "Đang tải dữ liệu TroEasy..."}
          </p>
          <p className="mt-1 text-xs text-[#8c92a6]">Vui lòng đợi trong giây lát</p>
        </div>
      </div>
    );
  }

  // 4. Dạng card (bao bọc dạng khung thẻ đẹp mắt)
  if (variant === "card") {
    return (
      <div className={`flex min-h-[220px] flex-col items-center justify-center rounded-2xl border border-[#ebeaf3] bg-white p-8 text-center shadow-2xs ${className}`}>
        {spinnerElement}
        <p className={`mt-3 font-bold text-[#20243c] ${textSizeClass}`}>
          {text || "Đang tải dữ liệu..."}
        </p>
        <p className="mt-0.5 text-[11px] text-[#9095aa]">Đang đồng bộ dữ liệu mới nhất</p>
      </div>
    );
  }

  // 5. Dạng block tiêu chuẩn (dùng phổ biến nhất bên trong bảng, danh sách phòng, danh sách khách)
  return (
    <div className={`flex flex-col items-center justify-center py-12 ${className}`}>
      {spinnerElement}
      {text && (
        <span className={`mt-3 font-semibold text-[#8c92a6] ${textSizeClass}`}>
          {text}
        </span>
      )}
    </div>
  );
}
