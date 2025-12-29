import { MigrationInterface, QueryRunner, Table, Index, ForeignKey } from 'typeorm';

export class CreateExpensesTable1640000000003 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'expenses',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            generationStrategy: 'uuid',
            default: 'uuid_generate_v4()',
          },
          {
            name: 'expenseId',
            type: 'varchar',
            length: '50',
            isUnique: true,
            isNullable: true,
          },
          {
            name: 'title',
            type: 'varchar',
            length: '200',
          },
          {
            name: 'category',
            type: 'varchar',
            length: '255',
          },
          {
            name: 'expenseDate',
            type: 'date',
          },
          {
            name: 'amount',
            type: 'decimal',
            precision: 10,
            scale: 2,
          },
          {
            name: 'currency',
            type: 'varchar',
            length: '3',
            default: "'INR'",
          },
          {
            name: 'vendor',
            type: 'varchar',
            length: '255',
            isNullable: true,
          },
          {
            name: 'paymentMethod',
            type: 'varchar',
            length: '255',
          },
          {
            name: 'project',
            type: 'varchar',
            length: '255',
            isNullable: true,
          },
          {
            name: 'department',
            type: 'varchar',
            length: '255',
            isNullable: true,
          },
          {
            name: 'businessPurpose',
            type: 'text',
          },
          {
            name: 'notes',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'attendees',
            type: 'json',
            isNullable: true,
          },
          {
            name: 'status',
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
            default: "'DRAFT'",
          },
          {
            name: 'employeeId',
            type: 'uuid',
          },
          {
            name: 'managerId',
            type: 'uuid',
            isNullable: true,
          },
          {
            name: 'financeId',
            type: 'uuid',
            isNullable: true,
          },
          {
            name: 'payment',
            type: 'json',
            isNullable: true,
          },
          {
            name: 'receipts',
            type: 'json',
          },
          {
            name: 'approvalTimeline',
            type: 'json',
          },
          {
            name: 'createdAt',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
          {
            name: 'updatedAt',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
            onUpdate: 'CURRENT_TIMESTAMP',
          },
        ],
      }),
      true
    );

    // Indexes and foreign keys will be added separately
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('expenses');
  }
}
