import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  HttpStatus,
} from '@nestjs/common';
import { CategoriesService } from './categories.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { Role } from '../common/enums/roles.enum';

@Controller('categories')
@UseGuards(JwtAuthGuard, RolesGuard)
export class CategoriesController {
  constructor(private categoriesService: CategoriesService) {}

  @Get()
  @Roles(Role.ADMIN, Role.MANAGER, Role.FINANCE, Role.EMPLOYEE)
  async getCategories(@Query('limit') limit?: string, @Query('page') page?: string) {
    const categories = await this.categoriesService.getAllCategories(
      limit ? parseInt(limit, 10) : undefined,
      page ? parseInt(page, 10) : undefined
    );
    return {
      success: true,
      message: 'Categories fetched',
      data: categories,
      error: null,
    };
  }

  @Get(':id')
  @Roles(Role.ADMIN, Role.MANAGER, Role.FINANCE, Role.EMPLOYEE)
  async getCategoryById(@Param('id') id: string) {
    const category = await this.categoriesService.getCategoryById(id);
    return {
      success: true,
      message: 'Category fetched',
      data: category,
      error: null,
    };
  }

  @Post()
  @Roles(Role.ADMIN)
  async createCategory(@Body() createCategoryDto: CreateCategoryDto) {
    const category = await this.categoriesService.createCategory(createCategoryDto);
    return {
      success: true,
      message: 'Category created',
      data: category,
      error: null,
    };
  }

  @Put(':id')
  @Roles(Role.ADMIN)
  async updateCategory(@Param('id') id: string, @Body() updateCategoryDto: UpdateCategoryDto) {
    const category = await this.categoriesService.updateCategory(id, updateCategoryDto);
    return {
      success: true,
      message: 'Category updated',
      data: category,
      error: null,
    };
  }

  @Patch(':id')
  @Roles(Role.ADMIN)
  async patchCategory(@Param('id') id: string, @Body() updateCategoryDto: UpdateCategoryDto) {
    const category = await this.categoriesService.updateCategory(id, updateCategoryDto);
    return {
      success: true,
      message: 'Category updated',
      data: category,
      error: null,
    };
  }

  @Delete(':id')
  @Roles(Role.ADMIN)
  async deleteCategory(@Param('id') id: string) {
    const result = await this.categoriesService.deleteCategory(id);
    return {
      success: true,
      message: result.message,
      data: {},
      error: null,
    };
  }
}
