import { useEffect, useState, useCallback } from "react";
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';
import { Doughnut } from 'react-chartjs-2';
import LeadApprovalButton from './LeadApprovalButton';

ChartJS.register(ArcElement, Tooltip, Legend);

export default function HRDashboard() {
  const [stats, setStats] = useState(null);
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchingEmails, setFetchingEmails] = useState(false);
  const [fetchStatus, setFetchStatus] = useState("");
  const [error, setError] = useState("");

  const loadDashboardData = useCallback(async () => {
    try {
      const token = localStorage.getItem("token");

      const [statsRes, leadsRes] = await Promise.all([
        fetch("http://localhost:5000/api/admin/dashboard", {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`,
          },
        }),
        fetch("http://localhost:5000/api/leads")
      ]);

      if (!statsRes.ok) throw new Error("Failed to load HR Dashboard data");
      if (!leadsRes.ok) throw new Error("Failed to load leads");

      const statsData = await statsRes.json();
      const leadsData = await leadsRes.json();

      setStats(statsData);
      setLeads(leadsData.leads || []);
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const handleFetchEmails = async () => {
    setFetchingEmails(true);
    setFetchStatus("");
    try {
      const response = await fetch("http://localhost:5000/api/fetch-emails", {
        method: "POST",
        headers: { "Content-Type": "application/json" }
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.error || "Email fetch failed");
      }

      setFetchStatus(`Synced ${data.fetched_count} lead(s) (${data.source}).`);
      await loadDashboardData();
    } catch (err) {
      setFetchStatus(`Error: ${err.message}`);
    } finally {
      setFetchingEmails(false);
    }
  };

  if (loading) return <h2>Loading HR Analytics...</h2>;
  if (error) return <h2 style={{ color: "red" }}>{error}</h2>;

  const chartData = {
    labels: ['Pending Review', 'Approved', 'Rejected'],
    datasets: [
      {
        data: [stats.pending_reviews, stats.approved_leads, stats.rejected_leads],
        backgroundColor: ['#f59e0b', '#10b981', '#ef4444'],
        borderWidth: 1,
      },
    ],
  };

  return (
    <div style={{ maxWidth: "1100px", margin: "0 auto" }}>
      <div style={styles.headerRow}>
        <h2 style={{ fontSize: "26px", color: "#1f2937", margin: 0 }}>Agency HR Overview</h2>
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          {fetchStatus && <span style={{ fontSize: "14px", color: "#374151" }}>{fetchStatus}</span>}
          <button
            onClick={handleFetchEmails}
            disabled={fetchingEmails}
            style={{
              ...styles.fetchBtn,
              opacity: fetchingEmails ? 0.7 : 1,
              cursor: fetchingEmails ? "not-allowed" : "pointer"
            }}
          >
            {fetchingEmails ? "Fetching & Scoring..." : "Fetch New Emails"}
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "20px", marginBottom: "30px" }}>
        <div style={styles.card}>
          <h4 style={styles.cardTitle}>Total Leads</h4>
          <p style={styles.cardNumber}>{stats.total_leads}</p>
        </div>
        <div style={styles.card}>
          <h4 style={styles.cardTitle}>Pending HR Review</h4>
          <p style={{ ...styles.cardNumber, color: "#f59e0b" }}>{stats.pending_reviews}</p>
        </div>
        <div style={styles.card}>
          <h4 style={styles.cardTitle}>Total Employees</h4>
          <p style={styles.cardNumber}>{stats.total_employees}</p>
        </div>
        <div style={styles.card}>
          <h4 style={styles.cardTitle}>System Admins</h4>
          <p style={styles.cardNumber}>{stats.total_admins ?? 1}</p>
        </div>
      </div>

      {/* Chart Section */}
      <div style={{ background: "white", padding: "20px", borderRadius: "12px", boxShadow: "0 3px 10px rgba(0,0,0,0.08)", maxWidth: "400px" }}>
        <h3 style={{ textAlign: "center", color: "#374151" }}>Lead Status Distribution</h3>
        <Doughnut data={chartData} />
      </div>

      <section style={{ marginTop: "30px" }}>
        <h3 style={{ color: "#374151" }}>Pending Lead Approvals</h3>
        {leads.length === 0 ? (
          <p>No leads are waiting for approval.</p>
        ) : (
          leads.map((lead, index) => (
            <div key={lead.id || index} style={styles.leadCard}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h3 style={styles.leadTitle}>{lead.client_name || lead.name || "Unknown Client"}</h3>
                <span style={styles.scoreBadge}>
                  AI Score: {lead.ai_score ?? lead.ml_score ?? 0} | {lead.hr_status || "PENDING"}
                </span>
              </div>
              <p>Email: {lead.client_email || lead.email || "No Email"}</p>
              <p>Phone: {lead.client_phone || lead.phone || "No Phone Provided"}</p>
              <p>Budget: {lead.budget || "Not Specified"}</p>

              <div style={styles.replyBox}>
                <strong>AI-generated reply draft</strong>
                <p>{lead.suggested_reply || "No reply draft available."}</p>
              </div>

              <div style={styles.actionRow}>
                <LeadApprovalButton lead={lead} onActionComplete={loadDashboardData} />
              </div>
            </div>
          ))
        )}
      </section>
    </div>
  );
}

const styles = {
  headerRow: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" },
  fetchBtn: { background: "#2563eb", color: "white", border: "none", padding: "10px 18px", borderRadius: "8px", fontWeight: "600", fontSize: "14px" },
  scoreBadge: { background: "#dbeafe", color: "#1e40af", padding: "4px 10px", borderRadius: "999px", fontSize: "12px", fontWeight: "600" },
  card: { background: "white", padding: "20px", borderRadius: "12px", boxShadow: "0 3px 10px rgba(0,0,0,0.08)", textAlign: "center" },
  cardTitle: { margin: 0, fontSize: "13px", color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.5px" },
  cardNumber: { fontSize: "32px", fontWeight: "bold", margin: "10px 0 0", color: "#2563eb" },
  leadCard: { background: "white", padding: "16px", marginTop: "16px", borderRadius: "8px", boxShadow: "0 3px 10px rgba(0,0,0,0.08)" },
  leadTitle: { margin: "0 0 8px", color: "#1f2937" },
  replyBox: { padding: "12px", marginTop: "12px", background: "#f3f4f6", borderRadius: "6px", color: "#374151" },
  actionRow: { display: "flex", justifyContent: "flex-end", marginTop: "16px" }
};