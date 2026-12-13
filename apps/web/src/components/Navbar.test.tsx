import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ThemeProvider } from "next-themes";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Navbar from "./Navbar";

vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({ isAuthenticated: false, logout: vi.fn() }),
}));

describe("Navbar color theme", () => {
  beforeEach(() => {
    document.documentElement.classList.remove("dark", "light");
    localStorage.clear();
  });

  it("lets visitors switch between light and dark mode", async () => {
    render(
      <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false} storageKey="xumi-theme">
        <MemoryRouter>
          <Navbar />
        </MemoryRouter>
      </ThemeProvider>,
    );

    const darkModeButtons = await screen.findAllByRole("button", { name: "Switch to dark mode" });
    fireEvent.click(darkModeButtons[0]);

    await waitFor(() => {
      expect(document.documentElement).toHaveClass("dark");
      expect(screen.getAllByRole("button", { name: "Switch to light mode" })).toHaveLength(2);
    });
  });
});
