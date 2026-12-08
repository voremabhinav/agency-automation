import imaplib
import socket
import concurrent.futures
import email
from email.header import decode_header
import os
from dotenv import load_dotenv

load_dotenv()
USERNAME = os.getenv("EMAIL_USERNAME")
PASSWORD = os.getenv("EMAIL_PASSWORD")
IMAP_SERVER = "imap.gmail.com"
IMAP_TIMEOUT = 30

def fetch_unread_emails():
    if not USERNAME or not PASSWORD:
        print("[WARNING] EMAIL_USERNAME or EMAIL_PASSWORD missing in .env")
        return []

    socket.setdefaulttimeout(IMAP_TIMEOUT)
    try:
        mail = imaplib.IMAP4_SSL(IMAP_SERVER, timeout=IMAP_TIMEOUT)
        mail.login(USERNAME, PASSWORD)
        if hasattr(mail, "sock") and mail.sock is not None:
            mail.sock.settimeout(IMAP_TIMEOUT)
    except (imaplib.IMAP4.error, socket.timeout, OSError) as e:
        print(f"[ERROR] Unable to connect to IMAP server: {e}")
        return []

    try:
        status, _ = mail.select("inbox")
        if status != "OK":
            return []

        status, messages = mail.search(None, "UNSEEN")
        if status != "OK" or not messages or not messages[0]:
            return []

        email_ids = messages[0].split()
        extracted_emails = []

        def fetch_message(message_id):
            with concurrent.futures.ThreadPoolExecutor(max_workers=1) as executor:
                future = executor.submit(mail.fetch, message_id, "(RFC822)")
                try:
                    return future.result(timeout=IMAP_TIMEOUT)
                except Exception:
                    return None, None

        for e_id in email_ids:
            status, msg_data = fetch_message(e_id)
            if status != "OK" or not msg_data:
                continue

            for response_part in msg_data:
                if isinstance(response_part, tuple):
                    msg = email.message_from_bytes(response_part[1])
                    sender = msg.get("From", "Unknown Sender")

                    raw_subject = msg.get("Subject", "No Subject")
                    subject_parts = []
                    for part, encoding in decode_header(raw_subject):
                        if isinstance(part, bytes):
                            try:
                                subject_parts.append(part.decode(encoding or "utf-8", errors="ignore"))
                            except LookupError:
                                subject_parts.append(part.decode("utf-8", errors="ignore"))
                        else:
                            subject_parts.append(part)
                    subject = "".join(subject_parts)

                    body = ""
                    if msg.is_multipart():
                        for part in msg.walk():
                            if part.get_content_type() == "text/plain":
                                try:
                                    body = part.get_payload(decode=True).decode(
                                        part.get_content_charset() or "utf-8", errors="ignore"
                                    )
                                    break
                                except Exception:
                                    body = ""
                    else:
                        try:
                            body = msg.get_payload(decode=True).decode(
                                msg.get_content_charset() or "utf-8", errors="ignore"
                            )
                        except Exception:
                            body = str(msg.get_payload())

                    extracted_emails.append({
                        "sender": sender,
                        "subject": subject,
                        "body": body.strip()
                    })

        return extracted_emails
    except (imaplib.IMAP4.error, socket.timeout, OSError) as e:
        print(f"[ERROR] IMAP operation failed: {e}")
        return []
    finally:
        try:
            mail.logout()
        except Exception:
            pass