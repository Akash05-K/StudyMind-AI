# StudyMind AI Client Documentation

## Overview
StudyMind AI is a study application designed to enhance learning through interactive tools such as flashcards, quizzes, and progress tracking. This client-side application is built using React and provides a user-friendly interface for students to engage with their study materials.

## Features
- **Dashboard**: The main landing page that provides an overview of the user's study activities.
- **Flashcards**: A dedicated page for reviewing flashcards to aid memorization.
- **Quizzes**: An interactive quiz section to test knowledge on various subjects.
- **Progress Tracking**: Visual representation of user progress and statistics.
- **PDF Uploading**: Allows users to upload PDF files for study materials.
- **Theme Toggle**: Users can switch between light and dark themes for better accessibility.

## Getting Started

### Prerequisites
- Node.js (version 14 or higher)
- npm (Node Package Manager)

### Installation
1. Clone the repository:
   ```
   git clone <repository-url>
   ```
2. Navigate to the client directory:
   ```
   cd studymind-ai/client
   ```
3. Install the dependencies:
   ```
   npm install
   ```

### Running the Application
To start the development server, run:
```
npm start
```
This will launch the application in your default web browser at `http://localhost:3000`.

## Folder Structure
- **public/**: Contains static files such as `index.html` and `manifest.json`.
- **src/**: Contains the source code for the application.
  - **components/**: Reusable components like `Header`, `Sidebar`, and various study tools.
  - **pages/**: Different pages of the application, including `Dashboard`, `FlashcardsPage`, and `QuizPage`.
  - **context/**: Global state management using React Context API.
  - **App.jsx**: Main application component.
  - **index.jsx**: Entry point for the React application.

## Contributing
Contributions are welcome! Please open an issue or submit a pull request for any enhancements or bug fixes.

## License
This project is licensed under the MIT License. See the LICENSE file for details.