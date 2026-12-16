import { useCallback, useEffect, useState } from "react";
import "../styles/admin.css";
import { makeRequest } from "../util/backend";
import { useAuthContext } from "../util/auth";
import { useNavigate } from "react-router-dom";
import { IProject } from "../util/types";
import Button from "../components/Button";

function AdminDashboard() {
  const [unapproved, setUnapproved] = useState<IProject[]>([]);
  const [approved, setApproved] = useState<IProject[]>([]);
  const [errMessage, setErrMessage] = useState<string>("");
  const [successMessage, setSuccessMessage] = useState<string>("");

  const auth = useAuthContext();
  const navigate = useNavigate();

  const updateUnapprovedProjects = useCallback(() => {
    makeRequest("project/unapproved", "get", null, auth.jwt)
      .then((data) => {
        if (data.is_ok) {
          setUnapproved(data.response);
        } else {
          console.error("Failed to fetch unapproved projects");
        }
      })
      .catch((error) => {
        console.error("Error fetching unapproved projects:", error);
      });
  }, [auth.jwt]);

  const updateApprovedProjects = useCallback(() => {
    makeRequest("project", "get", null, auth.jwt)
      .then((data) => {
        if (data.is_ok) {
          setApproved(data.response);
        } else {
          console.error("Failed to fetch approved projects");
        }
      })
      .catch((error) => {
        console.error("Error fetching approved projects:", error);
      });
  }, [auth.jwt]);

  const approveProject = async (projectId: number) => {
    const res = await makeRequest(
      `project/${projectId}/approve`,
      "post",
      null,
      auth.jwt,
    );
    if (res.is_ok) {
      updateUnapprovedProjects();
      updateApprovedProjects();
      setSuccessMessage("Project approved successfully.");
      setTimeout(() => setSuccessMessage(""), 3000);
    } else {
      console.error("Failed to approve project", res.response.message);
      setErrMessage(res.response.message);
    }
  };

  const withdrawApproval = async (projectId: number) => {
    const res = await makeRequest(
      `project/${projectId}/unapprove`,
      "post",
      null,
      auth.jwt,
    );
    if (res.is_ok) {
      updateUnapprovedProjects();
      updateApprovedProjects();
      setSuccessMessage("Project approval withdrawn successfully.");
      setTimeout(() => setSuccessMessage(""), 3000);
    } else {
      console.error(
        "Failed to withdraw project approval",
        res.response.message,
      );
      setErrMessage(res.response.message);
    }
  };

  useEffect(() => {
    if (!auth.isAuthenticated) {
      navigate("/");
      return;
    }

    updateUnapprovedProjects();
    updateApprovedProjects();
  }, [
    auth.isAuthenticated,
    navigate,
    updateApprovedProjects,
    updateUnapprovedProjects,
  ]);

  const renderProjects = (projects: IProject[], isApproved: boolean) =>
    projects.map((project) => (
      <div key={project.id} className="project-card">
        <div className="info">
          <h2>{project.name}</h2>
          <p>{project.description}</p>
          <p>
            <strong>Mentor:</strong> {project.mentor.name} (
            <a
              className="mentor-link"
              href={"https://github.com/" + project.mentor.username}
              target="_blank"
              rel="noreferrer"
            >
              @{project.mentor.username}
            </a>
            )
          </p>
          <p>
            <strong>Communication Channel:</strong>{" "}
            <a href={project.comm_channel} target="_blank" rel="noreferrer">
              {project.comm_channel}
            </a>
          </p>
        </div>
        <div className="actions">
          <a href={project.repo_link} target="_blank" rel="noreferrer">
            <Button className="blue">View Repo</Button>
          </a>
          {isApproved ? (
            <Button
              className="red"
              onClick={() => withdrawApproval(project.id)}
            >
              Withdraw Approval
            </Button>
          ) : (
            <Button
              className="green"
              onClick={() => approveProject(project.id)}
            >
              Approve
            </Button>
          )}
        </div>
      </div>
    ));

  return (
    <div className="admin">
      <h1>Admin Dashboard</h1>
      <p className="subtitle">
        Review project registrations and manage approvals.
      </p>

      {errMessage && <p className="error-message">{errMessage}</p>}
      {successMessage && <p className="success-message">{successMessage}</p>}

      <div className="project-list">
        <h2>Unapproved Projects</h2>
        {unapproved.length === 0 ? (
          <p>No unapproved projects.</p>
        ) : (
          renderProjects(unapproved, false)
        )}
      </div>

      <div className="project-list">
        <h2>Approved Projects</h2>
        {approved.length === 0 ? (
          <p>No approved projects.</p>
        ) : (
          renderProjects(approved, true)
        )}
      </div>
    </div>
  );
}

export default AdminDashboard;
