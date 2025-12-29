import { MigrationInterface, QueryRunner, Table, Index, ForeignKey } from 'typeorm';

export class CreateUsersTable1640000000001 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'users',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            generationStrategy: 'uuid',
            default: 'uuid_generate_v4()',
          },
          {
            name: 'fullName',
            type: 'varchar',
            length: '255',
          },
          {
            name: 'email',
            type: 'varchar',
            length: '255',
            isUnique: true,
          },
          {
            name: 'password',
            type: 'varchar',
            length: '255',
          },
          {
            name: 'role',
            type: 'enum',
            enum: ['ADMIN', 'MANAGER', 'FINANCE', 'EMPLOYEE'],
            default: "'EMPLOYEE'",
          },
          {
            name: 'isVerified',
            type: 'boolean',
            default: false,
          },
          {
            name: 'department',
            type: 'varchar',
            length: '255',
            isNullable: true,
          },
          {
            name: 'employeeId',
            type: 'varchar',
            length: '255',
            isNullable: true,
          },
          {
            name: 'verificationToken',
            type: 'varchar',
            length: '255',
            isNullable: true,
          },
          {
            name: 'verificationTokenExpiry',
            type: 'timestamp',
            isNullable: true,
          },
          {
            name: 'reportingManagerId',
            type: 'uuid',
            isNullable: true,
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
    // await queryRunner.createIndex('users', new Index({
    //   name: 'IDX_USERS_EMAIL',
    //   columnNames: ['email']
    // }));

    // await queryRunner.createIndex('users', new Index({
    //   name: 'IDX_USERS_ROLE',
    //   columnNames: ['role']
    // }));

    // await queryRunner.createIndex('users', new Index({
    //   name: 'IDX_USERS_VERIFICATION_TOKEN',
    //   columnNames: ['verificationToken']
    // }));

    // await queryRunner.createForeignKey('users', new ForeignKey({
    //   name: 'FK_users_reportingManager',
    //   columnNames: ['reportingManagerId'],
    //   referencedTableName: 'users',
    //   referencedColumnNames: ['id'],
    //   onDelete: 'SET NULL',
    // }));
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('users');
  }
}
