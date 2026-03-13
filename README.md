# Surgical Wound Care App

This project consists of a full-stack application for surgical wound care monitoring, featuring a web application that can also be packaged for mobile.

## Project Structure

- `Web-App/`: The React frontend application (Vite + Tailwind CSS).
- `backend/`: The Django REST Framework backend API.
- `Android-App/`: The Android platform files for mobile deployment.

## How to Run in the Web

To run the application in your web browser, follow these steps:

### 1. Start the Backend Server
The backend must be running for the app to function.
- **Option 1 (Windows):** Double-click `start_backend.bat` in the root directory.
- **Option 2 (Manual):**
  1. Open a terminal in the `backend` directory.
  2. Activate your virtual environment (`venv\Scripts\activate`).
  3. Run `python manage.py runserver 0.0.0.0:8000`.

### 2. Start the Web App
- **Option 1 (Windows):** Double-click `start_frontend.bat` in the root directory.
- **Option 2 (Manual):**
  1. Open a terminal in the `Web-App` directory.
  2. Run `npm run dev`.

The application will be available at `http://localhost:5173` (or the URL shown in the terminal).

## Mobile Deployment
This app uses **Capacitor** to run on mobile devices. For mobile-specific instructions, please refer to the documentation in the `Android-App` directory.

