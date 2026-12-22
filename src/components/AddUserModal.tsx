// SPDX-License-Identifier: MIT
/*
 * Copyright (c) 2024, iO-Market
 */
import React, { useState, useEffect } from 'react';
import { Modal, Button, Input } from './UI';
import { Select } from '../design-system';
import { useTranslation } from '../language/LanguageContext';
import { useToast } from './ToastContext';
import { AxiosError } from 'axios';
import {
  addEntityUser as defaultAddEntityUser,
  updateEntityUser as defaultUpdateEntityUser,
  NewUserForm,
  UpdateUserForm,
} from '../services/cdm';
import { getRolesListWithPolicy, TenantRole } from '../services/endpoints/rbac';

export interface CompanyOption {
  id: string;
  name: string;
}

export interface CompanyRoleOption {
  id: string | number;
  name: string;
  permissionsLevel?: string;
}

export interface AddUserInitialData {
  firstName?: string;
  lastName?: string;
  email?: string;
  role?: string;
  status?: string;
  entityId?: string;
  companyId?: string;
  authorizedChannels?: string[];
  language?: string;
}

export interface AddUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  entityId?: string;
  companyId?: string;
  companyName?: string;
  companies?: CompanyOption[];
  companyRoles?: CompanyRoleOption[];
  onSuccess?: (createdUser?: any) => void;
  onAddUser?: (user: {
    name: string;
    firstName: string;
    lastName: string;
    email: string;
    role: string;
    group?: string;
    companyId?: string;
    companyName?: string;
  }) => void;
  addUserFn?: (entityId: string, newUser: NewUserForm) => Promise<any>;
  updateUserFn?: (
    entityId: string,
    userId: string,
    updatedUser: UpdateUserForm,
  ) => Promise<any>;
  initialData?: AddUserInitialData | null;
  userId?: string;
  isEdit?: boolean;
  title?: string;
  t?: (key: string, variables?: any) => string;
  toast?: {
    success: (msg: string) => void;
    error: (msg: string) => void;
  };
}

const EMPTY_COMPANIES: CompanyOption[] = [];
const EMPTY_ERRORS: Record<string, string> = {};

export const AddUserModal: React.FC<AddUserModalProps> = ({
  isOpen,
  onClose,
  entityId,
  companyId,
  companyName,
  companies = EMPTY_COMPANIES,
  companyRoles,
  onSuccess,
  onAddUser,
  addUserFn,
  updateUserFn,
  initialData,
  userId,
  isEdit,
  title,
  t: customT,
  toast: customToast,
}) => {
  const { t: defaultT } = useTranslation();
  const wcToast = useToast();
  const activeToast = customToast || wcToast;
  const isEditMode = Boolean(isEdit || userId || initialData);

  const t = (key: string, fallback?: string): string => {
    if (customT) {
      const val = customT(key);
      if (val && val !== key) return val;
    }
    const val = defaultT(key as any);
    if (val && val !== key) return val;
    return fallback || key;
  };

  // 1. Entity resolution:
  // If entity is already provided (e.g. from CompanyDetail), hide selector.
  // If no entity is provided (e.g. from DirectoryUsers), show company dropdown.
  const preassignedEntityId = entityId || companyId;
  const showCompanySelector = !preassignedEntityId;

  // 2. Form state
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('');
  const [userRoles, setUserRoles] = useState<TenantRole[]>([]);
  const [isLoadingRoles, setIsLoadingRoles] = useState(false);
  const [selectedEntityId, setSelectedEntityId] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Active entity ID for the API call
  const activeEntityId = preassignedEntityId || selectedEntityId;

  const initialDataKey = JSON.stringify(initialData ?? null);

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen) {
      setFirstName(initialData?.firstName || '');
      setLastName(initialData?.lastName || '');
      setEmail(initialData?.email || '');
      const firstUserRole = userRoles[0]?.role_name || userRoles[0]?.name || '';
      setRole(initialData?.role || firstUserRole);
      setSelectedEntityId(
        initialData?.entityId || initialData?.companyId || companies[0]?.id || '',
      );
      setErrors(EMPTY_ERRORS);
      setIsSubmitting(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, companies, userId, initialDataKey]);

  // Fetch user roles (filtered to role_type === 'user') when modal opens
  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    const fetchRoles = async () => {
      setIsLoadingRoles(true);
      try {
        const res = await getRolesListWithPolicy();
        const data = res?.data;
        const roleItems: TenantRole[] =
          data?.roles || data?.data || (Array.isArray(data) ? data : []);
        const filtered = roleItems.filter(
          (r) => r.role_type === 'user' && Boolean(r.role_name || r.name),
        );

        if (isMounted) {
          setUserRoles(filtered);
          if (!initialData?.role && filtered.length > 0) {
            const roleNames = filtered.map((r) => r.role_name || r.name || '');
            setRole((prev) => (prev && roleNames.includes(prev) ? prev : roleNames[0]));
          }
        }
      } catch (err) {
        console.error('Failed to fetch roles in AddUserModal:', err);
        if (isMounted) {
          setUserRoles([]);
        }
      } finally {
        if (isMounted) {
          setIsLoadingRoles(false);
        }
      }
    };

    fetchRoles();

    return () => {
      isMounted = false;
    };
  }, [isOpen, initialData?.role]);

  // Keep selectedEntityId in sync if companies load asynchronously
  useEffect(() => {
    if (
      isOpen &&
      showCompanySelector &&
      !selectedEntityId &&
      !initialData?.entityId &&
      !initialData?.companyId &&
      companies.length > 0
    ) {
      setSelectedEntityId(companies[0].id);
    }
  }, [
    isOpen,
    showCompanySelector,
    selectedEntityId,
    companies,
    initialData?.entityId,
    initialData?.companyId,
  ]);

  // 3. Validation
  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!firstName.trim()) {
      newErrors.firstName = t('first_name_required', 'First name is required');
    }
    if (!lastName.trim()) {
      newErrors.lastName = t('last_name_required', 'Last name is required');
    }
    if (!email.trim()) {
      newErrors.email = t('email_required', 'Email address is required');
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      newErrors.email = t('email_invalid', 'Invalid email address format');
    }
    if (showCompanySelector && !selectedEntityId) {
      newErrors.company = t('company_required', 'Please select a company');
    }
    if (!role) {
      newErrors.role = t('role_required', 'Role is required');
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // 4. Submit handler
  const handleSubmit = async () => {
    if (!validate()) return;

    if (!activeEntityId) {
      activeToast.error(t('company_id_missing', 'Company ID is missing. Please select a company.'));
      return;
    }

    setIsSubmitting(true);
    try {
      const payload: NewUserForm = {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        role,
        status: initialData?.status || 'Active',
        authorizedChannels: initialData?.authorizedChannels || [],
        ...(initialData?.language ? { language: initialData.language } : {}),
      };

      let res: any;
      if (isEditMode) {
        if (!userId) {
          activeToast.error(t('user_id_missing', 'User ID is missing.'));
          return;
        }
        const submitUpdateFn = updateUserFn || defaultUpdateEntityUser;
        res = await submitUpdateFn(activeEntityId, userId, payload);
        activeToast.success(
          t('user_updated_successfully', 'User updated successfully'),
        );
      } else {
        const submitFn = addUserFn || defaultAddEntityUser;
        res = await submitFn(activeEntityId, payload);
        activeToast.success(
          t('user_created_successfully', 'User created successfully'),
        );
      }

      // Resolve company name for callback
      const selectedCompany = companies.find((c) => c.id === activeEntityId);
      const chosenCompanyName = companyName || selectedCompany?.name || '';

      onSuccess?.(res);
      if (!isEditMode) {
        onAddUser?.({
          name: `${firstName.trim()} ${lastName.trim()}`,
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: email.trim(),
          role,
          group: '',
          companyId: activeEntityId,
          companyName: chosenCompanyName,
        });
      }

      onClose();
    } catch (apiError: any) {
      console.error('Failed to add entity user:', apiError);
      let message = t('failed_to_save_user', 'Failed to save user');
      if (apiError instanceof AxiosError) {
        const responseData = apiError.response?.data as any;
        const detailMessage = responseData?.detail?.message || responseData?.message;
        if (detailMessage) {
          message = t(detailMessage, detailMessage);
        }
      }
      activeToast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const modalTitle =
    title ||
    (isEditMode
      ? t('edit_user', 'Edit User')
      : companyName
        ? t('add_user_to_company', `Add User to ${companyName}`)
        : t('invite_new_user', 'Invite New User'));

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={modalTitle}
      maxWidthClass="max-w-xl"
      footer={
        <div className="flex items-center justify-end gap-2">
          <Button variant="ghost" onClick={onClose} disabled={isSubmitting}>
            {t('cancel', 'Cancel')}
          </Button>
          <Button
            className="bg-brand-dark hover:bg-brand-dark/90 text-white font-bold"
            onClick={handleSubmit}
            disabled={isSubmitting}
          >
            {isSubmitting
              ? t('saving', 'Saving...')
              : isEditMode
                ? t('save_changes', 'Save Changes')
                : t('send_invitation', 'Send Invitation')}
          </Button>
        </div>
      }
    >
      <div className="space-y-4 p-2">
        {/* First Name & Last Name */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-gray-500 dark:text-gray-400">
              {t('first_name', 'First Name')} <span className="text-red-500">*</span>
            </label>
            <Input
              value={firstName}
              onChange={(e) => {
                setFirstName(e.target.value);
                if (errors.firstName) setErrors((prev) => ({ ...prev, firstName: '' }));
              }}
              placeholder={t('first_name', 'First Name')}
              disabled={isSubmitting}
            />
            {errors.firstName && <p className="text-[10px] text-red-500">{errors.firstName}</p>}
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-gray-500 dark:text-gray-400">
              {t('last_name', 'Last Name')} <span className="text-red-500">*</span>
            </label>
            <Input
              value={lastName}
              onChange={(e) => {
                setLastName(e.target.value);
                if (errors.lastName) setErrors((prev) => ({ ...prev, lastName: '' }));
              }}
              placeholder={t('last_name', 'Last Name')}
              disabled={isSubmitting}
            />
            {errors.lastName && <p className="text-[10px] text-red-500">{errors.lastName}</p>}
          </div>
        </div>

        {/* Email Address */}
        <div className="space-y-1">
          <label className="text-[10px] font-bold text-gray-500 dark:text-gray-400">
            {t('email_address', 'Email Address')} <span className="text-red-500">*</span>
          </label>
          <Input
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
            }}
            placeholder="user@company.com"
            disabled={isSubmitting}
          />
          {errors.email && <p className="text-[10px] text-red-500">{errors.email}</p>}
        </div>

        {/* Company and Role Row */}
        <div className={`grid ${showCompanySelector ? 'grid-cols-2' : 'grid-cols-1'} gap-3`}>
          {showCompanySelector && (
            <Select
                label={t('assigned_company_tenant', 'Assigned Company (Tenant)')}
                required
                error={errors.company || undefined}
                value={selectedEntityId}
                onChange={(e) => {
                  setSelectedEntityId(e.target.value);
                  if (errors.company) setErrors((prev) => ({ ...prev, company: '' }));
                }}
                disabled={isSubmitting}
              >
                <option value="">{t('select_company', 'Select Company')}</option>
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
            </Select>
          )}

          <Select
              label={t('role', 'Role')}
              required
              error={errors.role || undefined}
              value={role}
              onChange={(e) => {
                setRole(e.target.value);
                if (errors.role) setErrors((prev) => ({ ...prev, role: '' }));
              }}
              disabled={isSubmitting || isLoadingRoles}
            >
              {isLoadingRoles && userRoles.length === 0 && !role && (
                <option value="">{t('loading', 'Loading...')}</option>
              )}
              {!isLoadingRoles &&
                userRoles.length === 0 &&
                (!companyRoles || companyRoles.length === 0) &&
                !role && (
                  <option value="">{t('select_role', 'Select Role')}</option>
                )}
              {userRoles.map((r) => {
                const roleName = r.role_name || r.name || '';
                if (!roleName) return null;
                return (
                  <option key={r.role_id || r.id || roleName} value={roleName}>
                    {roleName}
                  </option>
                );
              })}
              {role &&
                !userRoles.some((r) => (r.role_name || r.name) === role) &&
                !companyRoles?.some((r) => r.name === role) && (
                  <option value={role}>{role}</option>
                )}
              {companyRoles &&
                companyRoles.map((r) => (
                  <option key={r.id} value={r.name}>
                    {r.name} {r.permissionsLevel ? `(${r.permissionsLevel})` : ''}
                  </option>
                ))}
          </Select>
        </div>
      </div>
    </Modal>
  );
};

export default AddUserModal;
