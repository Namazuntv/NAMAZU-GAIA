import type { ReactElement } from "react";
import { render } from "@testing-library/react";
import axe from "axe-core";
import { I18nextProvider } from "react-i18next";
import { beforeAll, describe, expect, it, vi } from "vitest";
import i18n from "../../i18n";
import { AreaForm } from "./AreaForm";
import { ChallengeForm } from "./ChallengeForm";
import { PlaceForm } from "./PlaceForm";

/**
 * Pruebas de accesibilidad (WCAG 2.2 AA) con axe-core sobre los formularios del panel.
 * El contraste de color se desactiva aquí: jsdom no calcula estilos ni diseño.
 * El contraste se revisa con la paleta en docs/seguridad.md.
 */
async function expectNoAxeViolations(container: HTMLElement) {
  const results = await axe.run(container, {
    rules: { "color-contrast": { enabled: false } },
  });
  const summary = results.violations.map(
    (v) => `${v.id}: ${v.nodes.map((node) => node.html).join(" | ")}`,
  );
  expect(summary).toEqual([]);
}

function wrap(ui: ReactElement) {
  return <I18nextProvider i18n={i18n}>{ui}</I18nextProvider>;
}

describe("accesibilidad de los formularios del panel", () => {
  beforeAll(async () => {
    await i18n.changeLanguage("es");
  });

  it("el control del harness: un campo sin etiqueta sí falla", async () => {
    const { container } = render(<input type="text" />);
    const results = await axe.run(container, {
      rules: { "color-contrast": { enabled: false } },
    });
    expect(results.violations.map((v) => v.id)).toContain("label");
  });

  it("formulario de reto nuevo no tiene fallos de axe", async () => {
    const { container } = render(
      wrap(
        <ChallengeForm
          initial={null}
          pending={false}
          error={null}
          onSubmit={vi.fn()}
          onCancel={vi.fn()}
        />,
      ),
    );
    await expectNoAxeViolations(container);
  });

  it("formulario de reto con error de guardado no tiene fallos de axe", async () => {
    const { container } = render(
      wrap(
        <ChallengeForm
          initial={null}
          pending={false}
          error="Ya existe un reto con esa clave"
          onSubmit={vi.fn()}
          onCancel={vi.fn()}
        />,
      ),
    );
    await expectNoAxeViolations(container);
  });

  it("formulario de lugar nuevo no tiene fallos de axe", async () => {
    const { container } = render(
      wrap(
        <PlaceForm
          initial={null}
          pending={false}
          error={null}
          onSubmit={vi.fn()}
          onCancel={vi.fn()}
        />,
      ),
    );
    await expectNoAxeViolations(container);
  });

  it("formulario de ficha natural nueva no tiene fallos de axe", async () => {
    const { container } = render(
      wrap(
        <AreaForm
          initial={null}
          pending={false}
          error={null}
          onSubmit={vi.fn()}
          onCancel={vi.fn()}
        />,
      ),
    );
    await expectNoAxeViolations(container);
  });
});
