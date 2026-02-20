# Local Trust Ledger

A neighborhood business review platform built with React. Discover places your neighbors trust, share local experiences, and build verified health scores for businesses.

![Local Trust Ledger Screenshot](https://via.placeholder.com/800x400/teal/white?text=Local+Trust+Ledger)

## Features

- 🔍 **Search & Filter** - Find businesses by name, category, or city
- 👍👎 **Recommend/Complain** - Log your experiences with local businesses
- 🛡️ **Shield Protection** - Verified businesses are protected from fake anonymous complaints
- 📊 **Health Score** - See trust ratings based on community feedback
- 📱 **Share** - Share business reviews with your neighbors
- ✅ **Verification** - Phone verification to prevent spam and fake reviews

## Tech Stack

- **React 18** - UI library
- **Vite** - Build tool
- **Tailwind CSS** - Styling
- **Lucide React** - Icons
- **LocalStorage** - Data persistence

## Getting Started

### Option 1: StackBlitz (No Installation Required)

Click the button below to open this project in StackBlitz:

[![Open in StackBlitz](https://developer.stackblitz.com/img/open_in_stackblitz.svg)](https://stackblitz.com/github/YOUR_USERNAME/local-trust-ledger)

### Option 2: Local Development

1. **Clone the repository**
   ```bash
   git clone https://github.com/YOUR_USERNAME/local-trust-ledger.git
   cd local-trust-ledger
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the development server**
   ```bash
   npm run dev
   ```

4. **Open your browser**
   Navigate to `http://localhost:5173`

## Building for Production

```bash
npm run build
```

The build output will be in the `dist/` directory.

## Project Structure

```
local-trust-ledger/
├── public/
│   └── vite.svg
├── src/
│   ├── App.jsx          # Main application component
│   ├── main.jsx         # Entry point
│   └── index.css        # Global styles
├── index.html           # HTML template
├── package.json         # Dependencies
├── vite.config.js       # Vite configuration
├── tailwind.config.js   # Tailwind CSS configuration
├── postcss.config.js    # PostCSS configuration
└── README.md            # This file
```

## Data Storage

This app uses the browser's LocalStorage to persist data:
- `dtl_businesses` - Business listings and reviews
- `dtl_userLogs` - User activity logs (for rate limiting)
- `dtl_isVerified` - User verification status

## Customization

### Adding More Categories

Edit the `CATEGORIES` array in `src/App.jsx`:

```javascript
const CATEGORIES = [
  { id: 'All', name: 'All Neighborhoods', icon: Home },
  { id: 'YourCategory', name: 'Your Category Name', icon: YourIcon },
  // ... more categories
];
```

### Changing the Default Businesses

Edit the `INITIAL_BUSINESSES` array in `src/App.jsx`.

### Modifying the Vote Limit

Change the `VOTE_LIMIT` constant in `src/App.jsx`:

```javascript
const VOTE_LIMIT = 3; // Change to your desired limit
```

## License

MIT License - feel free to use this project for personal or commercial purposes.

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.
