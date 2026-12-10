"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useToastStore } from "@/zustand/toastStore";
import { UserPlus } from "@mynaui/icons-react";

type FollowShopButtonProps = {
  shopUid: string;
  initialIsFollowing: boolean;
  canFollow: boolean;
  variant?: "ghost" | "solid";
  className?: string;
};

export default function FollowShopButton({
  shopUid,
  initialIsFollowing,
  canFollow,
  variant = "ghost",
  className = "",
}: FollowShopButtonProps) {
  const router = useRouter();
  const addToast = useToastStore((s) => s.addToast);
  const [isFollowing, setIsFollowing] = useState(initialIsFollowing);
  const [isPending, startTransition] = useTransition();

  const baseClass =
    variant === "solid"
      ? "px-4 py-2 border border-brand bg-brand text-white hover:bg-white hover:text-brand"
      : "px-3 py-1.5 border border-line text-muted hover:border-brand hover:text-brand";

  const handleClick = () => {
    if (!canFollow) {
      addToast("Please log in to follow shops.", "error");
      router.push("/email");
      return;
    }

    startTransition(async () => {
      try {
        const response = await fetch(`/api/shops/${shopUid}/follow`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "XMLHttpRequest",
          },
        });

        const result = await response.json();

        if (!response.ok) {
          addToast(result.error || "Failed to update follow status.", "error");
          return;
        }

        setIsFollowing(result.following);
        addToast(
          result.following
            ? "You are now following this shop!"
            : "You stopped following this shop.",
          "success"
        );
        router.refresh();
      } catch (error) {
        addToast("Network error. Please try again.", "error");
      }
    });
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={isPending}
      className={`text-xs font-medium transition-all disabled:cursor-not-allowed disabled:opacity-70 flex items-center justify-center gap-1.5 ${baseClass} ${className}`}
    >
      <UserPlus size={14} />
      <span>{isPending ? "Updating..." : isFollowing ? "Following" : "Follow"}</span>
    </button>
  );
}
