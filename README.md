# SurgiAI: Powered Surgical Wound Care Tool

SurgiAI is a 100% private, AI-powered system designed for the remote monitoring and clinical analysis of surgical wounds. It uses local AI models to identify wound types, analyze tissue composition, and provide clinical recommendations without sending sensitive medical data to external APIs.

## 🚀 Key Features

- **Automated Wound Classification**: Identifies Sutured, Burn, Scar, and Open wounds using local TFLite models.
- **High-Precision Tissue Analysis**: Quantifies granulation, epithelial, slough, and necrotic tissue using advanced Computer Vision (OpenCV + CLIP).
- **Clinical Chat & Recommendations**: Local Llama 3 (via Ollama) provides specialized wound care guidance and recovery advice.
- **Progress Tracking**: Compare multiple scans of the same wound to calculate % area reduction and healing progress.
- **Mobile & Web Support**: A unified experience across Android (Capacitor) and Web (React).

## 📂 Project Structure

- **`backend/`**: Django REST Framework API. Handles AI processing, database management, and authentication.
- **`Android-App/`**: React Native/Capacitor application for mobile devices.
- **`Web-App-real/`**: The primary React frontend for desktop/web browsing.

## 🛠️ Quick Start (Local Development)

### 1. Prerequisites
- **Python 3.10+**
- **Node.js 18+**
- **Ollama** (for local AI chat)

### 2. Setup the Backend
```bash
cd backend
# 1. Create and activate virtual environment
python -m venv venv
source venv/bin/activate  # or venv\Scripts\activate on Windows

# 2. Install dependencies
pip install -r requirements.txt

# 3. Setup environment variables
cp .env.example .env  # Update with your details

# 4. Migrate database
python manage.py migrate

# 5. Start the server
python manage.py runserver
```

### 3. Setup the Frontend
```bash
cd Web-App-real
npm install
npm run dev
```

## 🌍 Deployment

This backend is designed for deployment on a **VPS** (e.g., DigitalOcean, AWS EC2, or Linode) so you can run the Ollama service alongside your Django backend for 100% privacy.

1. **Server Setup**: Install Ollama on your VPS: `curl -fsSL https://ollama.com/install.sh | sh`.
2. **Model Setup**: Download the model: `ollama pull llama3.2`.
3. **Database**: Connect to a PostgreSQL instance via `DATABASE_URL`.
4. **Environment**: Set `DJANGO_SECRET_KEY`, `OLLAMA_BASE_URL`, and `SMTP_*` variables in your server's environment.

## 🔒 Privacy & Security

This application prioritizes patient privacy. All image processing and tissue analysis happen on the local machine/private server using:
- **TFLite** (TensorFlow Lite)
- **OpenCV**
- **Local CLIP**
- **Ollama** (Llama 3)

---
*Disclaimer: This tool is for educational and monitoring purposes. Always consult with a qualified medical professional for any medical concerns.*
