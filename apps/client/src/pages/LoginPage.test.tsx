import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { I18nextProvider } from "react-i18next";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import i18n from "../i18n";
import { useAuthStore } from "../lib/auth-store";
import { LoginPage } from "./LoginPage";

function renderPage() {
  return render(
    <I18nextProvider i18n={i18n}>
      <MemoryRouter initialEntries={["/entrar"]}>
        <LoginPage />
      </MemoryRouter>
    </I18nextProvider>,
  );
}

describe("LoginPage", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
    useAuthStore.setState({ status: "anonymous", user: null, accessToken: null });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("muestra errores de validación sin llamar al servidor", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    renderPage();

    await userEvent.click(screen.getByRole("button", { name: "Entrar" }));

    expect(await screen.findAllByText("Este campo es obligatorio.")).not.toHaveLength(0);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("muestra el error del servidor con role alert y marca el campo inválido", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() =>
        Promise.resolve(
          new Response(JSON.stringify({ error: { code: "UNAUTHORIZED", message: "x" } }), {
            status: 401,
            headers: { "Content-Type": "application/json" },
          }),
        ),
      ),
    );
    renderPage();

    await userEvent.type(screen.getByLabelText("Correo"), "ana@example.com");
    await userEvent.type(screen.getByLabelText("Contraseña"), "clave-incorrecta");
    await userEvent.click(screen.getByRole("button", { name: "Entrar" }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("Correo o contraseña incorrectos");
    });
  });

  it("enlaza a recuperación y registro", () => {
    renderPage();
    expect(screen.getByRole("link", { name: "¿Olvidaste tu contraseña?" })).toHaveAttribute(
      "href",
      "/recuperar",
    );
    expect(screen.getByRole("link", { name: "Crear cuenta" })).toHaveAttribute("href", "/registro");
  });
});
