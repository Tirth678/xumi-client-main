import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { describe, expect, it } from "vitest";
import SneakerProductHero from "./sneaker-product-hero";

function Destination() {
  const location = useLocation();
  return <p>Preorder destination: {location.pathname}{location.search}</p>;
}

describe("XUMI product hero", () => {
  it("offers only White and Black and carries the selected finish into preorder", () => {
    render(
      <MemoryRouter initialEntries={["/"]}>
        <Routes>
          <Route path="/" element={<SneakerProductHero />} />
          <Route path="/preorder" element={<Destination />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByRole("button", { name: "White" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Black" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Black" }));
    expect(screen.getByText("Black XUMI")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Pre-order XUMI/ }));
    expect(screen.getByText("Preorder destination: /preorder?color=Black")).toBeTruthy();
  });
});
