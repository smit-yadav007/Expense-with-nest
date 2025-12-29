import { Controller, Get, Query, UseGuards, Request, Res, HttpStatus } from '@nestjs/common';
import { Request as ExpressRequest } from 'express';
import { ReportsService } from './reports.service';
import { QueryReportsDto } from './dto/query-reports.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { Role } from '../common/enums/roles.enum';
import { Response } from 'express';

@Controller('reports')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ReportsController {
  constructor(private reportsService: ReportsService) {}

  /**
   * Get employee report (own expenses)
   */
  @Get('employee')
  @Roles(Role.EMPLOYEE, Role.MANAGER, Role.FINANCE, Role.ADMIN)
  async getEmployeeReport(@Request() req: ExpressRequest, @Query() query: QueryReportsDto) {
    const userId = (req.user as any)?.id;
    if (!userId) {
      throw new Error('User ID not found in request');
    }

    const report = await this.reportsService.getEmployeeReport(userId, {
      startDate: query.startDate ? new Date(query.startDate) : undefined,
      endDate: query.endDate ? new Date(query.endDate) : undefined,
      status: query.status,
      category: query.category,
      page: query.page,
      limit: query.limit,
    });

    return {
      success: true,
      message: 'Employee report retrieved',
      data: report,
      error: null,
    };
  }

  /**
   * Get manager report (team's expenses)
   */
  @Get('manager')
  @Roles(Role.MANAGER, Role.ADMIN)
  async getManagerReport(@Request() req: ExpressRequest, @Query() query: QueryReportsDto) {
    const managerId = (req.user as any)?.id;
    if (!managerId) {
      throw new Error('Manager ID not found in request');
    }

    const report = await this.reportsService.getManagerReport(managerId, {
      startDate: query.startDate ? new Date(query.startDate) : undefined,
      endDate: query.endDate ? new Date(query.endDate) : undefined,
      status: query.status,
      category: query.category,
      page: query.page,
      limit: query.limit,
    });

    return {
      success: true,
      message: 'Manager report retrieved',
      data: report,
      error: null,
    };
  }

  /**
   * Get finance report (all expenses)
   */
  @Get('finance')
  @Roles(Role.FINANCE, Role.ADMIN)
  async getFinanceReport(@Query() query: QueryReportsDto) {
    const report = await this.reportsService.getFinanceReport({
      startDate: query.startDate ? new Date(query.startDate) : undefined,
      endDate: query.endDate ? new Date(query.endDate) : undefined,
      status: query.status,
      category: query.category,
      department: query.department,
      page: query.page,
      limit: query.limit,
    });

    return {
      success: true,
      message: 'Finance report retrieved',
      data: report,
      error: null,
    };
  }

  /**
   * Get admin report (system-wide)
   */
  @Get('admin')
  @Roles(Role.ADMIN)
  async getAdminReport(@Query() query: QueryReportsDto) {
    const report = await this.reportsService.getAdminReport({
      startDate: query.startDate ? new Date(query.startDate) : undefined,
      endDate: query.endDate ? new Date(query.endDate) : undefined,
      role: query.role,
      page: query.page,
      limit: query.limit,
    });

    return {
      success: true,
      message: 'Admin report retrieved',
      data: report,
      error: null,
    };
  }

  /**
   * Export employee report to CSV
   */
  @Get('export/employee/csv')
  @Roles(Role.EMPLOYEE, Role.MANAGER, Role.FINANCE, Role.ADMIN)
  async exportEmployeeReportCSV(
    @Request() req: ExpressRequest,
    @Query() query: QueryReportsDto,
    @Res() res: Response
  ) {
    const userId = (req.user as any)?.id;
    if (!userId) {
      throw new Error('User ID not found in request');
    }

    const report = await this.reportsService.getEmployeeReport(userId, {
      startDate: query.startDate ? new Date(query.startDate) : undefined,
      endDate: query.endDate ? new Date(query.endDate) : undefined,
      status: query.status,
      category: query.category,
      page: 1,
      limit: 10000, // Get all data for export
    });

    const csvData = await this.reportsService.generateEmployeeCSV(report);

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=employee-report.csv');
    res.status(HttpStatus.OK).send(csvData);
  }

  /**
   * Export employee report to PDF
   */
  @Get('export/employee/pdf')
  @Roles(Role.EMPLOYEE, Role.MANAGER, Role.FINANCE, Role.ADMIN)
  async exportEmployeeReportPDF(
    @Request() req: ExpressRequest,
    @Query() query: QueryReportsDto,
    @Res() res: Response
  ) {
    const userId = (req.user as any)?.id;
    if (!userId) {
      throw new Error('User ID not found in request');
    }

    const report = await this.reportsService.getEmployeeReport(userId, {
      startDate: query.startDate ? new Date(query.startDate) : undefined,
      endDate: query.endDate ? new Date(query.endDate) : undefined,
      status: query.status,
      category: query.category,
      page: 1,
      limit: 10000,
    });

    const pdfBuffer = await this.reportsService.generateEmployeePDF(report);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename=employee-report.pdf');
    res.status(HttpStatus.OK).send(pdfBuffer);
  }

  /**
   * Export manager report to Excel
   */
  @Get('export/manager/excel')
  @Roles(Role.MANAGER, Role.ADMIN)
  async exportManagerReportExcel(
    @Request() req: ExpressRequest,
    @Query() query: QueryReportsDto,
    @Res() res: Response
  ) {
    const managerId = (req.user as any)?.id;
    if (!managerId) {
      throw new Error('Manager ID not found in request');
    }

    const report = await this.reportsService.getManagerReport(managerId, {
      startDate: query.startDate ? new Date(query.startDate) : undefined,
      endDate: query.endDate ? new Date(query.endDate) : undefined,
      status: query.status,
      category: query.category,
      page: 1,
      limit: 10000,
    });

    const excelBuffer = await this.reportsService.generateManagerExcel(report);

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader('Content-Disposition', 'attachment; filename=manager-report.xlsx');
    res.status(HttpStatus.OK).send(excelBuffer);
  }

  /**
   * Export finance report to Excel
   */
  @Get('export/finance/excel')
  @Roles(Role.FINANCE, Role.ADMIN)
  async exportFinanceReportExcel(@Query() query: QueryReportsDto, @Res() res: Response) {
    const report = await this.reportsService.getFinanceReport({
      startDate: query.startDate ? new Date(query.startDate) : undefined,
      endDate: query.endDate ? new Date(query.endDate) : undefined,
      status: query.status,
      category: query.category,
      department: query.department,
      page: 1,
      limit: 10000,
    });

    const excelBuffer = await this.reportsService.generateFinanceExcel(report);

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader('Content-Disposition', 'attachment; filename=finance-report.xlsx');
    res.status(HttpStatus.OK).send(excelBuffer);
  }
}
