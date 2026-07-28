"use client";

import { Chat } from "../../../components/chat";
import { useConvexAuth } from "convex/react";
import { useAuth } from "@workos-inc/authkit-nextjs/components";
import Loading from "@/components/ui/loading";
import PricingDialog from "../../../components/PricingDialog";
import { usePricingDialog } from "../../../hooks/usePricingDialog";
import { useGlobalState } from "../../../contexts/GlobalState";
import { use, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useHasAuthenticatedBefore } from "@/app/hooks/useHasAuthenticatedBefore";

export default function Page(props: { params: Promise<{ id: string }> }) {
  const params = use(props.params);
  const chatId = params.id;
  const router = useRouter();
  const { subscription } = useGlobalState();
  const { showPricing, handleClosePricing, pricingContext } =
    usePricingDialog(subscription);
  const { isLoading: isConvexLoading, isAuthenticated: isConvexAuthenticated } = useConvexAuth();
  const { user, loading: isAuthKitLoading } = useAuth();
  const hasAuthHint = useHasAuthenticatedBefore();

  const isEffectivelyAuthenticated = isConvexAuthenticated || !!user;
  const isEffectivelyLoading = isConvexLoading || isAuthKitLoading;

  const shouldRenderChat = isEffectivelyAuthenticated || (isEffectivelyLoading && hasAuthHint);

  useEffect(() => {
    if (!isEffectivelyLoading && !isEffectivelyAuthenticated) {
      router.replace("/");
    }
  }, [isEffectivelyAuthenticated, isEffectivelyLoading, router]);

  return (
    <>
      {shouldRenderChat ? (
        <Chat key={chatId} autoResume={true} />
      ) : (
        <div className="h-full bg-background flex flex-col overflow-hidden">
          <div className="flex-1 flex items-center justify-center">
            <Loading />
          </div>
        </div>
      )}

      <PricingDialog
        isOpen={showPricing}
        onClose={handleClosePricing}
        context={pricingContext}
      />
    </>
  );
}
