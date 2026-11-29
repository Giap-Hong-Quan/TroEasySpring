import { useState } from "react";
import { Plus, X, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import { useCreateBlock } from "../hooks/useBlock.ts";

interface CreateBlockFormProps {
  areaId: number;
  areaName: string;
  defaultIndex?: number;
  onClose: () => void;
}

export default function CreateBlockForm({
  areaId,
  areaName,
  defaultIndex = 1,
  onClose,
}: CreateBlockFormProps) {
  const [name, setName] = useState(`Dãy ${defaultIndex}`);
  const createBlockMutation = useCreateBlock();

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      toast.error("Vui lòng nhập tên dãy.");
      return;
    }

    createBlockMutation.mutate(
      { areaId, name: trimmed },
      {
        onSuccess: () => {
          onClose();
        },
        onError: (error: any) => {
          const msg =
            error?.response?.data?.message ||
            error?.message ||
            "Tạo dãy phòng thất bại.";
          toast.error(msg);
        },
      }
    );
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mb-3.5 flex flex-wrap items-center gap-2 rounded-lg border border-[#ffddca] bg-[#fffbf9] p-2.5"
    >
      <span className="text-[11.5px] font-bold text-[#e65c0e]">
        Tạo dãy mới ({areaName}):
      </span>
      <input
        type="text"
        autoFocus
        value={name}
        onChange={(event) => setName(event.target.value)}
        placeholder="Nhập tên dãy (VD: Dãy 1, Dãy A...)"
        className="h-8 min-w-[180px] flex-1 rounded-md border border-[#e5e6ee] bg-white px-2.5 text-[11.5px] text-[#20243c] outline-none focus:border-[#ff6d1b]"
      />
      <button
        type="submit"
        disabled={createBlockMutation.isPending}
        className="inline-flex h-8 items-center gap-1 rounded-md bg-[#ff6d1b] px-3 text-[11.5px] font-bold text-white transition-colors hover:bg-[#e65c0e] disabled:opacity-60"
      >
        {createBlockMutation.isPending ? (
          <>
            <Loader2 size={12} className="animate-spin" />
            Đang tạo...
          </>
        ) : (
          <>
            <Plus size={12} />
            Lưu dãy
          </>
        )}
      </button>
      <button
        type="button"
        onClick={onClose}
        className="inline-flex h-8 items-center gap-1 rounded-md border border-[#e5e6ef] bg-white px-2 text-[11.5px] font-semibold text-[#66697c] hover:bg-slate-50"
      >
        <X size={12} /> Hủy
      </button>
    </form>
  );
}
