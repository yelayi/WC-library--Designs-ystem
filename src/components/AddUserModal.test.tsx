// SPDX-License-Identifier: MIT
/*
 * Copyright (c) 2024, iO-Market
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { AddUserModal, CompanyOption } from './AddUserModal';
import { useTranslation } from '../language/LanguageContext';
import { updateEntityUser } from '../services/cdm';
import { getRolesListWithPolicy } from '../services/endpoints/rbac';

vi.mock('../services/cdm', () => ({
  addEntityUser: vi.fn(),
  updateEntityUser: vi.fn(),
}));

vi.mock('../services/endpoints/rbac', () => ({
  getRolesListWithPolicy: vi.fn(),
}));

const mockCompanies: CompanyOption[] = [
  { id: 'comp-1', name: 'Acme Corp' },
  { id: 'comp-2', name: 'Globex Inc' },
];

describe('AddUserModal', () => {
  beforeEach(() => {
    useTranslation.getState().setLanguage('en');
    vi.clearAllMocks();
    (getRolesListWithPolicy as any).mockResolvedValue({
      data: {
        roles: [
          { role_id: 'role-1', role_name: 'Viewer', role_type: 'user' },
          { role_id: 'role-2', role_name: 'Accountant', role_type: 'user' },
          { role_id: 'role-3', role_name: 'Platform Admin', role_type: 'admin' },
        ],
      },
    });
  });

  it('does not render content when isOpen is false', () => {
    render(
      <AddUserModal
        isOpen={false}
        onClose={vi.fn()}
      />
    );

    expect(screen.queryByText(/Invite New User/i)).not.toBeInTheDocument();
  });

  it('hides company selector when entityId is provided via props', () => {
    render(
      <AddUserModal
        isOpen={true}
        onClose={vi.fn()}
        entityId="comp-1"
        companyName="Acme Corp"
        companies={mockCompanies}
      />
    );

    expect(screen.getByText(/Add User to Acme Corp/i)).toBeInTheDocument();
    expect(screen.queryByText(/Assigned Company \(Tenant\)/i)).not.toBeInTheDocument();
  });

  it('shows company selector when entityId is not provided', () => {
    render(
      <AddUserModal
        isOpen={true}
        onClose={vi.fn()}
        companies={mockCompanies}
      />
    );

    expect(screen.getByText(/Invite New User/i)).toBeInTheDocument();
    expect(screen.getByText(/Assigned Company \(Tenant\)/i)).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Acme Corp' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Globex Inc' })).toBeInTheDocument();
  });

  it('shows validation errors when submitting with empty fields', async () => {
    render(
      <AddUserModal
        isOpen={true}
        onClose={vi.fn()}
        companies={mockCompanies}
      />
    );

    const submitBtn = screen.getByRole('button', { name: /Send Invitation/i });
    fireEvent.click(submitBtn);

    expect(await screen.findByText(/First name is required/i)).toBeInTheDocument();
    expect(screen.getByText(/Last name is required/i)).toBeInTheDocument();
    expect(screen.getByText(/Email is required/i)).toBeInTheDocument();
  });

  it('submits with preassigned entityId and displays toast success', async () => {
    const mockAddUserFn = vi.fn().mockResolvedValue({ id: 'usr-1' });
    const mockOnSuccess = vi.fn();
    const mockOnClose = vi.fn();
    const mockToast = {
      success: vi.fn(),
      error: vi.fn(),
    };

    render(
      <AddUserModal
        isOpen={true}
        onClose={mockOnClose}
        entityId="comp-1"
        companyName="Acme Corp"
        addUserFn={mockAddUserFn}
        onSuccess={mockOnSuccess}
        toast={mockToast}
      />
    );

    fireEvent.change(screen.getByPlaceholderText(/First Name/i), { target: { value: 'John' } });
    fireEvent.change(screen.getByPlaceholderText(/Last Name/i), { target: { value: 'Doe' } });
    fireEvent.change(screen.getByPlaceholderText(/user@company.com/i), { target: { value: 'john.doe@acme.com' } });

    await screen.findByRole('option', { name: 'Viewer' });

    fireEvent.click(screen.getByRole('button', { name: /Send Invitation/i }));

    await waitFor(() => {
      expect(mockAddUserFn).toHaveBeenCalledWith(
        'comp-1',
        expect.objectContaining({
          firstName: 'John',
          lastName: 'Doe',
          email: 'john.doe@acme.com',
          role: 'Viewer',
          status: 'Active',
        })
      );
    });

    expect(mockToast.success).toHaveBeenCalledWith('User created successfully');
    expect(mockOnSuccess).toHaveBeenCalledWith({ id: 'usr-1' });
    expect(mockOnClose).toHaveBeenCalled();
  });

  it('submits with user-selected company when no entityId is provided', async () => {
    const mockAddUserFn = vi.fn().mockResolvedValue({ id: 'usr-2' });
    const mockOnClose = vi.fn();
    const mockToast = {
      success: vi.fn(),
      error: vi.fn(),
    };

    render(
      <AddUserModal
        isOpen={true}
        onClose={mockOnClose}
        companies={mockCompanies}
        addUserFn={mockAddUserFn}
        toast={mockToast}
      />
    );

    fireEvent.change(screen.getByPlaceholderText(/First Name/i), { target: { value: 'Jane' } });
    fireEvent.change(screen.getByPlaceholderText(/Last Name/i), { target: { value: 'Smith' } });
    fireEvent.change(screen.getByPlaceholderText(/user@company.com/i), { target: { value: 'jane@globex.com' } });

    await screen.findByRole('option', { name: 'Viewer' });

    // Select Globex Inc
    const selects = screen.getAllByRole('combobox');
    const companySelect = selects[0];
    fireEvent.change(companySelect, { target: { value: 'comp-2' } });

    fireEvent.click(screen.getByRole('button', { name: /Send Invitation/i }));

    await waitFor(() => {
      expect(mockAddUserFn).toHaveBeenCalledWith(
        'comp-2',
        expect.objectContaining({
          firstName: 'Jane',
          lastName: 'Smith',
          email: 'jane@globex.com',
        })
      );
    });

    expect(mockToast.success).toHaveBeenCalledWith('User created successfully');
    expect(mockOnClose).toHaveBeenCalled();
  });

  it('prefills fields in edit mode and submits via default updateEntityUser without calling onAddUser', async () => {
    (updateEntityUser as any).mockResolvedValue({ data: { ok: true } });
    const mockOnSuccess = vi.fn();
    const mockOnAddUser = vi.fn();
    const mockOnClose = vi.fn();
    const mockToast = {
      success: vi.fn(),
      error: vi.fn(),
    };

    render(
      <AddUserModal
        isOpen={true}
        onClose={mockOnClose}
        companies={mockCompanies}
        isEdit={true}
        userId="identity-99"
        initialData={{
          firstName: 'Thomas',
          lastName: 'Müller',
          email: 't.mueller@acme.com',
          role: 'Tenant Administrator',
          entityId: 'comp-2',
          status: 'Active',
        }}
        onSuccess={mockOnSuccess}
        onAddUser={mockOnAddUser}
        toast={mockToast}
      />,
    );

    expect(screen.getByText(/Edit User/i)).toBeInTheDocument();
    const firstNameInput = screen.getByPlaceholderText(/First Name/i) as HTMLInputElement;
    expect(firstNameInput.value).toBe('Thomas');
    expect((screen.getByPlaceholderText(/Last Name/i) as HTMLInputElement).value).toBe('Müller');
    expect((screen.getByPlaceholderText(/user@company.com/i) as HTMLInputElement).value).toBe(
      't.mueller@acme.com',
    );
    const selects = screen.getAllByRole('combobox') as HTMLSelectElement[];
    expect(selects[0].value).toBe('comp-2');
    expect(selects[1].value).toBe('Tenant Administrator');

    fireEvent.change(firstNameInput, { target: { value: 'Thomas Updated' } });
    fireEvent.click(screen.getByRole('button', { name: /Save Changes/i }));

    await waitFor(() => {
      expect(updateEntityUser).toHaveBeenCalledWith(
        'comp-2',
        'identity-99',
        expect.objectContaining({
          firstName: 'Thomas Updated',
          lastName: 'Müller',
          email: 't.mueller@acme.com',
          role: 'Tenant Administrator',
        }),
      );
    });

    expect(mockOnAddUser).not.toHaveBeenCalled();
    expect(mockToast.success).toHaveBeenCalledWith('User updated successfully');
    expect(mockOnSuccess).toHaveBeenCalled();
    expect(mockOnClose).toHaveBeenCalled();
  });

  it('fetches roles via getRolesListWithPolicy and only displays roles with role_type === "user"', async () => {
    render(
      <AddUserModal
        isOpen={true}
        onClose={vi.fn()}
        entityId="comp-1"
      />
    );

    expect(getRolesListWithPolicy).toHaveBeenCalledTimes(1);

    expect(await screen.findByRole('option', { name: 'Viewer' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Accountant' })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'Platform Admin' })).not.toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'Administrator' })).not.toBeInTheDocument();
  });

  it('falls back cleanly when getRolesListWithPolicy fails', async () => {
    (getRolesListWithPolicy as any).mockRejectedValueOnce(new Error('Network error'));

    render(
      <AddUserModal
        isOpen={true}
        onClose={vi.fn()}
        entityId="comp-1"
      />
    );

    await waitFor(() => {
      expect(getRolesListWithPolicy).toHaveBeenCalledTimes(1);
    });

    expect(await screen.findByRole('option', { name: /Select Role/i })).toBeInTheDocument();
  });
});
