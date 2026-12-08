import os
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
import requests
from dotenv import load_dotenv

load_dotenv()


def send_ai_email(client_email, ai_draft):
    """Sends the generated draft directly to the client via Gmail SMTP."""
    sender_email = os.getenv("EMAIL_USERNAME")
    sender_password = os.getenv("EMAIL_PASSWORD")

    if not sender_email or not sender_password:
        print("[ERROR] EMAIL_USERNAME or EMAIL_PASSWORD missing in .env")
        return False

    msg = MIMEMultipart()
    msg["From"] = sender_email
    msg["To"] = client_email
    msg["Subject"] = "Re: Your Project Inquiry"
    msg.attach(MIMEText(ai_draft, "plain"))

    try:
        with smtplib.SMTP_SSL("smtp.gmail.com", 465) as server:
            server.login(sender_email, sender_password)
            server.send_message(msg)
        print(f"[SUCCESS] AI draft emailed to {client_email}")
        return True
    except Exception as e:
        print(f"[ERROR] Failed to send email to {client_email}: {e}")
        return False


def send_ai_whatsapp(phone_number, ai_draft):
    """Sends a WhatsApp preview through the Node.js Express bridge if online."""
    if not phone_number or not ai_draft:
        return False

    try:
        express_url = "http://localhost:5001/api/send-whatsapp"
        preview_text = (
            "Hello from the Agency!\n\n"
            "We received your inquiry and sent a detailed reply to your email.\n\n"
            f"Sneak peek: {ai_draft[:100]}..."
        )
        response = requests.post(
            express_url,
            json={"phoneNumber": phone_number, "message": preview_text},
            timeout=5,
        )
        if response.status_code == 200:
            print(f"[SUCCESS] WhatsApp sent to {phone_number}")
            return True
        print(f"[ERROR] WhatsApp bridge rejected request: {response.text}")
        return False
    except Exception as e:
        print(f"[WARNING] WhatsApp bridge unreachable (skipped): {e}")
        return False