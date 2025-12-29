import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like } from 'typeorm';
import { Category } from '../database/entities/category.entity';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(Category)
    private categoryRepository: Repository<Category>
  ) {}

  async getAllCategories(limit?: number, page?: number) {
    const queryBuilder = this.categoryRepository.createQueryBuilder('category');

    if (limit && page) {
      const skip = (page - 1) * limit;
      queryBuilder.skip(skip).take(limit);
    } else if (limit) {
      queryBuilder.take(limit);
    }

    queryBuilder.orderBy('category.name', 'ASC');

    const [categories, total] = await queryBuilder.getManyAndCount();

    return {
      data: categories,
      total,
      limit: limit || categories.length,
      page: page || 1,
    };
  }

  async getCategoryById(id: string) {
    const category = await this.categoryRepository.findOne({ where: { id } });
    if (!category) {
      throw new NotFoundException('Category not found');
    }
    return category;
  }

  async createCategory(createCategoryDto: CreateCategoryDto) {
    const { name } = createCategoryDto;
    const trimmedName = name.trim();

    // Check for duplicate (case-insensitive)
    const existingCategory = await this.categoryRepository.findOne({
      where: { name: Like(trimmedName) },
    });

    if (existingCategory) {
      throw new BadRequestException('Category already exists');
    }

    const category = this.categoryRepository.create({ name: trimmedName });
    await this.categoryRepository.save(category);

    return category;
  }

  async updateCategory(id: string, updateCategoryDto: UpdateCategoryDto) {
    const { name } = updateCategoryDto;

    if (!name) {
      throw new BadRequestException('Category name is required for update');
    }

    const trimmedName = name.trim();

    const category = await this.categoryRepository.findOne({ where: { id } });
    if (!category) {
      throw new NotFoundException('Category not found');
    }

    // Check if new name already exists (case-insensitive, excluding current doc)
    if (trimmedName !== category.name) {
      const existingCategory = await this.categoryRepository
        .createQueryBuilder('category')
        .where('LOWER(category.name) = LOWER(:name)', { name: trimmedName })
        .andWhere('category.id != :id', { id })
        .getOne();

      if (existingCategory) {
        throw new BadRequestException('Category name already in use');
      }
    }

    category.name = trimmedName;
    await this.categoryRepository.save(category);

    return category;
  }

  async deleteCategory(id: string) {
    const category = await this.categoryRepository.findOne({ where: { id } });
    if (!category) {
      throw new NotFoundException('Category not found');
    }

    await this.categoryRepository.delete(id);

    return { message: 'Category deleted successfully' };
  }
}
