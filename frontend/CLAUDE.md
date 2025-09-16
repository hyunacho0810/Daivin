# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

- **Start development server**: `npm run dev`
- **Build for production**: `npm run build`
- **Build for development**: `npm run build:dev`
- **Lint code**: `npm run lint`
- **Preview production build**: `npm run preview`

## Project Architecture

This is a React + TypeScript + Vite frontend application using:

### Core Technologies
- **React 19** with TypeScript
- **Vite** as build tool with SWC for Fast Refresh
- **React Router DOM 7** for routing
- **Tailwind CSS 4** for styling
- **shadcn/ui** components with Radix UI primitives

### Project Structure
The codebase follows **Atomic Design Pattern**:

```
src/
├── components/
│   ├── atoms/           # Basic UI components (Button, Input, etc.)
│   ├── molecules/       # Combinations of atoms (RecordingControls, etc.)
│   ├── features/        # Feature-specific logic (interview, report)
│   ├── constants/       # Application constants
│   └── styles/          # Global styles and design tokens
├── pages/              # Page components with .page.tsx suffix
├── layouts/            # Layout components
├── routes/             # Routing configuration
├── auth/               # Authentication context and route guards
├── api/                # HTTP client configuration
└── lib/                # Utility functions
```

### Authentication & Routing
- **AuthContext**: Manages user state (`User` type with name, email, picture)
- **Route Guards**: `PrivateRoute` for authenticated users, `GuestRoute` for non-authenticated
- **Protected Routes**: Most application routes require authentication
- **Root Redirect**: `/` redirects to `/main` (authenticated) or `/onboarding` (guest)

### Interview Setup Flow
Multi-step interview setup process under `/interview/setup/`:
1. Company selection (`/company`)
2. Interview type (`/type`)
3. Details configuration (`/details`)
4. Environment check (`/environment`)
5. Notice/instructions (`/notice`)

### Component Standards
- Use `cn()` utility from `@/lib/utils` for className merging (clsx + tailwind-merge)
- shadcn/ui components use class-variance-authority for variant management
- Import paths use `@/` alias for src directory
- Page components have `.page.tsx` suffix

### Styling
- **Design System**: Custom Tailwind configuration with design tokens
- **Component Variants**: Extensive use of CVA for component variations
- **Responsive Design**: Tailwind-first approach
- **Animation**: tailwindcss-animate and tw-animate-css for animations

### Key Features
- Interview recording and management
- Report generation and viewing
- User authentication flow
- Environment setup and validation
- Company and interview type selection