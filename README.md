# Bushfire Plan Generator

A React TypeScript application that helps users create personalized bushfire emergency plans through an interactive questionnaire system.

## Features

- Interactive questionnaire interface
- Real-time WebSocket communication
- PDF export functionality
- Responsive design
- Session management

## Prerequisites

- Node.js (version 14 or higher)
- npm or yarn

## Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd bushfire-plan-ui
```

2. Install dependencies:
```bash
npm install
```

## Usage

1. Start the development server:
```bash
npm run dev
```

2. Open your browser and navigate to `http://localhost:3000`

3. Ensure the backend WebSocket server is running on `ws://localhost:8000/ws`

You can find the backend in this [GitHub repository](https://github.com/MartinHodges/bushfire-survival-plan-as-service)

4. Ensure the backend PDF generator server is running on `http://localhost:3080`

You can find the PDF Generator in this [GitHub repository](https://github.com/MartinHodges/pdf-generator-service)

## Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint

## Architecture

The application connects to a WebSocket server to:
- Start planning sessions
- Receive questions and choices
- Submit user responses
- Generate final bushfire plans

## License

MIT License - see LICENSE file for details