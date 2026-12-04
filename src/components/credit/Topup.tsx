import { publicConfig } from "@/auth/config";
import { Button } from "@/components/ui/Button";
import { t } from "@/i18n";
import { product } from "@/lib/runtimeConfig";

import { providerTopupUrl } from "./topupInput";
import { TopupForm } from "./TopupForm";
import type { Credit } from "./useCredit";

// Where an admin buys credit. A provider with its own top-up page (public
// config `topup_url`) gets the buyer sent there with the team and the page to
// come back to; nothing is started here. Otherwise the amount form opens the
// platform's payment page.
export function Topup({
  credit,
  tenantId,
}: {
  credit: Credit;
  tenantId: string;
}) {
  const topupUrl = publicConfig().topup_url;
  if (!topupUrl) return <TopupForm credit={credit} />;
  return (
    <div className="flex flex-col gap-3" data-testid="topup-provider-page">
      <Button asChild>
        <a
          href={providerTopupUrl(
            topupUrl,
            tenantId,
            `${window.location.origin}/billing`,
          )}
        >
          {t("settingsTopupButton")}
        </a>
      </Button>
      <p className="text-xs text-[var(--color-text-muted)]">
        {t("settingsTopupProviderPageFootnote", { name: product().name })}
      </p>
    </div>
  );
}
