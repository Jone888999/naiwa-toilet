import { api } from "../../shared/api/client";
import { applyAction, handleApiError } from "../../shared/lib/hooks";
import { useModalStore } from "../../shared/stores/modal";
import { toast } from "../../shared/stores/toast";

/** First navigation of the day awards XP; the server decides, not the client. */
export function useNavigateToilet() {
  const open = useModalStore((state) => state.open);
  return async (toiletId: string) => {
    try {
      const response = await api.navigation(toiletId);
      applyAction(response, { toast: false, close: true });
      open("nav", { toiletId });
      toast(
        response.gained
          ? `首次导航 +${response.gained} 头衔分，路线已记录。`
          : "路线已刷新，奶蛙建议现在出发。",
        "🧭",
        2200,
      );
    } catch (error) {
      handleApiError(error);
    }
  };
}
