import { useState, useCallback } from "react";
import { useIsFetching, useIsMutating } from "@tanstack/react-query";

/**
 * Hook quản lý trạng thái loading cục bộ cho Component hoặc Form Submit
 * @param initial - Trạng thái ban đầu (mặc định: false)
 */
export function useLoading(initial = false) {
  const [isLoading, setIsLoading] = useState<boolean>(initial);

  const startLoading = useCallback(() => setIsLoading(true), []);
  const stopLoading = useCallback(() => setIsLoading(false), []);

  /**
   * Bọc 1 hàm async: tự động bật loading khi bắt đầu và tắt khi kết thúc (kể cả khi lỗi)
   * @example
   * const handleSubmit = () => withLoading(async () => {
   *     await callApi();
   * });
   */
  const withLoading = useCallback(
    async <T,>(fn: () => Promise<T>): Promise<T> => {
      setIsLoading(true);
      try {
        return await fn();
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  return {
    isLoading,
    setIsLoading,
    startLoading,
    stopLoading,
    withLoading,
  };
}

/**
 * Hook lắng nghe trạng thái loading toàn cục của React Query
 * Trả về true nếu CÓ BẤT KỲ API nào đang được gọi ngầm trong hệ thống
 */
export function useGlobalLoading() {
  const isFetching = useIsFetching();
  const isMutating = useIsMutating();
  return isFetching > 0 || isMutating > 0;
}

export default useLoading;
