
import React, { useEffect, useState } from "react";

function MyClaims({ user }) {
    const [claims, setClaims] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [updatingId, setUpdatingId] = useState(null);
    const [feedback, setFeedback] = useState("");
    const [feedbackType, setFeedbackType] = useState("success");

    const [questions, setQuestions] = useState({});
    const [evidenceRequests, setEvidenceRequests] = useState({});

    useEffect(() => {
        fetchClaims();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user?.user_id]);

    // ========================================
    // FETCH CLAIMS
    // ========================================

    const fetchClaims = async (showLoader = true) => {
        if (!user?.user_id) {
            setError("Please log in again.");
            setLoading(false);
            return;
        }

        try {
            if (showLoader) setLoading(true);
            setError("");

            const response = await fetch(
                `http://localhost:5000/api/claims/reporter/${user.user_id}`
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to fetch claims.");
            }

            setClaims(Array.isArray(data) ? data : []);
        } catch (err) {
            setError(err.message || "Unable to load claims.");
        } finally {
            if (showLoader) setLoading(false);
        }
    };

    // ========================================
    // FEEDBACK
    // ========================================

    const showFeedback = (message, type = "success") => {
        setFeedback(message);
        setFeedbackType(type);
    };

    // ========================================
    // SEND VERIFICATION QUESTION
    // ========================================

    const sendQuestion = async (claimId) => {
        const question = questions[claimId]?.trim();
        const request_evidence = Boolean(evidenceRequests[claimId]);

        if (!question) {
            showFeedback("Please enter a verification question.", "error");
            return;
        }

        try {
            setUpdatingId(claimId);
            setFeedback("");

            const response = await fetch(
                `http://localhost:5000/api/claims/${claimId}/verification-question`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        owner_id: user.user_id,
                        question,
                        request_evidence
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to send question.");
            }

            setQuestions(previous => ({
                ...previous,
                [claimId]: ""
            }));

            showFeedback(data.message || "Verification question sent.");

            await fetchClaims(false);
        } catch (err) {
            showFeedback(err.message, "error");
        } finally {
            setUpdatingId(null);
        }
    };

    // ========================================
    // VERIFY OR FAIL VERIFICATION
    // ========================================

    const verifyClaim = async (claimId, verification_status) => {
        const claim = claims.find(
            item => Number(item.claim_id) === Number(claimId)
        );

        if (!claim) {
            showFeedback("Claim not found. Please refresh.", "error");
            return;
        }

        if (claim.status !== "Pending") {
            showFeedback("This claim has already been reviewed.", "error");
            return;
        }

        const evidenceRequested =
            Number(claim.evidence_requested) === 1 ||
            claim.evidence_requested === true;

        if (verification_status === "Verified") {
            if (
                claim.verification_question &&
                !claim.verification_answer?.trim()
            ) {
                showFeedback(
                    "Wait for the claimant to submit the verification answer.",
                    "error"
                );
                return;
            }

            if (evidenceRequested && !claim.evidence_filename) {
                showFeedback(
                    "Wait for the claimant to upload the requested photo evidence.",
                    "error"
                );
                return;
            }
        }

        const confirmed = window.confirm(
            verification_status === "Verified"
                ? "Have you reviewed the claimant's answer and evidence?"
                : "Are you sure the claimant's verification has failed?"
        );

        if (!confirmed) return;

        try {
            setUpdatingId(claimId);
            setFeedback("");

            const response = await fetch(
                `http://localhost:5000/api/claims/${claimId}/verify`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        owner_id: user.user_id,
                        verification_status
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to update verification.");
            }

            showFeedback(data.message || "Verification updated successfully.");

            await fetchClaims(false);
        } catch (err) {
            showFeedback(err.message || "Verification failed.", "error");
        } finally {
            setUpdatingId(null);
        }
    };

    // ========================================
    // ACCEPT OR REJECT CLAIM
    // ========================================

    const updateClaimStatus = async (claimId, status) => {
        const claim = claims.find(
            item => Number(item.claim_id) === Number(claimId)
        );

        if (!claim) {
            showFeedback("Claim not found. Please refresh.", "error");
            return;
        }

        if (claim.status !== "Pending") {
            showFeedback("This claim has already been reviewed.", "error");
            return;
        }

        if (
            status === "Accepted" &&
            claim.verification_status !== "Verified"
        ) {
            showFeedback(
                "You must verify the claimant before accepting this claim.",
                "error"
            );
            return;
        }

        const confirmed = window.confirm(
            `Are you sure you want to ${status.toLowerCase()} this claim?`
        );

        if (!confirmed) return;

        try {
            setUpdatingId(claimId);
            setFeedback("");

            const response = await fetch(
                `http://localhost:5000/api/claims/${claimId}/status`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        owner_id: user.user_id,
                        status
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to update claim.");
            }

            showFeedback(data.message || "Claim updated successfully.");

            await fetchClaims(false);
        } catch (err) {
            showFeedback(err.message || "Unable to update claim.", "error");
        } finally {
            setUpdatingId(null);
        }
    };

    // ========================================
    // STATUS STYLE
    // ========================================

    const getStatusStyle = (status) => {
        if (status === "Accepted" || status === "Verified") {
            return {
                background: "#e8f7ee",
                color: "#16845b"
            };
        }

        if (status === "Rejected" || status === "Failed") {
            return {
                background: "#fff0ed",
                color: "#dc513b"
            };
        }

        return {
            background: "#fff3cd",
            color: "#856404"
        };
    };

    // ========================================
    // VIEW PRIVATE EVIDENCE
    // ========================================

    const viewEvidence = (claimId) => {
        const url =
            `http://localhost:5000/api/claims/${claimId}/evidence` +
            `?user_id=${encodeURIComponent(user.user_id)}`;

        window.open(url, "_blank", "noopener,noreferrer");
    };

    // ========================================
    // LOADING AND ERROR
    // ========================================

    if (loading) {
        return (
            <div style={{ padding: "25px" }}>
                <h2>My Claims</h2>
                <p>Loading claims...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div style={{ padding: "25px" }}>
                <h2>My Claims</h2>
                <p style={{ color: "#dc513b" }}>{error}</p>
                <button onClick={() => fetchClaims()}>
                    Try Again
                </button>
            </div>
        );
    }

    // ========================================
    // MAIN UI
    // ========================================

    return (
        <div style={{ padding: "25px", color: "#172033" }}>
            <h2>My Claims</h2>

            <p style={{
                color: "#718096",
                marginTop: "8px",
                marginBottom: "25px"
            }}>
                Review ownership details and evidence before accepting a claim.
            </p>

            <button
                onClick={() => fetchClaims()}
                disabled={updatingId !== null}
                style={{
                    padding: "9px 16px",
                    background: "#2563eb",
                    color: "white",
                    border: "none",
                    borderRadius: "7px",
                    cursor: "pointer",
                    marginBottom: "20px"
                }}
            >
                Refresh Claims
            </button>

            {feedback && (
                <p style={{
                    padding: "12px",
                    borderRadius: "8px",
                    background: feedbackType === "error" ? "#fff0ed" : "#e8f7ee",
                    color: feedbackType === "error" ? "#dc513b" : "#16845b",
                    marginBottom: "20px"
                }}>
                    {feedback}
                </p>
            )}

            <h3 style={{ marginBottom: "18px" }}>
                Received Claims ({claims.length})
            </h3>

            {claims.length === 0 ? (
                <div style={{
                    background: "white",
                    padding: "30px",
                    borderRadius: "10px",
                    border: "1px solid #e5eaf2",
                    textAlign: "center"
                }}>
                    <h3>No claims received yet</h3>
                    <p style={{ color: "#718096", marginTop: "8px" }}>
                        Claims submitted for your Found items will appear here.
                    </p>
                </div>
            ) : (
                <div style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
                    gap: "20px"
                }}>
                    {claims.map(claim => {
                        const isPending = claim.status === "Pending";

                        const evidenceRequested =
                            Number(claim.evidence_requested) === 1 ||
                            claim.evidence_requested === true;

                        const isMissingAnswer =
                            Boolean(claim.verification_question) &&
                            !claim.verification_answer?.trim();

                        const isMissingEvidence =
                            evidenceRequested && !claim.evidence_filename;

                        const canVerify =
                            isPending &&
                            !isMissingAnswer &&
                            !isMissingEvidence;

                        return (
                            <div
                                key={claim.claim_id}
                                style={{
                                    background: "white",
                                    padding: "20px",
                                    borderRadius: "10px",
                                    border: "1px solid #e5eaf2",
                                    boxShadow: "0 2px 8px rgba(0,0,0,0.04)"
                                }}
                            >
                                <div style={{
                                    display: "flex",
                                    justifyContent: "space-between",
                                    alignItems: "center",
                                    gap: "10px",
                                    marginBottom: "12px"
                                }}>
                                    <h3>{claim.item_title}</h3>

                                    <span style={{
                                        ...getStatusStyle(claim.status),
                                        padding: "6px 10px",
                                        borderRadius: "20px",
                                        fontSize: "12px",
                                        fontWeight: "600"
                                    }}>
                                        {claim.status}
                                    </span>
                                </div>

                                <p style={{ fontSize: "13px", marginBottom: "8px" }}>
                                    <strong>Location:</strong> {claim.location}
                                </p>

                                <p style={{ fontSize: "13px", marginBottom: "12px" }}>
                                    <strong>Claimant:</strong>{" "}
                                    {claim.claimant_name || "User"}
                                </p>

                                <div style={{
                                    background: "#f4f7fb",
                                    padding: "12px",
                                    borderRadius: "8px",
                                    marginBottom: "12px"
                                }}>
                                    <strong style={{ fontSize: "13px" }}>
                                        Claim Message
                                    </strong>
                                    <p style={{
                                        fontSize: "13px",
                                        color: "#526174",
                                        marginTop: "8px",
                                        lineHeight: "1.5"
                                    }}>
                                        {claim.message}
                                    </p>
                                </div>

                                <div style={{
                                    background: "#f4f7fb",
                                    padding: "12px",
                                    borderRadius: "8px",
                                    marginBottom: "12px"
                                }}>
                                    <strong style={{ fontSize: "13px" }}>
                                        Additional Ownership Details
                                    </strong>
                                    <p style={{
                                        fontSize: "13px",
                                        color: "#526174",
                                        marginTop: "8px",
                                        lineHeight: "1.5"
                                    }}>
                                        {claim.verification_details ||
                                            "No additional details provided."}
                                    </p>
                                </div>

                                <div style={{ marginBottom: "12px" }}>
                                    <strong style={{ fontSize: "13px" }}>
                                        Verification Status:{" "}
                                    </strong>
                                    <span style={{
                                        ...getStatusStyle(claim.verification_status),
                                        display: "inline-block",
                                        padding: "5px 10px",
                                        borderRadius: "20px",
                                        fontSize: "12px",
                                        fontWeight: "600"
                                    }}>
                                        {claim.verification_status || "Pending"}
                                    </span>
                                </div>

                                <p style={{
                                    fontSize: "13px",
                                    marginBottom: "12px"
                                }}>
                                    <strong>Photo Evidence Requested: </strong>
                                    {evidenceRequested ? "Yes" : "No"}
                                </p>

                                {claim.evidence_filename && (
                                    <div style={{
                                        background: "#eef6ff",
                                        padding: "13px",
                                        borderRadius: "8px",
                                        marginBottom: "13px"
                                    }}>
                                        <strong style={{ fontSize: "13px" }}>
                                            📷 Claimant's Ownership Photo
                                        </strong>

                                        <p style={{
                                            color: "#526174",
                                            fontSize: "12px",
                                            marginTop: "6px",
                                            marginBottom: "10px"
                                        }}>
                                            Review the photo alongside the ownership details.
                                        </p>

                                        <button
                                            onClick={() => viewEvidence(claim.claim_id)}
                                            style={{
                                                padding: "9px 13px",
                                                background: "#2563eb",
                                                color: "white",
                                                border: "none",
                                                borderRadius: "6px",
                                                cursor: "pointer"
                                            }}
                                        >
                                            View Evidence Photo
                                        </button>
                                    </div>
                                )}

                                {claim.verification_question && (
                                    <div style={{
                                        background: "#fff8e7",
                                        padding: "12px",
                                        borderRadius: "8px",
                                        marginBottom: "13px"
                                    }}>
                                        <strong style={{ fontSize: "13px" }}>
                                            Your Verification Question
                                        </strong>

                                        <p style={{
                                            fontSize: "13px",
                                            marginTop: "7px"
                                        }}>
                                            {claim.verification_question}
                                        </p>

                                        <strong style={{
                                            fontSize: "13px",
                                            display: "block",
                                            marginTop: "12px"
                                        }}>
                                            Claimant's Answer
                                        </strong>

                                        <p style={{
                                            fontSize: "13px",
                                            marginTop: "7px",
                                            color: "#526174"
                                        }}>
                                            {claim.verification_answer ||
                                                "Waiting for claimant's answer."}
                                        </p>
                                    </div>
                                )}

                                {isPending && (
                                    <>
                                        <label style={{
                                            display: "block",
                                            fontSize: "13px",
                                            fontWeight: "600",
                                            marginBottom: "7px"
                                        }}>
                                            Ask an ownership verification question
                                        </label>

                                        <textarea
                                            value={questions[claim.claim_id] ?? ""}
                                            onChange={e =>
                                                setQuestions(previous => ({
                                                    ...previous,
                                                    [claim.claim_id]: e.target.value
                                                }))
                                            }
                                            placeholder="Example: Can you describe a unique mark on the item?"
                                            rows="3"
                                            style={{
                                                width: "100%",
                                                padding: "10px",
                                                border: "1px solid #d7deea",
                                                borderRadius: "7px",
                                                resize: "vertical",
                                                boxSizing: "border-box",
                                                marginBottom: "10px"
                                            }}
                                        />

                                        <label style={{
                                            display: "flex",
                                            alignItems: "center",
                                            gap: "9px",
                                            fontSize: "13px",
                                            marginBottom: "8px",
                                            cursor: "pointer"
                                        }}>
                                            <input
                                                type="checkbox"
                                                checked={evidenceRequests[claim.claim_id] || false}
                                                onChange={e =>
                                                    setEvidenceRequests(previous => ({
                                                        ...previous,
                                                        [claim.claim_id]: e.target.checked
                                                    }))
                                                }
                                            />
                                            Request photo evidence from claimant
                                        </label>

                                        <p style={{
                                            fontSize: "12px",
                                            color: "#718096",
                                            marginBottom: "12px"
                                        }}>
                                            The claimant will be asked to upload a photo
                                            showing unique features of the belonging.
                                        </p>

                                        <button
                                            onClick={() => sendQuestion(claim.claim_id)}
                                            disabled={updatingId !== null}
                                            style={{
                                                width: "100%",
                                                padding: "10px",
                                                background: "#2563eb",
                                                color: "white",
                                                border: "none",
                                                borderRadius: "7px",
                                                cursor: updatingId !== null
                                                    ? "not-allowed" : "pointer",
                                                marginBottom: "12px",
                                                opacity: updatingId !== null ? 0.6 : 1
                                            }}
                                        >
                                            {updatingId === claim.claim_id
                                                ? "Sending..."
                                                : "Send Verification Question"}
                                        </button>

                                        {(isMissingAnswer || isMissingEvidence) && (
                                            <p style={{
                                                fontSize: "12px",
                                                color: "#b45309",
                                                marginBottom: "12px"
                                            }}>
                                                {isMissingAnswer
                                                    ? "Waiting for the claimant's answer. "
                                                    : ""}
                                                {isMissingEvidence
                                                    ? "Waiting for the requested photo evidence."
                                                    : ""}
                                            </p>
                                        )}

                                        <div style={{
                                            display: "flex",
                                            gap: "10px",
                                            marginBottom: "12px"
                                        }}>
                                            <button
                                                onClick={() =>
                                                    verifyClaim(claim.claim_id, "Verified")
                                                }
                                                disabled={
                                                    updatingId !== null ||
                                                    !canVerify ||
                                                    claim.verification_status === "Verified"
                                                }
                                                style={{
                                                    flex: 1,
                                                    padding: "10px",
                                                    background: "#16845b",
                                                    color: "white",
                                                    border: "none",
                                                    borderRadius: "7px",
                                                    cursor:
                                                        updatingId !== null || !canVerify
                                                            ? "not-allowed" : "pointer",
                                                    opacity: !canVerify ? 0.55 : 1
                                                }}
                                            >
                                                {updatingId === claim.claim_id
                                                    ? "Updating..."
                                                    : "Verify"}
                                            </button>

                                            <button
                                                onClick={() =>
                                                    verifyClaim(claim.claim_id, "Failed")
                                                }
                                                disabled={updatingId !== null}
                                                style={{
                                                    flex: 1,
                                                    padding: "10px",
                                                    background: "#dc513b",
                                                    color: "white",
                                                    border: "none",
                                                    borderRadius: "7px",
                                                    cursor: updatingId !== null
                                                        ? "not-allowed" : "pointer"
                                                }}
                                            >
                                                Fail Verification
                                            </button>
                                        </div>

                                        <button
                                            onClick={() =>
                                                updateClaimStatus(claim.claim_id, "Accepted")
                                            }
                                            disabled={
                                                updatingId !== null ||
                                                claim.verification_status !== "Verified"
                                            }
                                            style={{
                                                width: "100%",
                                                padding: "10px",
                                                background:
                                                    claim.verification_status === "Verified"
                                                        ? "#16845b" : "#a0aec0",
                                                color: "white",
                                                border: "none",
                                                borderRadius: "7px",
                                                cursor:
                                                    claim.verification_status === "Verified" &&
                                                    updatingId === null
                                                        ? "pointer" : "not-allowed",
                                                marginBottom: "10px"
                                            }}
                                        >
                                            Accept Claim
                                        </button>

                                        <button
                                            onClick={() =>
                                                updateClaimStatus(claim.claim_id, "Rejected")
                                            }
                                            disabled={updatingId !== null}
                                            style={{
                                                width: "100%",
                                                padding: "10px",
                                                background: "#dc513b",
                                                color: "white",
                                                border: "none",
                                                borderRadius: "7px",
                                                cursor: updatingId !== null
                                                    ? "not-allowed" : "pointer"
                                            }}
                                        >
                                            Reject Claim
                                        </button>
                                    </>
                                )}

                                {!isPending && (
                                    <p style={{
                                        color: "#718096",
                                        fontSize: "13px",
                                        marginTop: "12px"
                                    }}>
                                        This claim has already been reviewed.
                                        Final status: {claim.status}.
                                    </p>
                                )}

                                <p style={{
                                    fontSize: "12px",
                                    color: "#718096",
                                    marginTop: "15px"
                                }}>
                                    Claim ID: #{claim.claim_id}
                                </p>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

export default MyClaims;
