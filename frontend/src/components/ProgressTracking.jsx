import { useEffect, useState } from "react";

function ProgressTracking() {
    const [tasks, setTasks] = useState([]);
    const [selectedId, setSelectedId] = useState(null);
    const [progress, setProgress] = useState(0);
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState("");

    const fetchProgress = async () => {
        try {
            const token = localStorage.getItem("token");
            const response = await fetch("http://localhost:5000/api/progress", {
                method: "GET",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token || ""}`
                }
            });

            const result = await response.json();

            if (result.success && result.tasks.length > 0) {
                setTasks(result.tasks);
                const active = result.tasks.find((t) => t.id === selectedId) || result.tasks[0];
                setSelectedId(active.id);
                setProgress(active.progress);
            } else {
                setTasks([]);
                setMessage(result.message || "No leads available to track yet.");
            }
        } catch (error) {
            setMessage("Unable to connect to backend");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchProgress();
    }, []);

    const selectedTask = tasks.find((t) => t.id === Number(selectedId));

    const handleSelectTask = (e) => {
        const id = Number(e.target.value);
        setSelectedId(id);
        setMessage("");
        const found = tasks.find((t) => t.id === id);
        if (found) {
            setProgress(found.progress);
        }
    };

    const updateProgress = async () => {
        if (!selectedTask) return;
        try {
            setMessage("");
            const token = localStorage.getItem("token");

            let status = "IN_PROGRESS";
            if (Number(progress) === 0) {
                status = "NEW";
            } else if (Number(progress) === 100) {
                status = "COMPLETED";
            }

            const response = await fetch(
                `http://localhost:5000/api/progress/${selectedTask.id}`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": `Bearer ${token || ""}`
                    },
                    body: JSON.stringify({
                        progress: Number(progress),
                        status: status
                    })
                }
            );

            const result = await response.json();

            if (result.success) {
                setTasks((prev) =>
                    prev.map((t) =>
                        t.id === selectedTask.id
                            ? { ...t, progress: Number(progress), status }
                            : t
                    )
                );
                setMessage("Progress updated successfully!");
            } else {
                setMessage(result.message || "Update failed");
            }
        } catch (error) {
            setMessage("Unable to update progress");
        }
    };

    if (loading) {
        return <h2>Loading task progress...</h2>;
    }

    if (!selectedTask) {
        return <h2>{message || "No leads found"}</h2>;
    }

    return (
        <div style={{ maxWidth: "700px", margin: "0 auto", background: "white", padding: "24px", borderRadius: "12px", boxShadow: "0 3px 10px rgba(0,0,0,0.08)" }}>
            <h1>Progress Tracking</h1>

            <div style={{ marginBottom: "16px" }}>
                <label style={{ display: "block", fontWeight: 600, marginBottom: "6px" }}>
                    Select Client Lead:
                </label>
                <select
                    value={selectedTask.id}
                    onChange={handleSelectTask}
                    style={{ width: "100%", padding: "10px", borderRadius: "6px", border: "1px solid #d1d5db" }}
                >
                    {tasks.map((t) => (
                        <option key={t.id} value={t.id}>
                            #{t.id} - {t.task_title} ({t.hr_status})
                        </option>
                    ))}
                </select>
            </div>

            <h2>{selectedTask.task_title}</h2>
            <p>{selectedTask.description}</p>
            <p>
                <strong>HR Approval:</strong> {selectedTask.hr_status}
            </p>
            <p>
                <strong>Workflow Status:</strong> {selectedTask.status}
            </p>

            <h3>Progress: {progress}%</h3>

            <input
                type="range"
                min="0"
                max="100"
                value={progress}
                onChange={(e) => setProgress(e.target.value)}
                style={{ width: "100%" }}
            />

            <br />
            <br />

            <button
                onClick={updateProgress}
                style={{ padding: "10px 18px", background: "#2563eb", color: "white", border: "none", borderRadius: "6px", fontWeight: 600, cursor: "pointer" }}
            >
                Update Progress
            </button>

            {message && <p style={{ marginTop: "12px", color: "#16a34a", fontWeight: 600 }}>{message}</p>}
        </div>
    );
}

export default ProgressTracking;