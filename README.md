# File Merger
A secure, client-side application for merging PDF files and images into a single PDF document.

## Features
- Merge multiple PDF files into a single document
- Convert and include images (JPG, PNG) in the merged PDF
- Drag-and-drop interface for easy file selection
- Preview of merged document
- 100% client-side processing - no data is sent to any server
- Responsive design that works on desktop and mobile devices

## Security

This application processes all files entirely in your browser:
- No server-side processing
- No file uploads to external servers
- Your files never leave your device
- No data collection or tracking

## Technologies Used

- Next.js (React framework)
- TypeScript
- pdf-lib (for PDF manipulation)
- Tailwind CSS with shadcn/ui components
- Lucide React icons

## Getting Started

### Prerequisites

- Node.js (version 16 or higher)
- npm or yarn

### Installation

1. Clone the repository
   ```bash
   git clone https://github.com/jainaakash1002/file-merger.git
   cd file-merger
   ```

2. Install dependencies
   ```bash
   npm install
   # or
   yarn install
   ```

3. Run the development server
   ```bash
   npm run dev
   # or
   yarn dev
   ```

4. Open [http://localhost:3000](http://localhost:3000) in your browser

### Building for Production

```bash
npm run build
npm start
# or
yarn build
yarn start
```

## Project Structure

```
├── app/                  # Next.js app directory
│   ├── globals.css       # Global styles
│   ├── layout.tsx        # Root layout component
│   └── page.tsx          # Main application page
├── components/           # UI components
│   └── ui/               # Reusable UI components (shadcn/ui)
├── hooks/                # Custom React hooks
├── lib/                  # Utility functions
├── public/               # Static assets
├── .eslintrc.json       # ESLint configuration
├── .gitignore           # Git ignore file
├── components.json       # shadcn/ui components configuration
├── next.config.js       # Next.js configuration
├── package.json         # Project dependencies
├── postcss.config.js    # PostCSS configuration
├── tailwind.config.ts   # Tailwind CSS configuration
└── tsconfig.json        # TypeScript configuration
```

## How It Works

1. Select files by clicking the upload button or drag-and-drop
2. The application processes the files client-side using pdf-lib
3. PDFs are merged directly, while images are converted to PDF pages
4. Preview the merged document
5. Download the final PDF

## Acknowledgments

- [pdf-lib](https://github.com/Hopding/pdf-lib) for PDF manipulation
- [shadcn/ui](https://ui.shadcn.com/) for the UI components
- [Lucide](https://lucide.dev/) for the icons

## Contributing
Feel free to submit issues and enhancement requests!