from flask import Flask, jsonify, request, send_file
from flask_cors import CORS
from db import get_db_connection
from pipeline import run_pipeline
from email_fetcher import fetch_unread_emails
from routes.lead_routes import lead_bp
from routes.admin_routes import admin_bp
from routes.notification_routes import notification_bp

app = Flask(__name__)
CORS(app, resources={
    r"/*": {
        "origins": ["http://localhost:5173"],
        "methods": ["GET", "POST", "PUT", "DELETE"],
        "allow_headers": ["Content-Type", "Authorization"]
    }
})

leads_store = []
progress_store = {}
app.register_blueprint(lead_bp)
app.register_blueprint(admin_bp)
app.register_blueprint(notification_bp)

def save_lead_to_db(name, email, phone, ai_score, budget, suggested_reply, status="NEW"):
    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        query = """
        INSERT INTO leads (name, email, phone, ai_score, budget, suggested_reply, status, hr_status)
        VALUES (%s, %s, %s, %s, %s, %s, %s, 'PENDING')
        ON DUPLICATE KEY UPDATE
            name = VALUES(name),
            phone = VALUES(phone),
            ai_score = VALUES(ai_score),
            budget = VALUES(budget),
            suggested_reply = VALUES(suggested_reply),
            status = VALUES(status),
            hr_status = 'PENDING'
        """
        cursor.execute(query, (name, email, phone, ai_score, budget, suggested_reply, status))
        conn.commit()
        return cursor.lastrowid
    finally:
        cursor.close()
        conn.close()

@app.route("/")
def home():
    return send_file("reports_and_analysis.html")

@app.route("/test-db")
def test_db():
    try:
        connection = get_db_connection()
        if connection.is_connected():
            connection.close()
            return "MySQL connection successful!"
    except Exception as e:
        return f"MySQL connection failed: {str(e)}"

@app.route("/api/fetch-emails", methods=["POST"])
def fetch_and_process_emails():
    try:
        unread_emails = fetch_unread_emails()
        processed_leads = []

        if unread_emails:
            source_used = "gmail" if unread_emails else "fallback_sample"
            for item in unread_emails:
                raw_text = (
                    f"From: {item.get('sender', 'Unknown')}\n"
                    f"Subject: {item.get('subject', 'No Subject')}\n\n"
                    f"{item.get('body', '')}"
                )
                lead = run_pipeline(raw_text)
                lead_id = save_lead_to_db(
                    lead.get("client_name", "Unknown"),
                    lead.get("client_email", "unknown@example.com"),
                    lead.get("client_phone", "0000000000"),
                    lead.get("ml_score", 0),
                    str(lead.get("budget", "Not Specified")),
                    lead.get("suggested_reply", "No reply generated.")
                )
                lead["id"] = lead_id
                processed_leads.append(lead)
                leads_store.append(lead)
        else:
            sample_text = (
                "From: John Doe <john.doe@apexcorp.com>\n"
                "Subject: Automated CRM Dashboard Inquiry\n\n"
                "Hi Team, We need a full-stack automated CRM dashboard built using React and Flask. "
                "Our budget is around $8,000 and we must complete this within 4 weeks. "
                "Reach me at +91-9876543210. Best, John Doe from Apex Corp."
            )
            lead = run_pipeline(sample_text)
            lead_id = save_lead_to_db(
                lead.get("client_name", "John Doe"),
                lead.get("client_email", "john.doe@apexcorp.com"),
                lead.get("client_phone", "+91-9876543210"),
                lead.get("ml_score", 0),
                str(lead.get("budget", "$8,000")),
                lead.get("suggested_reply", "Thank you for reaching out.")
            )
            lead["id"] = lead_id
            processed_leads.append(lead)
            leads_store.append(lead)
        return jsonify({
            "success": True,
            "fetched_count": len(processed_leads),
            "leads": processed_leads
        }), 200
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500

@app.route("/api/run-pipeline", methods=["POST", "GET"])
def trigger_pipeline():
    custom_text = None
    if request.is_json and request.json:
        custom_text = request.json.get("email_text")

    lead = run_pipeline(custom_text)

    name = lead.get("client_name", "Unknown")
    email = lead.get("client_email", "unknown_email@example.com")
    phone = lead.get("client_phone", "0000000000")
    ai_score = lead.get("ml_score", 0)
    budget = str(lead.get("budget", "Not Specified"))
    suggested_reply = lead.get("suggested_reply", "No reply generated.")

    save_lead_to_db(name, email, phone, ai_score, budget, suggested_reply)

    leads_store.append(lead)
    return jsonify({
        "success": True,
        "lead": lead,
        "total_leads": len(leads_store)
    })

@app.route("/api/leads", methods=["GET"])
def get_leads():
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        cursor.execute(
            "SELECT id, name, email, phone, ai_score, budget, suggested_reply, status, hr_status FROM leads ORDER BY id DESC"
        )
        db_leads = cursor.fetchall()

        cursor.close()
        conn.close()

        return jsonify({"leads": db_leads})
    except Exception as e:
        print(f"[ERROR] Failed to fetch leads from database: {e}")
        return jsonify({"error": str(e), "leads": []}), 500


@app.route("/api/progress", methods=["GET"])
def get_all_progress():
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            "SELECT id, name, email, budget, status, hr_status FROM leads WHERE hr_status IS NULL OR hr_status != 'REJECTED' ORDER BY id DESC"
        )
        rows = cursor.fetchall()
        cursor.close()
        conn.close()

        tasks = []
        for row in rows:
            lead_id = row["id"]
            status = (row.get("status") or "NEW").upper()
            default_pct = (
                100 if status == "COMPLETED"
                else 50 if status == "IN_PROGRESS"
                else 25 if row.get("hr_status") == "APPROVED"
                else 0
            )
            tasks.append({
                "id": lead_id,
                "task_title": f"Client Project: {row.get('name') or 'Unknown'}",
                "description": f"Email: {row.get('email') or 'N/A'} | Budget: {row.get('budget') or 'Not Specified'}",
                "status": status,
                "hr_status": row.get("hr_status") or "PENDING",
                "progress": progress_store.get(lead_id, default_pct)
            })

        return jsonify({"success": True, "tasks": tasks}), 200
    except Exception as e:
        return jsonify({"success": False, "message": str(e)}), 500


@app.route("/api/progress/<int:lead_id>", methods=["PUT"])
def update_lead_progress(lead_id):
    data = request.get_json() or {}
    progress = int(data.get("progress", 0))
    status = data.get("status", "IN_PROGRESS")

    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute(
            "UPDATE leads SET status = %s WHERE id = %s",
            (status, lead_id)
        )
        conn.commit()
        cursor.close()
        conn.close()

        progress_store[lead_id] = progress
        return jsonify({
            "success": True,
            "data": {
                "id": lead_id,
                "progress": progress,
                "status": status
            }
        }), 200
    except Exception as e:
        return jsonify({"success": False, "message": str(e)}), 500
if __name__ == "__main__":
    app.run(debug=True)