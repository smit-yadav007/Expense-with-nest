import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  OneToMany,
  Index,
} from 'typeorm';
import { User } from './user.entity';

export interface Receipt {
  fileName: string;
  url: string;
  publicId: string;
  fileSize: number;
  fileType: string;
}

export interface ApprovalTimeline {
  action:
    | 'SUBMITTED'
    | 'APPROVED_MANAGER'
    | 'REJECTED_MANAGER'
    | 'PROCESSED_FINANCE'
    | 'REJECTED_FINANCE'
    | 'CLARIFICATION_REQUESTED';
  by: string;
  comment: string;
  date: Date;
}

export interface Payment {
  transactionId?: string;
  paidAmount: number;
  paidDate: string;
  note?: string;
}

@Entity('expenses')
export class Expense {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 50, unique: true, nullable: true })
  @Index()
  expenseId!: string | null;

  @Column({ type: 'varchar', length: 255 })
  title!: string;

  @Column({ type: 'varchar', length: 100 })
  category!: string;

  @Column({ type: 'date' })
  @Index()
  expenseDate!: Date;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  amount!: number;

  @Column({ type: 'varchar', length: 3, default: 'USD' })
  currency!: string;

  @Column({ type: 'varchar', length: 255 })
  vendor!: string;

  @Column({ type: 'varchar', length: 100 })
  paymentMethod!: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  project!: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  department!: string | null;

  @Column({ type: 'text', nullable: true })
  businessPurpose!: string | null;

  @Column({ type: 'text', nullable: true })
  notes!: string | null;

  @Column({ type: 'json', nullable: true })
  attendees!: string[] | null;

  @Column({
    type: 'enum',
    enum: [
      'DRAFT',
      'PENDING_MANAGER',
      'APPROVED_MANAGER',
      'PENDING_FINANCE',
      'CLARIFICATION_REQUESTED',
      'REJECTED',
      'REIMBURSED',
    ],
    default: 'PENDING_MANAGER',
  })
  @Index()
  status!: string;

  @ManyToOne(() => User, { eager: true })
  @JoinColumn({ name: 'employeeId' })
  employee!: User;

  @Column({ type: 'uuid' })
  @Index()
  employeeId!: string;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'managerId' })
  manager!: User;

  @Column({ type: 'uuid', nullable: true })
  @Index()
  managerId!: string | null;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'financeId' })
  finance!: User;

  @Column({ type: 'uuid', nullable: true })
  @Index()
  financeId!: string | null;

  @Column({ type: 'json', nullable: true })
  payment!: Payment | null;

  @Column({ type: 'json', nullable: true })
  receipts!: Receipt[] | null;

  @Column({ type: 'json', nullable: true })
  approvalTimeline!: ApprovalTimeline[] | null;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
