import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import type { ChallengeWithProgress, Locale } from "@namazu/shared";
import { localized } from "../../features/carbon/model";
import { progressPercent } from "../../features/challenges/model";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";

interface ChallengeCardProps {
  challenge: ChallengeWithProgress;
  locale: Locale;
  signedIn: boolean;
  pending: boolean;
  onCheckIn: (challengeId: string) => void;
}

export function ChallengeCard({
  challenge,
  locale,
  signedIn,
  pending,
  onCheckIn,
}: ChallengeCardProps) {
  const { t } = useTranslation();
  const title = localized(challenge.title, locale);
  const percent = progressPercent(challenge.progressDays, challenge.targetDays);

  return (
    <Card className="flex h-full flex-col gap-4">
      <div className="flex flex-col gap-1">
        <span className="text-xs font-medium uppercase tracking-wide text-fg-muted">
          {t(`carbon.categories.${challenge.category}`)}
        </span>
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="text-sm text-fg-muted">{localized(challenge.description, locale)}</p>
      </div>

      <div className="flex flex-col gap-2">
        <div
          role="progressbar"
          aria-label={t("challenges.progressLabel", { title })}
          aria-valuemin={0}
          aria-valuemax={challenge.targetDays}
          aria-valuenow={challenge.progressDays}
          aria-valuetext={t("challenges.days", {
            progress: challenge.progressDays,
            target: challenge.targetDays,
          })}
          className="h-2 overflow-hidden rounded-full bg-line"
        >
          <div
            className="h-full rounded-full bg-bosque dark:bg-menta"
            style={{ width: `${percent}%` }}
          />
        </div>
        <p className="text-sm tabular-nums text-fg-muted">
          {t("challenges.days", { progress: challenge.progressDays, target: challenge.targetDays })}
        </p>
      </div>

      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 text-sm">
        <span className="font-medium">
          {t("challenges.pointsValue", { points: challenge.points })}
        </span>
        {challenge.completed ? (
          <span className="rounded-full bg-bosque/10 px-3 py-1 font-medium text-bosque dark:text-menta">
            {t("challenges.completed")}
          </span>
        ) : challenge.checkedInToday ? (
          <span className="text-fg-muted">{t("challenges.checkedToday")}</span>
        ) : signedIn ? (
          <Button variant="primary" disabled={pending} onClick={() => onCheckIn(challenge.id)}>
            {t("challenges.checkIn")}
          </Button>
        ) : (
          <Link className="text-bosque underline dark:text-menta" to="/entrar">
            {t("challenges.loginToCheckIn")}
          </Link>
        )}
      </div>
    </Card>
  );
}
