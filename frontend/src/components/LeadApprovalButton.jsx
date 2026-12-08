import { useState } from "react";

const API_BASE_URL = "http://localhost:5000";

export default function LeadApprovalButton({ lead, onActionComplete }) {
  const [processingAction, setProcessingAction] = useState(null);

  const isApproved = lead.hr_status === "APPROVED";
  const isRejected = lead.hr_status === "REJECTED";
  const isDecided = isApproved || isRejected;

  const handleApproveLead = async () => {
    setProcessingAction("approve");

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_BASE_URL}/api/leads/approve`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token || ""}`,
        },
        body: JSON.stringify({
          leadId: lead.id,
          clientEmail: lead.client_email || lead.email,
          clientPhone: lead.client_phone || lead.phone,
          generatedReply: lead.suggested_reply,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to approve lead.");
      }

      window.alert(result.message || "Lead approved!");
      if (onActionComplete) {
        await onActionComplete();
      }
    } catch (error) {
      console.error("Failed to approve lead:", error);
      window.alert(`Error: ${error.message || "Network error while approving the lead."}`);
    } finally {
      setProcessingAction(null);
    }
  };

  const handleRejectLead = async () => {
    setProcessingAction("reject");

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_BASE_URL}/api/leads/reject`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token || ""}`,
        },
        body: JSON.stringify({
          leadId: lead.id,
          clientEmail: lead.client_email || lead.email,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to reject lead.");
      }

      if (onActionComplete) {
        await onActionComplete();
      }
    } catch (error) {
      console.error("Failed to reject lead:", error);
      window.alert(`Error: ${error.message || "Network error while rejecting the lead."}`);
    } finally {
      setProcessingAction(null);
    }
  };

  if (isDecided) {
    return (
      <span
        style={{
          padding: "8px 14px",
          borderRadius: "6px",
          backgroundColor: isApproved ? "#dcfce7" : "#fee2e2",
          color: isApproved ? "#166534" : "#991b1b",
          fontWeight: 700,
          fontSize: "14px",
        }}
      >
        {isApproved ? "Approved" : "Rejected"}
      </span>
    );
  }

  return (
    <div style={{ display: "flex", gap: "10px" }}>
      <button
        type="button"
        onClick={handleRejectLead}
        disabled={processingAction !== null}
        style={{
          padding: "10px 16px",
          border: 0,
          borderRadius: "6px",
          backgroundColor: processingAction ? "#9ca3af" : "#dc2626",
          color: "#ffffff",
          fontWeight: 700,
          cursor: processingAction ? "not-allowed" : "pointer",
        }}
      >
        {processingAction === "reject" ? "Rejecting..." : "Reject"}
      </button>

      <button
        type="button"
        onClick={handleApproveLead}
        disabled={processingAction !== null}
        style={{
          padding: "10px 16px",
          border: 0,
          borderRadius: "6px",
          backgroundColor: processingAction ? "#9ca3af" : "#16a34a",
          color: "#ffffff",
          fontWeight: 700,
          cursor: processingAction ? "not-allowed" : "pointer",
        }}
      >
        {processingAction === "approve" ? "Sending AI Replies..." : "Approve & Auto-Reply"}
      </button>
    </div>
  );
}