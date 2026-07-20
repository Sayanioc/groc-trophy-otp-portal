export type WinnerResult = {
  resultId: string;
  category: string;
  event: string;
  eventType: string;
  position: string;
  participants: string[];
  guardians: string[];
  primaryMobileE164: string;
  requiredPhotoCount: number;
  isActive: boolean;
  sourceRow?: number | null;
};

export type SubmissionPhoto = {
  participantIndex: number;
  participantName: string;
  originalPath: string;
  printPath: string;
  sha256: string;
  perceptualHash: string;
  width: number;
  height: number;
};

export type Submission = {
  resultId: string;
  submissionId: string;
  revision: number;
  firstSubmittedAt: string;
  submittedAt: string;
  status: "Received" | "Approved" | "Replacement Required" | "Rejected";
  verifiedPhone: string;
  uploaderName: string;
  note: string;
  consentAt: string;
  photos: SubmissionPhoto[];
};

export type ProcessedPhoto = {
  participantIndex: number;
  participantName: string;
  originalBytes: Buffer;
  printBytes: Buffer;
  sha256: string;
  perceptualHash: string;
  width: number;
  height: number;
};
