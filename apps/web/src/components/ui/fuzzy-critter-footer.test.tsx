import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import FuzzyCritterFooter from "./fuzzy-critter-footer";

describe("FuzzyCritterFooter", () => {
  it("renders the Xumiii footer navigation and wordmark", () => {
    render(
      <FuzzyCritterFooter
        name="xumiii"
        wordmark="XUMIII"
        columns={[{ title: "Discover", links: [{ label: "Pre-order", href: "/preorder" }] }]}
        legal={[]}
        sound={false}
      />,
    );

    expect(screen.getByText("xumiii")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "XUMIII" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Pre-order" })).toHaveAttribute("href", "/preorder");
    expect(screen.getByRole("button", { name: "Drop them again" })).toBeInTheDocument();
  });
});
