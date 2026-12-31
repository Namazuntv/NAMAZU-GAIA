import { render, screen } from "@testing-library/react";
import { I18nextProvider } from "react-i18next";
import { beforeAll, describe, expect, it } from "vitest";
import i18n from "../i18n";
import { resources } from "../i18n";
import { LegalPage } from "./LegalPage";

function renderPage(page: "privacy" | "terms") {
  return render(
    <I18nextProvider i18n={i18n}>
      <LegalPage page={page} />
    </I18nextProvider>,
  );
}

describe("LegalPage", () => {
  beforeAll(async () => {
    await i18n.changeLanguage("es");
  });

  it("la política de privacidad muestra el aviso de borrador y sus secciones", () => {
    renderPage("privacy");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Política de privacidad");
    expect(screen.getByText(/Borrador para revisión legal/)).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(7);
  });

  it("los términos tienen sus seis secciones", () => {
    renderPage("terms");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Términos de uso");
    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(6);
  });

  it("cada texto legal existe en español e inglés (lo comprueba también i18n.test)", () => {
    const es = resources.es.translation.legal;
    const en = resources.en.translation.legal;
    expect(Object.keys(en.privacy.sections)).toEqual(Object.keys(es.privacy.sections));
    expect(Object.keys(en.terms.sections)).toEqual(Object.keys(es.terms.sections));
  });
});
