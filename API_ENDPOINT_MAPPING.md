# Express to NestJS API Endpoint Mapping

## Overview
This document provides a complete mapping of API endpoints from the original Express application to the new NestJS application. All endpoints maintain the same functionality and URL structure.

## Base URL
- **Express**: `http://localhost:5000/api/v1`
- **NestJS**: `http://localhost:5000/api/v1`

## Authentication Endpoints

### Express → NestJS Mapping
| Method | Express Route | NestJS Route | Description | Auth Required |
|--------|---------------|----------------|-------------|----------------|
| POST | `/auth/register` | `/auth/register` | Register new user | No |
| POST | `/auth/login` | `/auth/login` | User login | No |
| POST | `/auth/resend-verification` | `/auth/resend-verification` | Resend verification email | No |
| GET | `/auth/verify-email/:token` | `/auth/verify-email/:token` | Verify email address | No |
| GET | `/auth/profile` | `/auth/profile` | Get user profile | Yes (JWT) |

## User Management Endpoints

### Express → NestJS Mapping
| Method | Express Route | NestJS Route | Description | Auth Required | Roles |
|--------|---------------|----------------|-------------|----------------|--------|
| GET | `/users` | `/users` | Get all users | Yes | ADMIN, MANAGER |
| GET | `/users/managers` | `/users/managers` | Get all managers | Yes | Any authenticated |
| POST | `/users` | `/users` | Create new user | Yes | ADMIN |
| GET | `/users/:id` | `/users/:id` | Get user by ID | Yes | ADMIN |
| PATCH | `/users/:id` | `/users/:id` | Update user | Yes | ADMIN |
| DELETE | `/users/:id` | `/users/:id` | Delete user | Yes | ADMIN |

## Dashboard Endpoints

### Express → NestJS Mapping
| Method | Express Route | NestJS Route | Description | Auth Required | Roles |
|--------|---------------|----------------|-------------|----------------|--------|
| GET | `/dashboard/employee` | `/dashboard/employee` | Employee dashboard | Yes | EMPLOYEE |
| GET | `/dashboard/manager` | `/dashboard/manager` | Manager dashboard | Yes | MANAGER |
| GET | `/dashboard/finance` | `/dashboard/finance` | Finance dashboard | Yes | FINANCE |
| GET | `/dashboard/admin` | `/dashboard/admin` | Admin dashboard | Yes | ADMIN |

## Admin Endpoints

### Express → NestJS Mapping
| Method | Express Route | NestJS Route | Description | Auth Required | Roles |
|--------|---------------|----------------|-------------|----------------|--------|
| GET | `/admin/*` | `/admin/*` | Admin management | Yes | ADMIN |
| POST | `/admin/*` | `/admin/*` | Admin operations | Yes | ADMIN |
| PATCH | `/admin/*` | `/admin/*` | Admin updates | Yes | ADMIN |
| DELETE | `/admin/*` | `/admin/*` | Admin deletions | Yes | ADMIN |

## Category Endpoints

### Express → NestJS Mapping
| Method | Express Route | NestJS Route | Description | Auth Required | Roles |
|--------|---------------|----------------|-------------|----------------|--------|
| GET | `/admin/categories/*` | `/category/*` | Category management | Yes | ADMIN |
| POST | `/admin/categories/*` | `/category/*` | Create category | Yes | ADMIN |
| PATCH | `/admin/categories/*` | `/category/*` | Update category | Yes | ADMIN |
| DELETE | `/admin/categories/*` | `/category/*` | Delete category | Yes | ADMIN |

## Expense Endpoints

### Express → NestJS Mapping
| Method | Express Route | NestJS Route | Description | Auth Required | Roles |
|--------|---------------|----------------|-------------|----------------|--------|
| GET | `/expenses/*` | `/expenses/*` | Expense management | Yes | Varies |
| POST | `/expenses/*` | `/expenses/*` | Create expense | Yes | EMPLOYEE |
| PATCH | `/expenses/*` | `/expenses/*` | Update expense | Yes | Varies |
| DELETE | `/expenses/*` | `/expenses/*` | Delete expense | Yes | Varies |

## Manager Endpoints

### Express → NestJS Mapping
| Method | Express Route | NestJS Route | Description | Auth Required | Roles |
|--------|---------------|----------------|-------------|----------------|--------|
| GET | `/manager/*` | `/manager/*` | Manager operations | Yes | MANAGER |
| POST | `/manager/*` | `/manager/*` | Manager actions | Yes | MANAGER |
| PATCH | `/manager/*` | `/manager/*` | Manager updates | Yes | MANAGER |

## Finance Endpoints

### Express → NestJS Mapping
| Method | Express Route | NestJS Route | Description | Auth Required | Roles |
|--------|---------------|----------------|-------------|----------------|--------|
| GET | `/finance/*` | `/finance/*` | Finance operations | Yes | FINANCE |
| POST | `/finance/*` | `/finance/*` | Finance actions | Yes | FINANCE |
| PATCH | `/finance/*` | `/finance/*` | Finance updates | Yes | FINANCE |

## Notification Endpoints

### Express → NestJS Mapping
| Method | Express Route | NestJS Route | Description | Auth Required | Roles |
|--------|---------------|----------------|-------------|----------------|--------|
| GET | `/notifications/*` | `/notifications/*` | Get notifications | Yes | Any authenticated |
| POST | `/notifications/*` | `/notifications/*` | Create notification | Yes | Varies |
| PATCH | `/notifications/*` | `/notifications/*` | Update notification | Yes | Any authenticated |
| DELETE | `/notifications/*` | `/notifications/*` | Delete notification | Yes | Any authenticated |

## Reports Endpoints

### Express → NestJS Mapping
| Method | Express Route | NestJS Route | Description | Auth Required | Roles |
|--------|---------------|----------------|-------------|----------------|--------|
| GET | `/reports/*` | `/reports/*` | Generate reports | Yes | Varies |
| POST | `/reports/*` | `/reports/*` | Report operations | Yes | Varies |

## Policies Endpoints

### Express → NestJS Mapping
| Method | Express Route | NestJS Route | Description | Auth Required | Roles |
|--------|---------------|----------------|-------------|----------------|--------|
| GET | `/policies/*` | `/policies/*` | Get policies | Yes | Varies |
| POST | `/policies/*` | `/policies/*` | Create policy | Yes | ADMIN |
| PATCH | `/policies/*` | `/policies/*` | Update policy | Yes | ADMIN |
| DELETE | `/policies/*` | `/policies/*` | Delete policy | Yes | ADMIN |

## Key Changes in NestJS Implementation

### 1. Authentication & Authorization
- **Express**: Custom middleware (`authMiddleware`, `allowRoles`)
- **NestJS**: Guards (`JwtAuthGuard`, `RolesGuard`) with decorators (`@Roles`)

### 2. Request/Response Handling
- **Express**: `req, res, next` pattern
- **NestJS**: Decorators (`@Request`, `@Body`, `@Param`) with standardized response format

### 3. Validation
- **Express**: Custom validation middleware
- **NestJS**: `class-validator` with DTOs and global validation pipe

### 4. Error Handling
- **Express**: Custom error handler middleware
- **NestJS**: Built-in exception filters with standardized error responses

### 5. Documentation
- **Express**: Manual API documentation
- **NestJS**: Automatic Swagger/OpenAPI documentation at `/api`

### 6. Configuration
- **Express**: Manual environment loading
- **NestJS**: `@nestjs/config` with global configuration module

### 7. Database Integration
- **Express**: Direct Mongoose connection
- **NestJS**: `@nestjs/mongoose` with dependency injection

## Running the Applications

### Express Application
```bash
cd backend
npm run dev
# Runs on http://localhost:5000
```

### NestJS Application
```bash
cd nestjs-backend
npm run start:dev
# Runs on http://localhost:3000
# API docs at http://localhost:5000/api
```

## Migration Notes

1. **All API endpoints remain the same** - only the implementation framework changed
2. **Response format is standardized** across all endpoints
3. **Authentication tokens are compatible** between both versions
4. **Database schema remains unchanged** - both applications can use the same database
5. **CORS configuration** matches the original Express setup
6. **Rate limiting** and security features are preserved

## Testing

Both applications can be tested with the same API client since all endpoints maintain identical:
- URL patterns
- HTTP methods
- Request/response formats
- Authentication requirements
- Role-based access controls
