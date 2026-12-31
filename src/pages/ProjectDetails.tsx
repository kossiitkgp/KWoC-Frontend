import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  FaArrowLeft,
  FaCheck,
  FaExternalLinkAlt,
  FaShareAlt,
  FaUsers,
} from "react-icons/fa";
import "../styles/projects.css";
import { IProject } from "../util/types";
import { makeRequest } from "../util/backend";
import Button from "../components/Button";

function ProjectDetails() {
  const { id } = useParams<{ id: string }>();
  const [project, setProject] = useState<IProject | null>(null);
  const [status, setStatus] = useState<
    "loading" | "fetched" | "not-found" | "failed"
  >("loading");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const projectId = Number(id);
    if (!id || !Number.isInteger(projectId) || projectId <= 0) {
      setStatus("not-found");
      return;
    }

    let isMounted = true;

    async function fetchProject() {
      try {
        const response = await makeRequest(`project/${projectId}`, "get");
        if (!isMounted) return;

        if (response.is_ok && response.response) {
          setProject(response.response);
          setStatus("fetched");
        } else if (response.status_code === 404) {
          setStatus("not-found");
        } else {
          console.error("Error fetching project:", response.response);
          setStatus("failed");
        }
      } catch (error) {
        if (!isMounted) return;
        console.error("Error fetching project:", error);
        setStatus("failed");
      }
    }

    fetchProject();

    return () => {
      isMounted = false;
    };
  }, [id]);

  const handleShare = async () => {
    const shareUrl = window.location.href;
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = shareUrl;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="projects-page project-details-page">
      <div className="project-details-nav">
        <Link to="/projects" className="back-link">
          <FaArrowLeft aria-hidden="true" />
          <span>Back to Projects</span>
        </Link>
      </div>

      {status === "loading" && (
        <p className="project-status-message">Loading project...</p>
      )}

      {status === "not-found" && (
        <div className="empty-filter-state">
          <p>Project not found.</p>
          <Link to="/projects">
            <Button className="blue">Browse All Projects</Button>
          </Link>
        </div>
      )}

      {status === "failed" && (
        <div className="empty-filter-state">
          <p>Failed to load project details. Please try again later.</p>
          <Link to="/projects">
            <Button className="blue">Back to Projects</Button>
          </Link>
        </div>
      )}

      {status === "fetched" && project && (
        <div className="project-details-card">
          <div className="project-details-header">
            <h1>{project.name}</h1>
            <button
              type="button"
              className={`share-btn ${copied ? "copied" : ""}`}
              onClick={handleShare}
              aria-label={`Copy share link for ${project.name}`}
            >
              {copied ? (
                <>
                  <FaCheck aria-hidden="true" />
                  <span>Link Copied!</span>
                </>
              ) : (
                <>
                  <FaShareAlt aria-hidden="true" />
                  <span>Share Project</span>
                </>
              )}
            </button>
          </div>

          <p className="project-details-description">{project.description}</p>

          <div className="project-details-section">
            <h2>Mentors</h2>
            <div className="mentors">
              <div className="mentor">
                <FaUsers className="icon" aria-hidden="true" />
                <div className="label">Mentor:</div>
                <a
                  href={`https://github.com/${project.mentor.username}`}
                  target="_blank"
                  rel="noreferrer"
                  className="name"
                >
                  {project.mentor.name
                    ? `${project.mentor.name} (@${project.mentor.username})`
                    : `@${project.mentor.username}`}
                </a>
              </div>

              <div className="mentor">
                <FaUsers className="icon" aria-hidden="true" />
                <div className="label">Co-Mentor:</div>
                {project.secondary_mentor?.username ? (
                  <a
                    href={`https://github.com/${project.secondary_mentor.username}`}
                    target="_blank"
                    rel="noreferrer"
                    className="name"
                  >
                    {project.secondary_mentor.name
                      ? `${project.secondary_mentor.name} (@${project.secondary_mentor.username})`
                      : `@${project.secondary_mentor.username}`}
                  </a>
                ) : (
                  <span>None</span>
                )}
              </div>
            </div>
          </div>

          {project.tags.length > 0 && (
            <div className="project-details-section">
              <h2>Tags</h2>
              <div className="tags">
                {project.tags.map((tag, index) => (
                  <span key={`${tag}-${index}`} className="tag" title={tag}>
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="project-details-actions">
            <a href={project.repo_link} target="_blank" rel="noreferrer">
              <Button className="blue">
                View Repo <FaExternalLinkAlt aria-hidden="true" />
              </Button>
            </a>
            <a href={project.comm_channel} target="_blank" rel="noreferrer">
              <Button className="green">
                Communication Channel <FaExternalLinkAlt aria-hidden="true" />
              </Button>
            </a>
            {project.readme_link && (
              <a href={project.readme_link} target="_blank" rel="noreferrer">
                <Button className="blue">
                  View README <FaExternalLinkAlt aria-hidden="true" />
                </Button>
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default ProjectDetails;