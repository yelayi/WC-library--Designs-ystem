import {
  createEBillSettings,
  loadEBillSettings,
  updateEBillSettings,
} from "../../../services/services";
import {
  attachBillerAsset,
  deleteBillerAsset,
  getBillerAsset,
  getEBillProblemDetails,
  loadSectors,
} from "../../../services/ebill";
import { BillerApiPayload } from "../types/ebill.types";

export const ebillService = {
  fetchSectors: () => loadSectors(),
  fetchEBillSettings: (entityId: string, mdmServiceId: number) =>
    loadEBillSettings(entityId, mdmServiceId),
  createSettings: (
    payload: BillerApiPayload,
    mdmServiceId: number,
    entityId: string,
    type: string,
    isAdmin?: boolean,
  ) => createEBillSettings(payload, mdmServiceId, entityId, type, isAdmin),
  updateSettings: (
    settingsId: string | number,
    payload: BillerApiPayload,
    mdmServiceId: number,
    entityId: string,
    isAdmin?: boolean,
  ) =>
    updateEBillSettings(settingsId, payload, mdmServiceId, entityId, isAdmin),
  uploadLogo: (
    billerId: string | number,
    assetId: string,
    file: File,
    query: {
      language: string;
    },
  ) => attachBillerAsset(billerId, assetId, file, query),
  downloadLogo: (billerId: string | number, assetId: string) =>
    getBillerAsset(billerId, assetId),
  deleteLogo: (billerId: string | number, assetId: string) =>
    deleteBillerAsset(billerId, assetId),
  getProblemDetails: (error: any) => getEBillProblemDetails(error),
};
export type EBillService = typeof ebillService;
