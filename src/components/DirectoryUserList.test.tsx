// SPDX-License-Identifier: MIT
/*
 * Copyright (c) 2024, iO-Market
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { DirectoryUserList, DirectoryUser } from "./DirectoryUserList";
import { useTranslation } from "../language/LanguageContext";

const mockUsers: DirectoryUser[] = [
  {
    id: "u1",
    name: "Thomas Müller",
    email: "t.mueller@sika.com",
    avatarInitials: "TM",
    companyId: "sika-ag",
    companyName: "Sika AG",
    companyLogo: "SK",
    role: "Tenant Administrator",
    groups: ["Accounts Payable Team"],
    status: "Active",
    policyLevel: "L2 Standard Authorization ($25k)",
    lastActive: "Just now",
  },
  {
    id: "u2",
    name: "Petra Schmidt",
    email: "p.schmidt@geberit.com",
    avatarInitials: "PS",
    companyId: "geberit-ag",
    companyName: "Geberit AG",
    companyLogo: "GB",
    role: "Standard Viewer",
    groups: ["Finance & Controlling"],
    status: "Pending",
    policyLevel: "L1 Viewer",
    lastActive: "Yesterday",
  },
];

const mockCompanies = [
  { id: "sika-ag", name: "Sika AG" },
  { id: "geberit-ag", name: "Geberit AG" },
];

const renderComponent = (props: Partial<React.ComponentProps<typeof DirectoryUserList>> = {}) => {
  return render(
    <DirectoryUserList
      users={mockUsers}
      companiesList={mockCompanies}
      company={null}
      setCompany={vi.fn()}
      {...props}
    />
  );
};

describe("DirectoryUserList", () => {
  beforeEach(() => {
    useTranslation.getState().setLanguage("en");
  });

  it("renders users and column headers", () => {
    renderComponent();

    expect(screen.getByText("Thomas Müller")).toBeInTheDocument();
    expect(screen.getByText("Petra Schmidt")).toBeInTheDocument();
    expect(screen.getByText("t.mueller@sika.com")).toBeInTheDocument();
    expect(screen.getAllByText("Sika AG").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Geberit AG").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Tenant Administrator").length).toBeGreaterThanOrEqual(1);
  });

  it("filters users by search input", () => {
    renderComponent();

    const searchInput = document.querySelector('input[placeholder*="Search user"]') as HTMLInputElement;
    fireEvent.change(searchInput, { target: { value: "Thomas" } });

    expect(screen.getByText("Thomas Müller")).toBeInTheDocument();
    expect(screen.queryByText("Petra Schmidt")).not.toBeInTheDocument();
  });

  it("calls onManage when Manage button is clicked", () => {
    const onManage = vi.fn();
    renderComponent({ onManage });

    const manageButtons = screen.getAllByRole("button", { name: /Manage|Verwalten/i });
    fireEvent.click(manageButtons[0]);

    expect(onManage).toHaveBeenCalledWith(mockUsers[0]);
  });

  it("shows empty state when no users match", () => {
    renderComponent();

    const searchInput = document.querySelector('input[placeholder*="Search user"]') as HTMLInputElement;
    fireEvent.change(searchInput, { target: { value: "NonExistentUser" } });

    expect(screen.getByText(/No users found matching your search/i)).toBeInTheDocument();
  });

  it("toggles column filters when Filter button is clicked", () => {
    renderComponent();

    const filterButton = screen.getByRole("button", { name: /Filter/i });
    fireEvent.click(filterButton);

    expect(document.querySelectorAll('input[placeholder*="Filter"]').length).toBe(0);
  });

  it("displays server-paginated total items and multiple pages in footer", () => {
    renderComponent({
      currentPage: 1,
      totalPages: 8,
      totalItems: 71,
      limit: 10,
    });

    expect(screen.getByText(/Showing 1-10 of 71 entries/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Page 8/i })).toBeInTheDocument();
  });

  it("calls onPageChange when a pagination page button is clicked", () => {
    const onPageChange = vi.fn();
    renderComponent({
      currentPage: 1,
      totalPages: 8,
      totalItems: 71,
      limit: 10,
      onPageChange,
    });

    const page2Button = screen.getByRole("button", { name: /Page 2/i });
    fireEvent.click(page2Button);

    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  it("renders delete button and opens confirmation modal on click", () => {
    renderComponent();

    const deleteButtons = screen.getAllByRole("button", { name: /Delete/i });
    expect(deleteButtons.length).toBeGreaterThanOrEqual(1);

    fireEvent.click(deleteButtons[0]);

    expect(screen.getByText(/Are you sure you want to delete this user/i)).toBeInTheDocument();
    expect(screen.getAllByText("Thomas Müller").length).toBeGreaterThanOrEqual(2);
  });

  it("closes delete confirmation modal on cancel", () => {
    renderComponent();

    const deleteButtons = screen.getAllByRole("button", { name: /Delete/i });
    fireEvent.click(deleteButtons[0]);

    expect(screen.getByText(/Are you sure you want to delete this user/i)).toBeInTheDocument();

    const cancelButton = screen.getByRole("button", { name: /Cancel|Abbrechen/i });
    fireEvent.click(cancelButton);

    expect(screen.queryByText(/Are you sure you want to delete this user/i)).not.toBeInTheDocument();
  });

  it("calls onDelete and onDeleteSuccess on confirm delete", async () => {
    const onDelete = vi.fn().mockResolvedValue(undefined);
    const onDeleteSuccess = vi.fn();

    renderComponent({ onDelete, onDeleteSuccess });

    const deleteButtons = screen.getAllByRole("button", { name: /Delete/i });
    fireEvent.click(deleteButtons[0]);

    const confirmButton = screen.getByRole("button", { name: /Delete User|Benutzer löschen/i });
    fireEvent.click(confirmButton);

    await vi.waitFor(() => {
      expect(onDelete).toHaveBeenCalledWith(mockUsers[0]);
      expect(onDeleteSuccess).toHaveBeenCalledWith(mockUsers[0]);
    });
  });

  it("triggers onManage only on Manage click and onRowClick on row click", () => {
    const onManage = vi.fn();
    const onRowClick = vi.fn();

    renderComponent({ onManage, onRowClick });

    const manageButtons = screen.getAllByRole("button", { name: /Manage|Verwalten/i });
    fireEvent.click(manageButtons[0]);
    expect(onManage).toHaveBeenCalledWith(mockUsers[0]);
    expect(onRowClick).not.toHaveBeenCalled();

    fireEvent.click(screen.getByText("Petra Schmidt"));
    expect(onRowClick).toHaveBeenCalledWith(mockUsers[1]);
  });
});
