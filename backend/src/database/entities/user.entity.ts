import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Role } from '../../common/enums/roles.enum';

export type CreateUserData = {
  fullName: string;
  email: string;
  password: string;
  role?: Role;
  department?: string;
  employeeId?: string;
  reportingManagerId?: string;
};

export type UpdateUserData = Partial<CreateUserData> & {
  isVerified?: boolean;
  verificationToken?: string;
  verificationTokenExpiry?: Date;
};

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 255 })
  fullName!: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  email!: string;

  @Column({ type: 'varchar', length: 255, select: false })
  password!: string;

  @Column({ type: 'enum', enum: Role, default: Role.EMPLOYEE })
  role!: Role;

  @Column({ type: 'boolean', default: false })
  isVerified!: boolean;

  @Column({ type: 'varchar', length: 255, nullable: true })
  department!: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  employeeId!: string;

  @Column({ type: 'varchar', length: 255, nullable: true, select: false })
  verificationToken?: string;

  @Column({ type: 'timestamp', nullable: true, select: false })
  verificationTokenExpiry?: Date;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'reportingManagerId' })
  reportingManager!: User;

  @Column({ type: 'uuid', nullable: true })
  reportingManagerId!: string;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
