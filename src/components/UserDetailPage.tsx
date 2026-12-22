import React from "react";
import { Card, Table, Thead, Tbody, Tr, Th, Td } from "./UI";
import {
  Mail,
  Shield,
  Check,
  AlertCircle,
  ArrowUpRight,
  ChannelIcon,
  ChannelType,
} from "./Icons";
import { EmptyTableState } from "./EmptyTableState";

export interface CompanyUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  status: "Active" | "Inactive";
  avatarInitials: string;
  authorizedChannels: string[];
  companyId?: string;
}

export interface Invoice {
  id: string;
  number: string;
  date: string;
  customer: string;
  net: number;
  channel: string;
  status: "completed" | "failed" | "rejected" | "draft" | string;
}

export interface UserDetailPageProps {
  user: CompanyUser | null;
  invoices: Invoice[];
  t: (key: string, options?: any) => string;
}

const formatSwissCurrency = (val: number) => {
  return (
    new Intl.NumberFormat("de-CH", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(val) + " CHF"
  );
};

export const UserDetailPage: React.FC<UserDetailPageProps> = ({
  user,
  invoices,
  t,
}) => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <div className="space-y-6">
        <Card className="p-8 flex flex-col items-center text-center">
          <div className="w-24 h-24 rounded-full bg-brand-light dark:bg-brand-border-dark flex items-center justify-center text-2xl font-bold text-brand-dark dark:text-brand-white mb-4 border-4 border-white dark:border-brand-card-dark shadow-lg">
            {user?.avatarInitials}
          </div>
          <h2 className="text-xl font-bold text-brand-dark dark:text-brand-white">
            {user?.firstName} {user?.lastName}
          </h2>
          <div className="flex items-center gap-2 mt-1 text-gray-500 dark:text-gray-400">
            <Mail size={12} />
            <span className="text-xs font-medium">{user?.email}</span>
          </div>

          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <span className="px-3 py-1 rounded-full bg-brand-light dark:bg-brand-border-dark text-brand-dark dark:text-brand-white text-[10px] font-bold uppercase tracking-widest flex items-center gap-2">
              <Shield size={10} /> {user?.role}
            </span>
            <span
              className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest flex items-center gap-2 ${
                user?.status === "Active"
                  ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400"
                  : "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300"
              }`}
            >
              {user?.status}
            </span>
          </div>
        </Card>
      </div>

      <div className="lg:col-span-2 space-y-6">
        <Card className="p-0 overflow-hidden border-t-4 border-t-brand-medium">
          <div className="px-6 py-4 border-b border-gray-200 dark:border-[#333] flex justify-between items-center bg-brand-white dark:bg-brand-text">
            <h3 className="text-sm font-bold text-brand-dark dark:text-brand-white uppercase tracking-widest">
              {t("assigned_invoices")}
            </h3>
            <span className="text-[10px] font-bold bg-brand-light dark:bg-brand-border-dark px-2 py-1 rounded text-brand-dark dark:text-brand-white">
              {invoices?.length || 0} {t("total")}
            </span>
          </div>

          <Table>
            <Thead>
              <Tr isHeader>
                <Th>{t("invoice")} #</Th>
                <Th>{t("customer")}</Th>
                <Th>{t("amount")}</Th>
                <Th>{t("channel")}</Th>
                <Th>{t("status")}</Th>
                <Th className="text-right">{t("action")}</Th>
              </Tr>
            </Thead>
            <Tbody>
              {invoices && invoices.length > 0 ? (
                invoices.map((inv) => (
                  <Tr key={inv.id}>
                    <Td>
                      <span className="font-bold text-brand-dark dark:text-brand-white">
                        {inv.number}
                      </span>
                      <div className="text-[9px] text-gray-400">{inv.date}</div>
                    </Td>
                    <Td className="text-sm text-gray-600 dark:text-gray-300">
                      {inv.customer}
                    </Td>
                    <Td className="text-sm font-medium">
                      {formatSwissCurrency(inv.net)}
                    </Td>
                    <Td>
                      <div className="flex items-center gap-2">
                        <ChannelIcon
                          type={inv.channel.toLowerCase() as ChannelType}
                          size={18}
                        />
                        <span className="text-[9px] font-bold uppercase text-gray-500">
                          {inv.channel}
                        </span>
                      </div>
                    </Td>
                    <Td>
                      {inv.status === "completed" ? (
                        <span className="text-green-600 text-[10px] font-bold uppercase flex items-center gap-1">
                          <Check size={10} strokeWidth={4} /> {t("sent")}
                        </span>
                      ) : inv.status === "failed" ||
                        inv.status === "rejected" ? (
                        <span className="text-red-600 text-[10px] font-bold uppercase flex items-center gap-1">
                          <AlertCircle size={10} strokeWidth={4} />{" "}
                          {t("status_failed")}
                        </span>
                      ) : (
                        <span className="text-gray-400 text-[10px] font-bold uppercase">
                          {t("status_draft")}
                        </span>
                      )}
                    </Td>
                    <Td className="text-right">
                      <button className="text-brand-medium hover:text-brand-dark transition-colors">
                        <ArrowUpRight size={16} />
                      </button>
                    </Td>
                  </Tr>
                ))
              ) : (
                <Tr className="hover:bg-transparent dark:hover:bg-transparent">
                  <Td colSpan={6} className="bg-white dark:bg-brand-card-dark">
                    <EmptyTableState title={t("no_assigned_invoices")} />
                  </Td>
                </Tr>
              )}
            </Tbody>
          </Table>
        </Card>
      </div>
    </div>
  );
};

export default UserDetailPage;
