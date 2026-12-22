import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { FooterActions } from "./FooterActions";

vi.mock("../../../language/LanguageContext", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

describe("FooterActions", () => {
  it("hides submit button and shows next instead of save_next when isEditEbillDisabled is true", () => {
    const setActiveTab = vi.fn();
    const { rerender } = render(
      <FooterActions
        activeTab="DETAILS"
        setActiveTab={setActiveTab}
        loading={false}
        isEditMode={true}
        goBack={vi.fn()}
        handleSaveDetailsNext={vi.fn()}
        submitForm={vi.fn()}
        isEditEbillDisabled={true}
      />,
    );

    expect(screen.getByRole("button", { name: "next" })).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "save_next" }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "next" }));
    expect(setActiveTab).toHaveBeenCalledWith("BRANDING");

    rerender(
      <FooterActions
        activeTab="BRANDING"
        setActiveTab={setActiveTab}
        loading={false}
        isEditMode={true}
        goBack={vi.fn()}
        handleSaveDetailsNext={vi.fn()}
        submitForm={vi.fn()}
        isEditEbillDisabled={true}
      />,
    );

    expect(screen.getByRole("button", { name: "back" })).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "update" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "create" }),
    ).not.toBeInTheDocument();
  });
});
