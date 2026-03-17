# StudyMind AI

StudyMind AI is a comprehensive study application designed to enhance learning through interactive tools and resources. This project consists of a React frontend and a Node.js backend, providing a seamless experience for users to manage their study materials, track progress, and engage with various learning components.

## Project Structure

The project is organized into two main directories: `client` for the frontend and `server` for the backend.

```
studymind-ai
├── client
│   ├── public
│   │   ├── index.html          # Main HTML file for the React application
│   │   └── manifest.json       # Metadata for Progressive Web App support
│   ├── src
│   │   ├── components          # Contains reusable components for the application
│   │   ├── pages               # Contains different pages of the application
│   │   ├── App.jsx             # Main application component
│   │   └── index.jsx           # Entry point of the React application
│   ├── package.json            # Configuration file for npm dependencies and scripts
│   └── README.md               # Documentation for the client-side
├── server
│   ├── config                  # Configuration files for the server
│   ├── controllers             # Contains controllers for handling requests
│   ├── models                  # Defines database schemas
│   ├── routes                  # API routes for the server
│   ├── utils                   # Utility functions for various tasks
│   ├── index.js                # Entry point of the Node.js server
│   ├── package.json            # Configuration file for npm dependencies and scripts
│   └── README.md               # Documentation for the server-side
├── .gitignore                  # Specifies files to be ignored by Git
└── README.md                   # General documentation for the entire project
```

## Features

- **Interactive Components**: Includes components like ChatWindow, FlashCard, and QuizCard to facilitate engaging learning experiences.
- **Progress Tracking**: Users can monitor their study progress through visualizations and statistics.
- **Resource Management**: Users can upload PDFs and manage study materials efficiently.
- **Responsive Design**: The application is designed to be user-friendly and accessible on various devices.

## Getting Started

To get started with the project, clone the repository and install the necessary dependencies for both the client and server.

### Prerequisites

- Node.js
- npm

### Installation

1. Clone the repository:
   ```
   git clone <repository-url>
   cd studymind-ai
   ```

2. Install client dependencies:
   ```
   cd client
   npm install
   ```

3. Install server dependencies:
   ```
   cd ../server
   npm install
   ```

### Running the Application

- Start the server:
  ```
  cd server
  node index.js
  ```

- Start the client:
  ```
  cd client
  npm start
  ```

## Contributing

Contributions are welcome! Please open an issue or submit a pull request for any enhancements or bug fixes.

## License

This project is licensed under the MIT License. See the LICENSE file for details.