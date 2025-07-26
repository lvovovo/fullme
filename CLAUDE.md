# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

### Core Commands
```bash
# Start application (development with auto-reload)
npm run dev

# Start application (production)
npm start

# Initialize database tables and default data
npm run init-db

# Initialize WeChat permissions system
npm run init-wechat

# Run complete feature tests
npm test

# Full setup from scratch
npm run setup

# Configure base URL for deployment
npm run config

# Test configuration
npm run test-config
```

### Database Management
```bash
# Initialize SQLite database with all tables
node sql/init-sqlite.js

# Initialize WeChat permission system
node sql/init-wechat-permissions.js

# Check database structure and data
node scripts/check-database.js
```

### Testing and Deployment
```bash
# Test WeChat features end-to-end
node scripts/test-wechat-features.js

# Quick system validation
node scripts/quick-validation.js

# Test complete workflow
node scripts/test-complete-workflow.js
```

## Architecture Overview

### Core System
This is a hotel guest service management system (MVP) built with Node.js and Express, focusing on feedback collection through WeChat integration and QR codes.

### Key Components

**Application Structure:**
- `app.js` - Main Express application with middleware, session management, and route configuration
- `controllers/` - Business logic handlers (Admin, Guest Service, WeChat, Finance)
- `models/` - Database models using a custom query interface
- `services/` - External service integrations (WeChat API, AI services)
- `routes/` - HTTP route definitions and middleware
- `views/` - EJS templates for web interface

**Database Layer:**
- Supports both SQLite (default) and MySQL via `config/database.js`
- Unified query interface abstracts database differences
- Models use custom ORM-like pattern with static methods
- Foreign key constraints enabled for data integrity

**WeChat Integration:**
- OAuth2 web authorization flow for user permissions
- Template message notifications for feedback updates
- QR code generation for room-specific feedback collection
- Permission-based access control system

**Core Modules:**
- `Feedback` - Customer feedback with image upload support
- `Store/Room` - Multi-location hotel management
- `WechatPermission` - WeChat user authorization and role management
- `User` - Admin user authentication and sessions

### Data Flow
1. **QR Code Generation**: Rooms generate unique QR codes linking to feedback forms
2. **WeChat Authorization**: Users authenticate via WeChat OAuth for permissions
3. **Feedback Collection**: Customers submit feedback with optional image uploads
4. **Admin Notification**: WeChat template messages notify administrators
5. **Status Management**: Feedback progresses through pending→processing→resolved states

### Session Management
- File-based session storage in `./sessions/`
- 24-hour session expiry with automatic cleanup
- User context available in all templates via `res.locals`

### Environment Configuration
Database type controlled by `DB_TYPE` environment variable (sqlite/mysql). WeChat features require proper `WECHAT_APP_ID`, `WECHAT_APP_SECRET`, and admin OpenIDs configuration.

### File Upload System
- Images stored in `public/uploads/feedback/`
- Multer middleware with 5MB limit and image type validation
- Automatic directory creation and unique filename generation

### Security Features
- bcrypt password hashing
- Express session with secure cookie settings
- File upload type and size restrictions
- SQL injection protection via parameterized queries

## Development Patterns

### Controllers
Use class-based controllers with static methods. Controllers handle HTTP requests/responses and delegate business logic to models/services.

### Models
Follow the existing pattern of static methods returning promises. Database queries use the unified `query()` function from `config/database.js`.

### WeChat Integration
WeChat functionality is centralized in `wechatService.js` and `wechatController.js`. OAuth flow requires proper callback URL configuration and state parameter handling.

### Error Handling
Render error pages using the `error.ejs` template with appropriate status codes and user-friendly messages.

### Route Organization
Routes are organized by feature area (auth, dashboard, guest-service, wechat, etc.) with appropriate middleware for authentication and permission checks.

## Key Integration Points

### AI Features
Recent integration with Claude API for intelligent feedback processing. Configuration in `config/ai.js` with feature toggle `ENABLE_AI_FEATURES`.

### Finance Module
Comprehensive financial management system with company/shareholder tracking, transaction processing, and batch import capabilities.

### Multi-Database Support
System transparently switches between SQLite and MySQL based on environment configuration while maintaining the same API interface.