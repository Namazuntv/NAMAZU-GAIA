import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChallengeCard } from "../components/challenges/ChallengeCard";
import { Alert } from "../components/ui/Alert";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { localeOf } from "../features/carbon/model";
import { checkInChallenge, getSummary, listChallenges } from "../features/challenges/api";
import { errorMessage } from "../lib/errors";
import { useAuthStore } from "../lib/auth-store";

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-sm text-fg-muted">{label}</dt>
      <dd className="text-2xl font-semibold tabular-nums">{value}</dd>
    </div>
  );
}

export function ChallengesPage() {
  const { t, i18n } = useTranslation();
  const locale = localeOf(i18n.resolvedLanguage);
  const queryClient = useQueryClient();
  const status = useAuthStore((s) => s.status);
  const signedIn = status === "authenticated";

  const list = useQuery({ queryKey: ["challenges"], queryFn: listChallenges });
  const summary = useQuery({
    queryKey: ["challenges", "summary"],
    queryFn: getSummary,
    enabled: signedIn,
  });
  const checkIn = useMutation({
    mutationFn: (challengeId: string) => checkInChallenge(challengeId),
    // Invalidar "challenges" también refresca el resumen, que empieza por esa clave.
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["challenges"] });
    },
  });

  let notice: ReactNode = null;
  if (checkIn.isError) {
    notice = <Alert tone="error">{errorMessage(checkIn.error, t)}</Alert>;
  } else if (checkIn.data) {
    if (checkIn.data.pointsEarned > 0) {
      notice = (
        <Alert tone="success">
          {t("challenges.completedNow", { points: checkIn.data.pointsEarned })}
        </Alert>
      );
    } else if (checkIn.data.alreadyChecked) {
      notice = <Alert tone="info">{t("challenges.alreadyChecked")}</Alert>;
    } else {
      notice = <Alert tone="success">{t("challenges.checkedIn")}</Alert>;
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="font-display text-3xl font-semibold text-bosque dark:text-menta">
          {t("challenges.title")}
        </h1>
        <p className="max-w-2xl text-fg-muted">{t("challenges.intro")}</p>
        {status === "anonymous" && (
          <p className="max-w-2xl text-sm text-fg-muted">{t("challenges.anonymousHint")}</p>
        )}
      </header>

      {signedIn && summary.data && (
        <Card>
          <section aria-label={t("challenges.summary")} className="flex flex-col gap-4">
            <h2 className="text-lg font-semibold">{t("challenges.summary")}</h2>
            <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <Stat label={t("challenges.points")} value={summary.data.points} />
              <Stat label={t("challenges.currentStreak")} value={summary.data.currentStreak} />
              <Stat label={t("challenges.longestStreak")} value={summary.data.longestStreak} />
              <Stat label={t("challenges.completedCount")} value={summary.data.completedCount} />
            </dl>
          </section>
        </Card>
      )}

      {notice}

      {list.isError && (
        <Alert tone="error">
          <div className="flex flex-wrap items-center gap-3">
            <span>{errorMessage(list.error, t)}</span>
            <Button variant="secondary" onClick={() => void list.refetch()}>
              {t("status.retry")}
            </Button>
          </div>
        </Alert>
      )}

      {list.isPending && !list.isError && <p role="status">{t("status.loading")}</p>}

      {list.data && list.data.length === 0 && <Alert tone="info">{t("challenges.empty")}</Alert>}

      {list.data && list.data.length > 0 && (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.data.map((challenge) => (
            <li key={challenge.id} className="list-none">
              <ChallengeCard
                challenge={challenge}
                locale={locale}
                signedIn={signedIn}
                pending={checkIn.isPending}
                onCheckIn={(id) => checkIn.mutate(id)}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
