import mongoose, { Schema, Document } from 'mongoose';

export interface ISystemSettings extends Document {
  maxExpenseAmount: number; // Max amount per single expense
  maxReceiptAgeDays: number; // How old a receipt can be (in days)
  autoApprovalThreshold: number; // If amount <= this, auto-approve
  categoryLimits: {
    [key: string]: number; // category name -> max amount
  };
  requiredFieldsByCategory: {
    [key: string]: string[]; // category name -> list of required fields
  };
  receiptRequirements: {
    required: boolean;
    allowedFileTypes: string[];
    maxFileSize: number; // in MB
    maxFiles: number;
  };
  approvalThresholds: {
    managerApprovalRequired: number;
    financeApprovalRequired: number;
    additionalApprovalCategories: string[];
  };
  timeLimits: {
    maxSubmissionDelayDays: number;
    maxReceiptAgeDays: number;
    businessDaysOnly: boolean;
  };
  emailTemplates: {
    [key: string]: string; // template name -> HTML content
  };
  createdAt: Date;
  updatedAt: Date;
}

const SystemSettingsSchema = new Schema<ISystemSettings>(
  {
    maxExpenseAmount: {
      type: Number,
      default: 100000,
      required: true,
    },
    maxReceiptAgeDays: {
      type: Number,
      default: 90,
      required: true,
    },
    autoApprovalThreshold: {
      type: Number,
      default: 5000,
      required: true,
    },
    categoryLimits: {
      type: Map,
      of: Number,
      default: {},
    },
    requiredFieldsByCategory: {
      type: Map,
      of: [String],
      default: {},
    },
    receiptRequirements: {
      required: {
        type: Boolean,
        default: true,
      },
      allowedFileTypes: {
        type: [String],
        default: ['image/jpeg', 'image/png', 'application/pdf'],
      },
      maxFileSize: {
        type: Number,
        default: 10, // MB
      },
      maxFiles: {
        type: Number,
        default: 5,
      },
    },
    approvalThresholds: {
      managerApprovalRequired: {
        type: Number,
        default: 5000,
      },
      financeApprovalRequired: {
        type: Number,
        default: 25000,
      },
      additionalApprovalCategories: {
        type: [String],
        default: [],
      },
    },
    timeLimits: {
      maxSubmissionDelayDays: {
        type: Number,
        default: 30,
      },
      maxReceiptAgeDays: {
        type: Number,
        default: 90,
      },
      businessDaysOnly: {
        type: Boolean,
        default: false,
      },
    },
    emailTemplates: {
      type: Map,
      of: String,
      default: {},
    },
  },
  { timestamps: true }
);

export const SystemSettings = mongoose.model<ISystemSettings>(
  'SystemSettings',
  SystemSettingsSchema
);
