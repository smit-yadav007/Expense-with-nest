import { Controller, Get, Post, Put, Body, UseGuards, HttpStatus } from '@nestjs/common';
import { PoliciesService } from './policies.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { Role } from '../common/enums/roles.enum';

@Controller('policies')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PoliciesController {
  constructor(private policiesService: PoliciesService) {}

  @Get()
  @Roles(Role.ADMIN, Role.MANAGER, Role.FINANCE, Role.EMPLOYEE)
  async getPolicies() {
    const policies = await this.policiesService.getCurrentPolicies();
    return {
      success: true,
      message: 'Policies retrieved successfully',
      data: policies,
      error: null,
    };
  }

  @Get('summary')
  @Roles(Role.ADMIN, Role.MANAGER, Role.FINANCE, Role.EMPLOYEE)
  async getPolicySummary() {
    const summary = await this.policiesService.getPolicySummary();
    return {
      success: true,
      message: 'Policy summary retrieved successfully',
      data: summary,
      error: null,
    };
  }

  @Post('validate')
  @Roles(Role.ADMIN, Role.MANAGER, Role.FINANCE, Role.EMPLOYEE)
  async validateExpense(@Body() body: { expenseData: any }) {
    const result = await this.policiesService.validateExpense(body.expenseData);
    return {
      success: true,
      message: 'Expense validation completed',
      data: result,
      error: null,
    };
  }

  @Put()
  @Roles(Role.ADMIN)
  async updatePolicies(@Body() policyData: any) {
    const updatedPolicies = await this.policiesService.updatePolicies(policyData);
    return {
      success: true,
      message: 'Policies updated successfully',
      data: updatedPolicies,
      error: null,
    };
  }

  @Post('reset')
  @Roles(Role.ADMIN)
  async resetPolicies() {
    const defaultPolicies = await this.policiesService.resetToDefaults();
    return {
      success: true,
      message: 'Policies reset to defaults successfully',
      data: defaultPolicies,
      error: null,
    };
  }

  @Get('compliance-report')
  @Roles(Role.ADMIN, Role.MANAGER, Role.FINANCE)
  async getComplianceReport(@Body() filters?: any) {
    const report = await this.policiesService.getComplianceReport(filters);
    return {
      success: true,
      message: 'Compliance report generated successfully',
      data: report,
      error: null,
    };
  }
}
