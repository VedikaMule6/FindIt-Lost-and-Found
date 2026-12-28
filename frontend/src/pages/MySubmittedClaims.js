
import React, { useEffect, useState } from "react";

function MySubmittedClaims({ user }) {
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [answers, setAnswers] = useState({});
  const [evidenceFiles, setEvidenceFiles] = useState({});
  const [evidencePreviews, setEvidencePreviews] = useState({});

  const [submittingId, setSubmittingId] = useState(null);
  const [uploadingId, setUploadingId] = useState(null);
  const [feedback, setFeedback] = useState({});

  useEffect(() => {
    fetchClaims();
    
    return () => {
      Object.values(evidencePreviews).forEach((url) => {
        URL.revokeObjectURL(url);
      });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.user_id]);

  const fetchClaims = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `http://localhost:5000/api/claims/claimant/${user.user_id}`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch claims");
      }

      setClaims(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const showFeedback = (claimId, message, type = "success") => {
    setFeedback((prev) => ({
      ...prev,
      [claimId]: { message, type },
    }));
  };

  const handleAnswerChange = (claimId, value) => {
    setAnswers((prev) => ({
      ...prev,
      [claimId]: value,
    }));
  };

  const handleEvidenceChange = (claimId, file) => {
    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      showFeedback(
        claimId,
        "Only JPG, PNG and WEBP images are allowed.",
        "error"
      );
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      showFeedback(claimId, "Image size must be less than 5 MB.", "error");
      return;
    }

    if (evidencePreviews[claimId]) {
      URL.revokeObjectURL(evidencePreviews[claimId]);
    }

    const previewUrl = URL.createObjectURL(file);

    setEvidenceFiles((prev) => ({
      ...prev,
      [claimId]: file,
    }));

    setEvidencePreviews((prev) => ({
      ...prev,
      [claimId]: previewUrl,
    }));

    setFeedback((prev) => ({
      ...prev,
      [claimId]: null,
    }));
  };

  const clearEvidenceSelection = (claimId) => {
    if (evidencePreviews[claimId]) {
      URL.revokeObjectURL(evidencePreviews[claimId]);
    }

    setEvidenceFiles((prev) => ({
      ...prev,
      [claimId]: null,
    }));

    setEvidencePreviews((prev) => ({
      ...prev,
      [claimId]: null,
    }));
  };

  // Submit verification answer independently
  const submitAnswer = async (claimId) => {
    const answer = answers[claimId]?.trim();

    if (!answer) {
      showFeedback(claimId, "Please enter your answer.", "error");
      return;
    }

    try {
      setSubmittingId(claimId);

      const formData = new FormData();
      formData.append("claimant_id", user.user_id);
      formData.append("answer", answer);

      const response = await fetch(
        `http://localhost:5000/api/claims/${claimId}/verification-answer`,
        {
          method: "PUT",
          body: formData,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to submit answer");
      }

      setAnswers((prev) => ({
        ...prev,
        [claimId]: "",
      }));

      showFeedback(claimId, "Verification answer submitted successfully.");

      await fetchClaims();
    } catch (err) {
      showFeedback(
        claimId,
        err.message || "Failed to submit answer.",
        "error"
      );
    } finally {
      setSubmittingId(null);
    }
  };

  // Upload photo evidence independently of the answer
  const uploadEvidence = async (claimId) => {
    const file = evidenceFiles[claimId];

    if (!file) {
      showFeedback(claimId, "Please select a photo first.", "error");
      return;
    }

    try {
      setUploadingId(claimId);

      const formData = new FormData();
      formData.append("claimant_id", user.user_id);
      formData.append("evidence", file);

      const response = await fetch(
        `http://localhost:5000/api/claims/${claimId}/evidence-upload`,
        {
          method: "PUT",
          body: formData,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to upload evidence");
      }

      clearEvidenceSelection(claimId);

      showFeedback(claimId, "Photo evidence uploaded successfully.");

      await fetchClaims();
    } catch (err) {
      showFeedback(
        claimId,
        err.message || "Failed to upload photo evidence.",
        "error"
      );
    } finally {
      setUploadingId(null);
    }
  };

  // View uploaded private evidence
  const viewEvidence = (claimId) => {
    window.open(
      `http://localhost:5000/api/claims/${claimId}/evidence?user_id=${user.user_id}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const getStatusClass = (status) => {
    switch (status) {
      case "Accepted":
        return "accepted";

      case "Rejected":
        return "rejected";

      default:
        return "pending";
    }
  };

  const getVerificationClass = (status) => {
    switch (status) {
      case "Verified":
        return "accepted";

      case "Failed":
        return "rejected";

      default:
        return "pending";
    }
  };

  if (loading) {
    return (
      <div className="claims-container">
        <h2>My Submitted Claims</h2>
        <p>Loading your claims...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="claims-container">
        <h2>My Submitted Claims</h2>
        <p className="error-message">{error}</p>
        <button onClick={fetchClaims}>Try Again</button>
      </div>
    );
  }

  return (
    <div className="claims-container">
      <h2>My Submitted Claims</h2>

      <p className="claims-subtitle">
        Track your claims and complete any ownership verification requested
        by the reporter.
      </p>

      {claims.length === 0 ? (
        <div className="empty-claims">
          <h3>No claims submitted yet</h3>
          <p>Your submitted claims will appear here.</p>
        </div>
      ) : (
        <div className="claims-list">
          {claims.map((claim) => {
            const isPending = claim.status === "Pending";
            const evidenceRequested =
              Number(claim.evidence_requested) === 1 ||
              claim.evidence_requested === true;

            const hasEvidence = Boolean(claim.evidence_filename);
            const hasQuestion = Boolean(
              claim.verification_question &&
              claim.verification_question.trim()
            );

            const hasAnswer = Boolean(
              claim.verification_answer &&
              claim.verification_answer.trim()
            );

            return (
              <div className="claim-card" key={claim.claim_id}>
                <div className="claim-header">
                  <h3>{claim.title || claim.item_title}</h3>

                  <span
                    className={`claim-status ${getStatusClass(
                      claim.status
                    )}`}
                  >
                    {claim.status}
                  </span>
                </div>

                <div className="claim-details">
                  <p>
                    <strong>Location:</strong>{" "}
                    {claim.location || "Not available"}
                  </p>

                  <p>
                    <strong>Reporter:</strong>{" "}
                    {claim.owner_name || "Not available"}
                  </p>

                  <p>
                    <strong>Your claim message:</strong>{" "}
                    {claim.message || "No message provided"}
                  </p>
                </div>

                <hr />

                <div className="verification-section">
                  <h4>Ownership Verification</h4>

                  <div className="verification-status">
                    <strong>Verification Status:</strong>{" "}
                    <span
                      className={`claim-status ${getVerificationClass(
                        claim.verification_status
                      )}`}
                    >
                      {claim.verification_status || "Pending"}
                    </span>
                  </div>

                  {hasQuestion ? (
                    <div className="verification-question">
                      <p>
                        <strong>Question from reporter:</strong>
                      </p>

                      <p>{claim.verification_question}</p>
                    </div>
                  ) : (
                    <p className="verification-info">
                      No verification question has been provided yet.
                    </p>
                  )}

                  {/* Display submitted answer */}
                  {hasAnswer && (
                    <div className="verification-answer">
                      <p>
                        <strong>Your submitted answer:</strong>
                      </p>

                      <p>{claim.verification_answer}</p>
                    </div>
                  )}

                  {/* Answer form */}
                  {hasQuestion && !hasAnswer && isPending && (
                    <div className="answer-section">
                      <label>
                        <strong>Enter your answer:</strong>
                      </label>

                      <textarea
                        value={answers[claim.claim_id] || ""}
                        onChange={(e) =>
                          handleAnswerChange(
                            claim.claim_id,
                            e.target.value
                          )
                        }
                        placeholder="Write your answer here..."
                        rows="3"
                      />

                      <button
                        className="submit-answer-btn"
                        onClick={() => submitAnswer(claim.claim_id)}
                        disabled={submittingId === claim.claim_id}
                      >
                        {submittingId === claim.claim_id
                          ? "Submitting..."
                          : "Submit Answer"}
                      </button>
                    </div>
                  )}

                  {/* Independent photo evidence upload */}
                  {evidenceRequested && isPending && (
                    <div className="evidence-section">
                      <h4>Photo Evidence Requested</h4>

                      <p>
                        The reporter has requested a photo to help verify
                        your ownership. Upload a clear photo showing the
                        item's unique features.
                      </p>

                      {hasEvidence && (
                        <div className="uploaded-evidence">
                          <p className="evidence-success">
                            Photo evidence uploaded successfully.
                          </p>

                          <button
                            className="view-evidence-btn"
                            onClick={() => viewEvidence(claim.claim_id)}
                          >
                            View Uploaded Photo
                          </button>
                        </div>
                      )}

                      <div className="evidence-upload-box">
                        <label>
                          <strong>
                            {hasEvidence
                              ? "Upload another photo (optional):"
                              : "Choose photo evidence:"}
                          </strong>
                        </label>

                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(e) =>
                            handleEvidenceChange(
                              claim.claim_id,
                              e.target.files[0]
                            )
                          }
                        />

                        {evidencePreviews[claim.claim_id] && (
                          <div className="evidence-preview">
                            <p>Photo Preview:</p>

                            <img
                              src={evidencePreviews[claim.claim_id]}
                              alt="Evidence preview"
                              className="evidence-preview-image"
                            />

                            <button
                              type="button"
                              className="remove-evidence-btn"
                              onClick={() =>
                                clearEvidenceSelection(claim.claim_id)
                              }
                            >
                              Remove Selected Photo
                            </button>
                          </div>
                        )}

                        <p className="evidence-note">
                          Accepted formats: JPG, PNG and WEBP. Maximum size:
                          5 MB.
                        </p>

                        <button
                          className="upload-evidence-btn"
                          onClick={() => uploadEvidence(claim.claim_id)}
                          disabled={
                            !evidenceFiles[claim.claim_id] ||
                            uploadingId === claim.claim_id
                          }
                        >
                          {uploadingId === claim.claim_id
                            ? "Uploading..."
                            : hasEvidence
                            ? "Upload New Photo"
                            : "Upload Photo Evidence"}
                        </button>
                      </div>
                    </div>
                  )}

                  {!evidenceRequested && isPending && (
                    <p className="verification-info">
                      The reporter has not requested photo evidence.
                    </p>
                  )}

                  {evidenceRequested && !isPending && hasEvidence && (
                    <div className="uploaded-evidence">
                      <p className="evidence-success">
                        Photo evidence was uploaded.
                      </p>

                      <button
                        className="view-evidence-btn"
                        onClick={() => viewEvidence(claim.claim_id)}
                      >
                        View Uploaded Photo
                      </button>
                    </div>
                  )}

                  {claim.verification_details && (
                    <div className="verification-details">
                      <strong>Reporter Feedback:</strong>
                      <p>{claim.verification_details}</p>
                    </div>
                  )}
                </div>

                {feedback[claim.claim_id] && (
                  <p
                    className={
                      feedback[claim.claim_id].type === "error"
                        ? "error-message"
                        : "success-message"
                    }
                  >
                    {feedback[claim.claim_id].message}
                  </p>
                )}

                <div className="claim-footer">
                  <span>
                    Claim ID: #{claim.claim_id}
                  </span>

                  <span>
                    Claim Status: {claim.status}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default MySubmittedClaims;
