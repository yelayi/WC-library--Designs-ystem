import { describe, it, expect, beforeEach, vi, Mock } from "vitest";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import React from "react";
import { DebitDirectTab } from "./DebitDirectTab";
import { toast } from "./ToastContext";
import { useTranslation } from "../language/LanguageContext";
import {
  getDirectDebitSubscribeData,
  getDirectDebitSearchList,
  postDirectDebitRequest,
} from "../services/ebill";

vi.mock("../services/ebill", () => ({
  getDirectDebitSubscribeData: vi.fn(),
  getDirectDebitSearchList: vi.fn(),
  postDirectDebitRequest: vi.fn(),
}));

const mockItems = [
  {
    recipient_details: {
      recipient_id: "EB-200456",
      name: "Novartis Pharma Services",
      type: "Company",
    },
    billRecipientId: "EB-200456",
    emailAddress: "billing@novartis.ch",
    enterpriseIdentificationNumber: "CHE-123.456.789",
    ebillSubmissionStatus: "ALLOWED",
    status: "Authorized",
    authorization: "CHF",
  },
  {
    recipient_details: {
      recipient_id: "EB-300789",
      name: "Elena Rossi",
      type: "Individual",
    },
    billRecipientId: "EB-300789",
    emailAddress: "elena.rossi@ticino.ch",
    ebillSubmissionStatus: "ALLOWED",
    status: "Requested",
    authorization: "CHF",
  },
];

describe("DebitDirectTab Component Translations and Interactions", () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    (getDirectDebitSubscribeData as Mock).mockResolvedValue({
      data: {
        items: mockItems,
        total: 2,
      },
    });
    await useTranslation.getState().setApp("octosuite");
  });

  it("renders correctly with English translations", async () => {
    useTranslation.setState({ language: "en" });
    render(<DebitDirectTab billerId="biller-1" />);

    expect(screen.getByText("eBill Recipients")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Enter the bill recipient's email address, bill recipient ID, or enterprise identification number (UID) to verify if the recipient can receive electronic invoices and direct debits.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText(
        "Enter bill recipient email address, bill recipient ID, or enterprise identification number (UID)...",
      ),
    ).toBeInTheDocument();
    expect(screen.getAllByText("Request Direct Debit").length).toBeGreaterThan(
      0,
    );
    expect(screen.getByText("All Recipients")).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText("Novartis Pharma Services")).toBeInTheDocument();
      expect(screen.getByText("Elena Rossi")).toBeInTheDocument();
    });
  });

  it("renders correctly with German translations", async () => {
    useTranslation.setState({ language: "de" });
    render(<DebitDirectTab billerId="biller-1" />);

    expect(screen.getByText("eBill-Empfänger")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Geben Sie die E-Mail-Adresse des Rechnungsempfängers, die Rechnungsempfänger-ID oder die Unternehmens-Identifikationsnummer (UID) ein, um zu prüfen, ob der Empfänger elektronische Rechnungen und Direct Debit empfangen kann.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText(
        "E-Mail-Adresse, Rechnungsempfänger-ID oder Unternehmens-Identifikationsnummer (UID) eingeben...",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getAllByText("Direct Debit anfordern").length,
    ).toBeGreaterThan(0);
    expect(screen.getByText("Alle Empfänger")).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText("Novartis Pharma Services")).toBeInTheDocument();
      expect(screen.getByText("Elena Rossi")).toBeInTheDocument();
    });
  });

  it("filters recipients by tab and opens recipient details", async () => {
    useTranslation.setState({ language: "en" });
    render(<DebitDirectTab billerId="biller-1" />);

    await waitFor(() => {
      expect(screen.getByText("Novartis Pharma Services")).toBeInTheDocument();
      expect(screen.getByText("Elena Rossi")).toBeInTheDocument();
    });

    // Switch to DD Pending tab
    fireEvent.click(screen.getByRole("button", { name: /DD Pending/ }));

    expect(
      screen.queryByText("Novartis Pharma Services"),
    ).not.toBeInTheDocument();
    expect(screen.getByText("Elena Rossi")).toBeInTheDocument();

    // Click "View Details" for Elena Rossi
    const detailsButtons = screen.getAllByRole("button", {
      name: "View Details",
    });
    fireEvent.click(detailsButtons[0]);

    await waitFor(() => {
      expect(screen.getByText("Recipient Type")).toBeInTheDocument();
      expect(screen.getByText("Mandate Reference")).toBeInTheDocument();
      expect(
        screen.getAllByText("elena.rossi@ticino.ch").length,
      ).toBeGreaterThanOrEqual(2);
    });
  });

  it("submits a direct debit request for a recipient", async () => {
    (postDirectDebitRequest as Mock).mockResolvedValue({ status: 200 });
    useTranslation.setState({ language: "en" });
    render(<DebitDirectTab billerId="biller-1" />);

    // Open Request modal using the header button
    const requestButtons = screen.getAllByText("Request Direct Debit");
    fireEvent.click(requestButtons[0]);

    await waitFor(() => {
      expect(
        screen.getByPlaceholderText("e.g. iomarket AG"),
      ).toBeInTheDocument();
    });

    fireEvent.change(screen.getByPlaceholderText("e.g. iomarket AG"), {
      target: { value: "Test Company" },
    });
    fireEvent.change(screen.getByPlaceholderText("support@io-market.com"), {
      target: { value: "test@company.ch" },
    });

    // Click Request inside modal
    const submitBtn = screen.getByRole("button", { name: "Request" });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(postDirectDebitRequest).toHaveBeenCalledWith(
        "biller-1",
        expect.objectContaining({
          billRecipientIdentification: {
            emailAddress: "test@company.ch",
          },
          currencyCode: "CHF",
          chargebackMode: "SUPPORTED",
        }),
      );
    });
  });

  it("performs search when user types in the search input", async () => {
    (getDirectDebitSearchList as Mock).mockResolvedValue({
      data: {
        items: [mockItems[0]],
      },
    });

    useTranslation.setState({ language: "en" });
    render(<DebitDirectTab billerId="biller-1" />);

    const searchInput = screen.getByPlaceholderText(
      "Enter bill recipient email address, bill recipient ID, or enterprise identification number (UID)...",
    );
    fireEvent.change(searchInput, {
      target: { value: "elena.rossi@ticino.ch" },
    });

    await waitFor(
      () => {
        expect(getDirectDebitSearchList).toHaveBeenCalledWith("biller-1", [
          {
            emailAddress: "elena.rossi@ticino.ch",
          },
        ]);
      },
      { timeout: 1500 },
    );
  });

  it("only assigns valid email, numeric billRecipientId, or CHE[0-9]{9} UID and ignores empty or non-matching items", async () => {
    (getDirectDebitSearchList as Mock).mockResolvedValue({
      data: {
        items: [mockItems[0]],
      },
    });

    useTranslation.setState({ language: "en" });
    render(<DebitDirectTab billerId="biller-1" />);

    const searchInput = screen.getByPlaceholderText(
      "Enter bill recipient email address, bill recipient ID, or enterprise identification number (UID)...",
    );
    fireEvent.change(searchInput, {
      target: {
        value:
          "elena.rossi@ticino.ch, , not-an-email, 4101001, CHE123456789, CHI123456789, CHE1234567890,",
      },
    });

    await waitFor(
      () => {
        expect(getDirectDebitSearchList).toHaveBeenCalledWith("biller-1", [
          { emailAddress: "elena.rossi@ticino.ch" },
          { billRecipientId: "4101001" },
          { enterpriseIdentificationNumber: "CHE123456789" },
        ]);
      },
      { timeout: 1500 },
    );
  });

  it("does not call getDirectDebitSearchList when query has no valid email, numeric ID, or CHE[0-9]{9}", async () => {
    useTranslation.setState({ language: "en" });
    render(<DebitDirectTab billerId="biller-1" />);

    const searchInput = screen.getByPlaceholderText(
      "Enter bill recipient email address, bill recipient ID, or enterprise identification number (UID)...",
    );
    fireEvent.change(searchInput, { target: { value: "Novartis" } });

    await new Promise((resolve) => setTimeout(resolve, 650));

    expect(getDirectDebitSearchList).not.toHaveBeenCalled();
  });

  it("renders unique rows without duplicates when multiple search items have null billRecipientId", async () => {
    (getDirectDebitSearchList as Mock).mockResolvedValue({
      data: {
        items: [
          {
            billRecipientId: null,
            emailAddress: "m.munees@iomarket.in",
            enterpriseIdentificationNumber: null,
            ebillSubmissionStatus: "NOT_ALLOWED",
            ebillDirectDebitProposalStatus: "NOT_ALLOWED",
            status: null,
          },
          {
            billRecipientId: null,
            emailAddress: "nibinninan.20260721-142811937@ebill.ch",
            enterpriseIdentificationNumber: null,
            ebillSubmissionStatus: "NOT_ALLOWED",
            ebillDirectDebitProposalStatus: "NOT_ALLOWED",
            status: null,
          },
          {
            billRecipientId: "41012265333953047",
            emailAddress: "athulayinippilly.20260721-142900242@ebill.ch",
            enterpriseIdentificationNumber: null,
            ebillSubmissionStatus: "ALLOWED",
            ebillDirectDebitProposalStatus: "NOT_ALLOWED",
            status: null,
          },
        ],
      },
    });

    useTranslation.setState({ language: "en" });
    render(<DebitDirectTab billerId="biller-1" />);

    const searchInput = screen.getByPlaceholderText(
      "Enter bill recipient email address, bill recipient ID, or enterprise identification number (UID)...",
    );
    fireEvent.change(searchInput, {
      target: {
        value:
          "m.munees@iomarket.in,nibinninan.20260721-142811937@ebill.ch,athulayinippilly.20260721-142900242@ebill.ch",
      },
    });

    await waitFor(
      () => {
        expect(getDirectDebitSearchList).toHaveBeenCalled();
        const table = screen.getByRole("table");
        expect(
          within(table).getByText("m.munees@iomarket.in"),
        ).toBeInTheDocument();
        expect(
          within(table).getByText("nibinninan.20260721-142811937@ebill.ch"),
        ).toBeInTheDocument();
        expect(
          within(table).getByText(
            "athulayinippilly.20260721-142900242@ebill.ch",
          ),
        ).toBeInTheDocument();
      },
      { timeout: 1500 },
    );

    const table = screen.getByRole("table");
    expect(within(table).getAllByText("m.munees@iomarket.in")).toHaveLength(1);
    expect(within(table).getAllByRole("row")).toHaveLength(4); // 1 header + 3 items
  });

  it("shows error toast and does not call getDirectDebitSearchList when more than 100 items are searched", async () => {
    const errorSpy = vi.spyOn(toast, "error").mockImplementation(() => {});
    useTranslation.setState({ language: "en" });
    render(<DebitDirectTab billerId="biller-1" />);

    const items101 = Array.from({ length: 101 }, (_, i) => String(1000 + i)).join(",");
    const searchInput = screen.getByPlaceholderText(
      "Enter bill recipient email address, bill recipient ID, or enterprise identification number (UID)...",
    );
    fireEvent.change(searchInput, { target: { value: items101 } });

    await waitFor(
      () => {
        expect(errorSpy).toHaveBeenCalledWith(
          "You can search a maximum of 100 items at a time.",
        );
      },
      { timeout: 1500 },
    );

    expect(getDirectDebitSearchList).not.toHaveBeenCalled();
    errorSpy.mockRestore();
  });

  it("calls getDirectDebitSearchList when exactly 100 items are searched", async () => {
    (getDirectDebitSearchList as Mock).mockResolvedValue({
      data: { items: [mockItems[0]] },
    });
    useTranslation.setState({ language: "en" });
    render(<DebitDirectTab billerId="biller-1" />);

    const items100 = Array.from({ length: 100 }, (_, i) => String(1000 + i)).join(",");
    const searchInput = screen.getByPlaceholderText(
      "Enter bill recipient email address, bill recipient ID, or enterprise identification number (UID)...",
    );
    fireEvent.change(searchInput, { target: { value: items100 } });

    await waitFor(
      () => {
        expect(getDirectDebitSearchList).toHaveBeenCalledWith(
          "biller-1",
          expect.arrayContaining([
            { billRecipientId: "1000" },
            { billRecipientId: "1099" },
          ]),
        );
      },
      { timeout: 1500 },
    );
    expect((getDirectDebitSearchList as Mock).mock.calls[0][1]).toHaveLength(100);
  });

  it("disables recipient name, eBill ID, and email inputs when Request Direct Debit modal is opened from a table row result", async () => {
    (getDirectDebitSubscribeData as Mock).mockResolvedValue({
      data: {
        items: [
          {
            billRecipientId: "41012105345252294",
            name: "Eligible Recipient AG",
            emailAddress: "eligible@company.ch",
            ebillSubmissionStatus: "ALLOWED",
            ebillDirectDebitProposalStatus: "ALLOWED",
          },
        ],
        total: 1,
      },
    });
    (postDirectDebitRequest as Mock).mockResolvedValue({ status: 200 });

    useTranslation.setState({ language: "en" });
    render(<DebitDirectTab billerId="biller-1" />);

    await waitFor(() => {
      expect(screen.getByText("Eligible Recipient AG")).toBeInTheDocument();
    });

    // Click the row-level "Request Direct Debit" button (index 1, after header button at index 0)
    const requestButtons = screen.getAllByRole("button", {
      name: /Request Direct Debit/,
    });
    fireEvent.click(requestButtons[1]);

    const nameInput = screen.getByPlaceholderText("e.g. John Adams");
    const ebillIdInput = screen.getByPlaceholderText("e.g. 41101000000142981");
    const emailInput = screen.getByPlaceholderText("support@io-market.com");

    expect(nameInput).toHaveValue("Eligible Recipient AG");
    expect(nameInput).toBeDisabled();
    expect((ebillIdInput as HTMLInputElement).value).toBe("41012105345252294");
    expect(ebillIdInput).toBeDisabled();
    expect(emailInput).toHaveValue("eligible@company.ch");
    expect(emailInput).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: "Request" }));

    await waitFor(() => {
      expect(postDirectDebitRequest).toHaveBeenCalledWith("biller-1", {
        billRecipientIdentification: {
          emailAddress: "eligible@company.ch",
          billRecipientId: "41012105345252294",
        },
        currencyCode: "CHF",
        chargebackMode: "SUPPORTED",
      });
    });

    // Re-opening from the header button keeps fields editable
    fireEvent.click(
      screen.getAllByRole("button", { name: /Request Direct Debit/ })[0],
    );
    expect(screen.getByPlaceholderText("e.g. iomarket AG")).not.toBeDisabled();
    expect(
      screen.getByPlaceholderText("e.g. CHE-109.842.128"),
    ).not.toBeDisabled();
    expect(
      screen.getByPlaceholderText("support@io-market.com"),
    ).not.toBeDisabled();
  });

  it("displays only valid search keys/values inside the search box and removes items on close click", async () => {
    (getDirectDebitSearchList as Mock).mockResolvedValue({
      data: { items: [mockItems[0]] },
    });
    useTranslation.setState({ language: "en" });
    render(<DebitDirectTab billerId="biller-1" />);

    const searchInput = screen.getByPlaceholderText(
      "Enter bill recipient email address, bill recipient ID, or enterprise identification number (UID)...",
    );

    // Mix valid tokens (email, numeric recipient ID, CHE UID) and invalid text
    fireEvent.change(searchInput, {
      target: {
        value:
          "billing@novartis.ch, invalid-token, 41012265333953047, CHE123456789, partial@",
      },
    });

    const box = screen.getByTestId("search-payload-box");
    expect(box).toHaveTextContent("Email:");
    expect(box).toHaveTextContent("billing@novartis.ch");
    expect(box).toHaveTextContent("Bill Recipient ID:");
    expect(box).toHaveTextContent("41012265333953047");
    expect(box).toHaveTextContent("UID:");
    expect(box).toHaveTextContent("CHE123456789");
    expect(box).not.toHaveTextContent("invalid-token");
    expect(box).not.toHaveTextContent("partial@");

    // Remove the bill recipient ID chip
    fireEvent.click(
      screen.getByRole("button", { name: "Remove 41012265333953047" }),
    );
    expect(box).not.toHaveTextContent("41012265333953047");
    expect(box).toHaveTextContent("billing@novartis.ch");
    expect(box).toHaveTextContent("CHE123456789");

    await waitFor(
      () => {
        expect(getDirectDebitSearchList).toHaveBeenLastCalledWith("biller-1", [
          { emailAddress: "billing@novartis.ch" },
          { enterpriseIdentificationNumber: "CHE123456789" },
        ]);
        expect(
          screen.getByText(
            /Showing \d+ result\(s\) for "billing@novartis\.ch, CHE123456789"/,
          ),
        ).toBeInTheDocument();
      },
      { timeout: 1500 },
    );

    // Remove remaining valid items -> clears invalid leftovers/search box hides once empty
    fireEvent.click(
      screen.getByRole("button", { name: "Remove billing@novartis.ch" }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Remove CHE123456789" }),
    );
    expect(screen.queryByTestId("search-payload-box")).not.toBeInTheDocument();
  });
});
