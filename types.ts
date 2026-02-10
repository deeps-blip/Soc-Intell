export enum IndicatorType {
  IP_ADDRESS = 'IP Address',
  DOMAIN = 'Domain',
  FILE_HASH = 'File Hash',
  MALWARE_NAME = 'Malware Name',
  CVE_ID = 'CVE ID',
  FILE = 'File Upload',
  OTHER = 'Other'
}

export interface AnalysisRequest {
  indicatorType: IndicatorType;
  indicatorValue: string;
  context?: string;
  fileData?: string; // Base64 encoded string
  mimeType?: string;
  fileName?: string;
}

export interface ReportEntry {
  id: string;
  timestamp: number;
  request: AnalysisRequest;
  response: string;
}

export enum Severity {
  LOW = 'Low',
  MEDIUM = 'Medium',
  HIGH = 'High',
  CRITICAL = 'Critical',
  UNKNOWN = 'Unknown'
}