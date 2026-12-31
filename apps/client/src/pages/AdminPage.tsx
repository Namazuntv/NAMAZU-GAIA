import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ChallengeAdminInput, NaturalAreaAdminInput, PlaceFields } from "@namazu/shared";
import { AreaForm } from "../components/admin/AreaForm";
import { ChallengeForm } from "../components/admin/ChallengeForm";
import { PlaceForm } from "../components/admin/PlaceForm";
import { Alert } from "../components/ui/Alert";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import {
  deleteArea,
  deletePlace,
  listAdminAreas,
  listAdminChallenges,
  listAdminPlaces,
  publishArea,
  saveAdminChallenge,
  saveArea,
  savePlace,
} from "../features/admin/api";
import { localeOf, localized } from "../features/carbon/model";
import { errorMessage } from "../lib/errors";

type Tab = "challenges" | "places" | "areas";
/** null = sin formulario abierto; "new" = alta; id = edición. */
type Editing = string | null;

const TABS: Tab[] = ["challenges", "places", "areas"];

export function AdminPage() {
  const { t, i18n } = useTranslation();
  const locale = localeOf(i18n.resolvedLanguage);
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<Tab>("challenges");
  const [editing, setEditing] = useState<Editing>(null);

  const challenges = useQuery({
    queryKey: ["admin", "challenges"],
    queryFn: listAdminChallenges,
    enabled: tab === "challenges",
  });
  const places = useQuery({
    queryKey: ["admin", "places"],
    queryFn: listAdminPlaces,
    enabled: tab === "places",
  });
  const areas = useQuery({
    queryKey: ["admin", "areas"],
    queryFn: listAdminAreas,
    enabled: tab === "areas",
  });

  /** Tras cualquier cambio se recargan las listas y se cierra el formulario. */
  const afterChange = (scope: Tab) => {
    void queryClient.invalidateQueries({ queryKey: ["admin", scope] });
    setEditing(null);
  };

  const saveChallengeMutation = useMutation({
    mutationFn: (args: { id: string | null; input: ChallengeAdminInput }) =>
      saveAdminChallenge(args.id, args.input),
    onSuccess: () => {
      afterChange("challenges");
    },
  });
  const savePlaceMutation = useMutation({
    mutationFn: (args: { id: string | null; input: PlaceFields }) => savePlace(args.id, args.input),
    onSuccess: () => {
      afterChange("places");
    },
  });
  const deletePlaceMutation = useMutation({
    mutationFn: (id: string) => deletePlace(id),
    onSuccess: () => {
      afterChange("places");
    },
  });
  const saveAreaMutation = useMutation({
    mutationFn: (args: { id: string | null; input: NaturalAreaAdminInput }) =>
      saveArea(args.id, args.input),
    onSuccess: () => {
      afterChange("areas");
    },
  });
  const publishAreaMutation = useMutation({
    mutationFn: (id: string) => publishArea(id),
    onSuccess: () => {
      afterChange("areas");
    },
  });
  const deleteAreaMutation = useMutation({
    mutationFn: (id: string) => deleteArea(id),
    onSuccess: () => {
      afterChange("areas");
    },
  });

  const selectTab = (next: Tab) => {
    setTab(next);
    setEditing(null);
  };

  const confirmDelete = (): boolean => window.confirm(t("admin.confirmDelete"));

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="font-display text-3xl font-semibold text-bosque dark:text-menta">
          {t("admin.title")}
        </h1>
        <p className="max-w-2xl text-fg-muted">{t("admin.intro")}</p>
      </header>

      <div role="group" aria-label={t("admin.tabsLabel")} className="flex flex-wrap gap-2">
        {TABS.map((item) => (
          <Button
            key={item}
            variant={tab === item ? "primary" : "secondary"}
            aria-pressed={tab === item}
            onClick={() => {
              selectTab(item);
            }}
          >
            {t(`admin.tabs.${item}`)}
          </Button>
        ))}
      </div>

      <section aria-label={t(`admin.tabs.${tab}`)} className="flex flex-col gap-4">
        <div>
          <Button
            variant="primary"
            onClick={() => {
              setEditing("new");
            }}
          >
            {t(`admin.new.${tab}`)}
          </Button>
        </div>

        {editing !== null && (
          <Card>
            {tab === "challenges" && (
              <ChallengeForm
                key={editing}
                initial={
                  editing === "new"
                    ? null
                    : (challenges.data?.find((c) => c.id === editing) ?? null)
                }
                pending={saveChallengeMutation.isPending}
                error={
                  saveChallengeMutation.isError
                    ? errorMessage(saveChallengeMutation.error, t)
                    : null
                }
                onSubmit={(input) => {
                  saveChallengeMutation.mutate({
                    id: editing === "new" ? null : editing,
                    input,
                  });
                }}
                onCancel={() => {
                  setEditing(null);
                }}
              />
            )}
            {tab === "places" && (
              <PlaceForm
                key={editing}
                initial={
                  editing === "new" ? null : (places.data?.find((p) => p.id === editing) ?? null)
                }
                pending={savePlaceMutation.isPending}
                error={savePlaceMutation.isError ? errorMessage(savePlaceMutation.error, t) : null}
                onSubmit={(input) => {
                  savePlaceMutation.mutate({ id: editing === "new" ? null : editing, input });
                }}
                onCancel={() => {
                  setEditing(null);
                }}
              />
            )}
            {tab === "areas" && (
              <AreaForm
                key={editing}
                initial={
                  editing === "new" ? null : (areas.data?.find((a) => a.id === editing) ?? null)
                }
                pending={saveAreaMutation.isPending}
                error={saveAreaMutation.isError ? errorMessage(saveAreaMutation.error, t) : null}
                onSubmit={(input) => {
                  saveAreaMutation.mutate({ id: editing === "new" ? null : editing, input });
                }}
                onCancel={() => {
                  setEditing(null);
                }}
              />
            )}
          </Card>
        )}

        {tab === "challenges" && (
          <ListState loading={challenges.isPending} error={challenges.error}>
            <table className="w-full text-left text-sm">
              <caption className="mb-2 text-left text-fg-muted">
                {t("admin.tabs.challenges")}
              </caption>
              <thead>
                <tr className="border-b border-line">
                  <th scope="col" className="py-2 pr-3 font-medium">
                    {t("admin.challenges.titleEs")}
                  </th>
                  <th scope="col" className="py-2 pr-3 font-medium">
                    {t("admin.challenges.key")}
                  </th>
                  <th scope="col" className="py-2 pr-3 font-medium">
                    {t("admin.status")}
                  </th>
                  <th scope="col" className="py-2">
                    <span className="sr-only">{t("admin.actions")}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {(challenges.data ?? []).map((c) => (
                  <tr key={c.id} className="border-b border-line">
                    <td className="py-2 pr-3">{localized(c.title, locale)}</td>
                    <td className="py-2 pr-3 font-mono text-xs">{c.key}</td>
                    <td className="py-2 pr-3">
                      {c.active ? t("admin.active") : t("admin.inactive")}
                    </td>
                    <td className="py-2 text-right">
                      <Button
                        variant="ghost"
                        className="px-2 py-1"
                        aria-label={t("admin.editLabel", { name: localized(c.title, locale) })}
                        onClick={() => {
                          setEditing(c.id);
                        }}
                      >
                        {t("admin.edit")}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </ListState>
        )}

        {tab === "places" && (
          <ListState loading={places.isPending} error={places.error}>
            <table className="w-full text-left text-sm">
              <caption className="mb-2 text-left text-fg-muted">{t("admin.tabs.places")}</caption>
              <thead>
                <tr className="border-b border-line">
                  <th scope="col" className="py-2 pr-3 font-medium">
                    {t("admin.places.name")}
                  </th>
                  <th scope="col" className="py-2 pr-3 font-medium">
                    {t("admin.status")}
                  </th>
                  <th scope="col" className="py-2">
                    <span className="sr-only">{t("admin.actions")}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {(places.data ?? []).map((p) => (
                  <tr key={p.id} className="border-b border-line">
                    <td className="py-2 pr-3">{p.name}</td>
                    <td className="py-2 pr-3">
                      {p.published ? t("admin.published") : t("admin.draft")}
                    </td>
                    <td className="py-2 text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          className="px-2 py-1"
                          aria-label={t("admin.editLabel", { name: p.name })}
                          onClick={() => {
                            setEditing(p.id);
                          }}
                        >
                          {t("admin.edit")}
                        </Button>
                        <Button
                          variant="ghost"
                          className="px-2 py-1"
                          aria-label={t("admin.deleteLabel", { name: p.name })}
                          disabled={deletePlaceMutation.isPending}
                          onClick={() => {
                            if (confirmDelete()) deletePlaceMutation.mutate(p.id);
                          }}
                        >
                          {t("admin.delete")}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </ListState>
        )}

        {tab === "areas" && (
          <ListState loading={areas.isPending} error={areas.error}>
            <table className="w-full text-left text-sm">
              <caption className="mb-2 text-left text-fg-muted">{t("admin.tabs.areas")}</caption>
              <thead>
                <tr className="border-b border-line">
                  <th scope="col" className="py-2 pr-3 font-medium">
                    {t("admin.areas.nameEs")}
                  </th>
                  <th scope="col" className="py-2 pr-3 font-medium">
                    {t("admin.status")}
                  </th>
                  <th scope="col" className="py-2">
                    <span className="sr-only">{t("admin.actions")}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {(areas.data ?? []).map((a) => {
                  const name = localized(a.name, locale);
                  return (
                    <tr key={a.id} className="border-b border-line">
                      <td className="py-2 pr-3">{name}</td>
                      <td className="py-2 pr-3">
                        {a.status === "publicado" ? t("admin.published") : t("admin.draft")}
                      </td>
                      <td className="py-2 text-right">
                        <div className="flex flex-wrap justify-end gap-2">
                          <Button
                            variant="ghost"
                            className="px-2 py-1"
                            aria-label={t("admin.editLabel", { name })}
                            onClick={() => {
                              setEditing(a.id);
                            }}
                          >
                            {t("admin.edit")}
                          </Button>
                          {a.status === "borrador" && (
                            <Button
                              variant="ghost"
                              className="px-2 py-1"
                              aria-label={t("admin.publishLabel", { name })}
                              disabled={publishAreaMutation.isPending}
                              onClick={() => {
                                publishAreaMutation.mutate(a.id);
                              }}
                            >
                              {t("admin.publish")}
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            className="px-2 py-1"
                            aria-label={t("admin.deleteLabel", { name })}
                            disabled={deleteAreaMutation.isPending}
                            onClick={() => {
                              if (confirmDelete()) deleteAreaMutation.mutate(a.id);
                            }}
                          >
                            {t("admin.delete")}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </ListState>
        )}

        {(publishAreaMutation.isError ||
          deleteAreaMutation.isError ||
          deletePlaceMutation.isError) && (
          <Alert tone="error">
            {errorMessage(
              publishAreaMutation.error ?? deleteAreaMutation.error ?? deletePlaceMutation.error,
              t,
            )}
          </Alert>
        )}
      </section>
    </div>
  );
}

/** Estado de carga y error de una lista, antes de pintar la tabla. */
function ListState({
  loading,
  error,
  children,
}: {
  loading: boolean;
  error: unknown;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  if (loading) return <p role="status">{t("status.loading")}</p>;
  if (error) return <Alert tone="error">{t("status.error")}</Alert>;
  return <div className="overflow-x-auto">{children}</div>;
}
