export enum WorkflowStatus {
  PENDING = "Pending",
  IN_REVIEW = "In Review",
  APPROVED = "Approved",
  REJECTED = "Rejected",
}

export interface ReviewField {
  id: string;
  label: string;
  value: string;
  confidence: number;
  isEdited: boolean;
  type: "text" | "number" | "date";
}

export interface LineItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
  confidence: number;
}

export interface OCRDocument {
  id: string;
  displayId?: string;
  vendorName: string;
  uploadDate: string;
  docType?: string;
  pageCount: number;
  aiConfidenceScore?: number | null;
  status: WorkflowStatus | string;
  batchId?: string;
  batchName?: string;
  lockedBy?: {
    id?: string;
    name: string;
    avatar: string;
  };
  lastReviewer?: {
    name: string;
    stage: string;
  };
  fields?: Record<string, ReviewField>;
  lineItems?: LineItem[];
  net?: number | string;
  gross?: number | string;
  vat?: number | string;
  number?: string;
  date?: string;
  extracted_data?: any;
  extracted_json?: any;
  isOpen?: boolean;
  rawStatus?: string;
}

export interface Batch {
  id: string;
  name: string;
  documentCount: number;
  pageCount?: number;
  documentType?: string;
  assignedTo?: {
    id: string;
    name: string;
    avatar: string;
  } | null;
  status: "In Progress" | "Pending" | "Completed" | string;
  createdAt: string;
  priority: "High" | "Medium" | "Low" | string;
}

export interface HistoryRecord {
  id: string;
  documentId: string;
  documentNumber: string;
  docType: string;
  action:
    "APPROVED" | "REJECTED" | "EDITED" | "STATUS_CHANGE" | "ASSIGNED" | string;
  performedBy: string;
  userRole: string;
  timestamp: string;
  details: string;
  changes?: { field: string; oldVal: string; newVal: string }[];
}
