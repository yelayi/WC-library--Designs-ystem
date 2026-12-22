// SPDX-License-Identifier: MIT
/*
 * Copyright (c) 2024, iO-Market
 */
import { describe, it, expect, vi, beforeEach, Mock } from "vitest";
import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { OrganisationList, CompanyItem } from "./OrganisationList";
import { useTranslation } from "../language/LanguageContext";
import { fetchCompanies } from "../services/endpoints/cdm";

vi.mock("../services/endpoints/cdm", () => ({
  fetchCompanies: vi.fn(),
}));

const mockCompanies: CompanyItem[] = [
  {
    id: "c1",
    name: "Geberit AG",
    email: "invoice.ch@geberit.com",
    uid: "CHE-101.234.567",
    sector: "Manufacturing",
    location: "Jona, CH",
    initials: "GB",
  },
  {
    id: "c2",
    name: "Sika Schweiz AG",
    email: "finance@ch.sika.com",
    uid: "CHE-222.333.444",
    sector: "Chemicals",
    location: "Zürich, CH",
    initials: "SK",
  },
];

describe("OrganisationList", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useTranslation.getState().setLanguage("en");
    (fetchCompanies as Mock).mockResolvedValue({
      data: {
        data: [
          {
            id: "api-1",
            name: "API Corp",
            registration_number: "CHE-999.888.777",
            is_active: true,
            customer_mail: [{ EmailAddress: "info@apicorp.ch" }],
            addresses: [
              {
                is_primary: true,
                CityName: "Bern",
                CountryCode: "CH",
              },
            ],
          },
        ],
        total: 1,
        count: 1,
      },
    });
  });

  it("renders companies and column headers", () => {
    render(<OrganisationList companies={mockCompanies} />);

    expect(screen.getByText("Geberit AG")).toBeInTheDocument();
    expect(screen.getByText("Sika Schweiz AG")).toBeInTheDocument();
    expect(screen.getByText("CHE-101.234.567")).toBeInTheDocument();
    expect(screen.getAllByText("Jona, CH").length).toBeGreaterThanOrEqual(1);
  });

  it("filters companies based on search input", () => {
    render(<OrganisationList companies={mockCompanies} />);

    const searchInput = document.querySelector('input[placeholder*="Search"]') as HTMLInputElement;
    fireEvent.change(searchInput, { target: { value: "Sika" } });

    expect(screen.getByText("Sika Schweiz AG")).toBeInTheDocument();
    expect(screen.queryByText("Geberit AG")).not.toBeInTheDocument();
  });

  it("calls onManage when Manage button is clicked", () => {
    const onManage = vi.fn();
    render(<OrganisationList companies={mockCompanies} onManage={onManage} />);

    const manageButtons = screen.getAllByRole("button", { name: /Manage|Verwalten/i });
    fireEvent.click(manageButtons[0]);

    expect(onManage).toHaveBeenCalledWith(mockCompanies[0]);
  });

  it("shows empty state when no companies match", () => {
    render(<OrganisationList companies={mockCompanies} />);

    const searchInput = document.querySelector('input[placeholder*="Search"]') as HTMLInputElement;
    fireEvent.change(searchInput, { target: { value: "NonExistentCompany" } });

    expect(screen.getByText(/No companies found matching your search|Keine Unternehmen gefunden/i)).toBeInTheDocument();
  });

  it("toggles column filter visibility when Filter button is clicked", () => {
    render(<OrganisationList companies={mockCompanies} />);

    expect(document.querySelectorAll('input[placeholder*="Filter"]').length).toBe(2);

    const filterButton = screen.getByRole("button", { name: /Filter/i });
    fireEvent.click(filterButton);

    expect(document.querySelectorAll('input[placeholder*="Filter"]').length).toBe(0);
  });

  it("calls fetchCompanies API with debounced search and customer_name query in autoFetch mode", async () => {
    render(<OrganisationList autoFetch={true} />);

    await waitFor(() => {
      expect(fetchCompanies).toHaveBeenCalledWith(
        expect.objectContaining({
          limit: 10,
          offset: 0,
          search: undefined,
          customer_name: undefined,
        })
      );
    });

    // Enter search term
    const searchInput = document.querySelector('input[placeholder*="Search"]') as HTMLInputElement;
    fireEvent.change(searchInput, { target: { value: "TestSearch" } });

    await waitFor(
      () => {
        expect(fetchCompanies).toHaveBeenCalledWith(
          expect.objectContaining({
            limit: 10,
            offset: 0,
            search: "TestSearch",
          })
        );
      },
      { timeout: 1000 }
    );

    // Enter company name filter
    const nameFilterInput = document.querySelectorAll('input[placeholder*="Filter"]')[0] as HTMLInputElement;
    fireEvent.change(nameFilterInput, { target: { value: "TestCompany" } });

    await waitFor(
      () => {
        expect(fetchCompanies).toHaveBeenCalledWith(
          expect.objectContaining({
            limit: 10,
            offset: 0,
            search: "TestSearch",
            customer_name: "TestCompany",
          })
        );
      },
      { timeout: 1000 }
    );
  });

  it("calls onManage on Manage click and onRowClick on row click independently", () => {
    const onManage = vi.fn();
    const onRowClick = vi.fn();
    render(
      <OrganisationList
        companies={mockCompanies}
        onManage={onManage}
        onRowClick={onRowClick}
      />,
    );

    const manageButtons = screen.getAllByRole("button", {
      name: /Manage|Verwalten/i,
    });
    fireEvent.click(manageButtons[0]);
    expect(onManage).toHaveBeenCalledWith(mockCompanies[0]);
    expect(onRowClick).not.toHaveBeenCalled();

    fireEvent.click(screen.getByText("Sika Schweiz AG"));
    expect(onRowClick).toHaveBeenCalledWith(mockCompanies[1]);
  });

  it("preserves full company details on mapped items for edit prefill", async () => {
    (fetchCompanies as Mock).mockResolvedValueOnce({
      data: {
        data: [
          {
            id: "api-42",
            name: "Full Corp",
            CustomerName1: "Full Corp",
            CustomerName2: "AG",
            TaxNumber1: "CHE111222333",
            is_active: true,
            customer_mail: [{ EmailAddress: "hello@fullcorp.ch", OrdinalNumber: 2 }],
            customer_phone: [{ PhoneNumber: "+41441234567", OrdinalNumber: 2 }],
            addresses: [
              {
                is_primary: true,
                StreetName: "Bahnhofstrasse 10",
                StreetPostalCode: "8001",
                CityName: "Zurich",
                CountryCode: "CH",
              },
            ],
          },
        ],
        total: 1,
      },
    });

    const onFetchSuccess = vi.fn();
    const onManage = vi.fn();
    render(
      <OrganisationList
        autoFetch={true}
        onFetchSuccess={onFetchSuccess}
        onManage={onManage}
      />,
    );

    await waitFor(() => {
      expect(onFetchSuccess).toHaveBeenCalledWith([
        expect.objectContaining({
          id: "api-42",
          customerName1: "Full Corp",
          customerName2: "AG",
          taxNumber: "CHE-111.222.333",
          streetName: "Bahnhofstrasse 10",
          streetPostalCode: "8001",
          city: "Zurich",
          country: "CH",
          email: "hello@fullcorp.ch",
          phoneNumber: "+41441234567",
          ordinalNumber: 2,
        }),
      ]);
    });

    const manageBtn = screen.getByRole("button", { name: /Manage|Verwalten/i });
    fireEvent.click(manageBtn);
    expect(onManage).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "api-42",
        customerName2: "AG",
        streetName: "Bahnhofstrasse 10",
        phoneNumber: "+41441234567",
      }),
    );
  });
});
