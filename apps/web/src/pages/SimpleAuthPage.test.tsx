import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import SimpleAuthPage from "./SimpleAuthPage";

const auth = vi.hoisted(() => ({
  user: null as { email: string; firstName?: string } | null,
  isAuthenticated: false,
  isLoading: false,
  logout: vi.fn(),
}));

vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({ ...auth, token: null }),
}));

vi.mock("@/lib/neonAuth", () => ({
  handleOAuthCallback: vi.fn(),
  loginWithGoogle: vi.fn(),
}));

describe("SimpleAuthPage", () => {
  beforeEach(() => {
    auth.user = null;
    auth.isAuthenticated = false;
    auth.isLoading = false;
  });

  it("offers Google sign-in only", () => {
    render(
      <MemoryRouter initialEntries={["/login"]}>
        <Routes>
          <Route path="/login" element={<SimpleAuthPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByRole("button", { name: /continue with google/i })).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/password/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/email and password/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/create an account/i)).not.toBeInTheDocument();
  });
});
