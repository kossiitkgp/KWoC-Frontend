import { useEffect, useMemo, useState } from "react";
import "../styles/projects.css";
import { IProject } from "../util/types";
import { makeRequest } from "../util/backend";
import { FaSearch, FaTimes, FaUsers } from "react-icons/fa";
import Button from "../components/Button";

const PROJECTS_STARTED = import.meta.env.VITE_PROJECTS_STARTED === "true";
const VISIBLE_PROJECT_TAGS = 4;

function getVisibleTags(
  tags: string[],
  selectedTag: string,
  isExpanded: boolean,
): string[] {
  if (isExpanded || tags.length <= VISIBLE_PROJECT_TAGS) {
    return tags;
  }

  if (selectedTag !== "All") {
    const matchedIndex = tags.findIndex(
      (tag) => tag.trim().toLowerCase() === selectedTag.toLowerCase(),
    );
    if (matchedIndex >= VISIBLE_PROJECT_TAGS) {
      return [...tags.slice(0, VISIBLE_PROJECT_TAGS - 1), tags[matchedIndex]];
    }
  }

  return tags.slice(0, VISIBLE_PROJECT_TAGS);
}

function ProjectTags({
  tags,
  selectedTag,
  isExpanded,
  onToggle,
}: {
  tags: string[];
  selectedTag: string;
  isExpanded: boolean;
  onToggle: () => void;
}) {
  const visibleTags = getVisibleTags(tags, selectedTag, isExpanded);
  const hiddenCount = tags.length - visibleTags.length;

  return (
    <div className="tags">
      {visibleTags.map((tag, index) => (
        <span key={`${tag}-${index}`} className="tag" title={tag}>
          {tag}
        </span>
      ))}
      {tags.length > VISIBLE_PROJECT_TAGS && (
        <button
          type="button"
          className="tag tag-toggle"
          aria-expanded={isExpanded}
          onClick={onToggle}
        >
          {isExpanded ? "Show less" : `+${hiddenCount} more`}
        </button>
      )}
    </div>
  );
}

function Projects() {
  const [projects, setProjects] = useState<IProject[]>([]);
  const [status, setStatus] = useState<"loading" | "fetched" | "failed">(
    "loading",
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTag, setSelectedTag] = useState<string>("All");
  const [expandedProjectIds, setExpandedProjectIds] = useState<Set<number>>(
    () => new Set(),
  );

  const toggleExpandedTags = (projectId: number) => {
    setExpandedProjectIds((prev) => {
      const next = new Set(prev);
      if (next.has(projectId)) {
        next.delete(projectId);
      } else {
        next.add(projectId);
      }
      return next;
    });
  };

  useEffect(() => {
    async function fetchProjects() {
      try {
        const response = await makeRequest("project", "get");
        if (response.is_ok) {
          setProjects(response.response);
          setStatus("fetched");
        } else {
          console.error("Error fetching projects:", response.response);
          setStatus("failed");
        }
      } catch (error) {
        console.error("Error fetching projects:", error);
        setStatus("failed");
      }
    }

    if (PROJECTS_STARTED) {
      fetchProjects();
    } else {
      setStatus("fetched");
    }
  }, []);

  const availableTags = useMemo(() => {
    const tagSet = new Set<string>();
    projects.forEach((project) => {
      project.tags.forEach((tag) => {
        const trimmed = tag.trim();
        if (trimmed) {
          tagSet.add(trimmed);
        }
      });
    });
    return Array.from(tagSet).sort((a, b) =>
      a.toLowerCase().localeCompare(b.toLowerCase()),
    );
  }, [projects]);

  const filteredProjects = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return projects.filter((project) => {
      const matchesTag =
        selectedTag === "All" ||
        project.tags.some(
          (tag) => tag.trim().toLowerCase() === selectedTag.toLowerCase(),
        );

      if (!matchesTag) {
        return false;
      }

      if (!query) {
        return true;
      }

      const nameMatch = project.name.toLowerCase().includes(query);
      const descMatch = project.description.toLowerCase().includes(query);
      const mentorMatch = project.mentor.username.toLowerCase().includes(query);
      const coMentorMatch = project.secondary_mentor?.username
        ?.toLowerCase()
        .includes(query);

      return nameMatch || descMatch || mentorMatch || Boolean(coMentorMatch);
    });
  }, [projects, searchQuery, selectedTag]);

  const handleResetFilters = () => {
    setSearchQuery("");
    setSelectedTag("All");
  };

  return (
    <div className="projects-page">
      <h1>Projects</h1>

      {PROJECTS_STARTED ? (
        <>
          {status === "loading" && <p>Loading projects...</p>}
          {status === "failed" && (
            <div className="error-message">
              <p>Failed to load projects. Please try again later.</p>
            </div>
          )}
          {status === "fetched" && projects.length === 0 && (
            <p>No projects available at the moment.</p>
          )}
          {status === "fetched" && projects.length > 0 && (
            <>
              <div className="projects-controls">
                <div className="search-bar">
                  <FaSearch className="search-icon" aria-hidden="true" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by project name, description, or mentor..."
                    aria-label="Search projects"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      className="clear-search"
                      onClick={() => setSearchQuery("")}
                      aria-label="Clear search"
                    >
                      <FaTimes />
                    </button>
                  )}
                </div>

                {availableTags.length > 0 && (
                  <div
                    className="tag-filters"
                    role="group"
                    aria-label="Filter projects by tag"
                  >
                    <button
                      type="button"
                      className={`tag-filter-chip ${selectedTag === "All" ? "active" : ""}`}
                      onClick={() => setSelectedTag("All")}
                    >
                      All
                    </button>
                    {availableTags.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        className={`tag-filter-chip ${selectedTag === tag ? "active" : ""}`}
                        onClick={() =>
                          setSelectedTag((prev) => (prev === tag ? "All" : tag))
                        }
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {filteredProjects.length === 0 ? (
                <div className="empty-filter-state">
                  <p>No projects match your current search or tag filter.</p>
                  <Button className="blue" onClick={handleResetFilters}>
                    Reset Filters
                  </Button>
                </div>
              ) : (
                <div className="projects-list">
                  {filteredProjects.map((project) => (
                    <div key={project.id} className="project-item">
                      <h2>{project.name}</h2>
                      <p className="description">{project.description}</p>
                      <div className="mentors">
                        <div className="mentor">
                          <FaUsers className="icon" />
                          <div className="label">Mentor:</div>
                          <a
                            href={
                              "https://github.com/" + project.mentor.username
                            }
                            target="_blank"
                            rel="noreferrer"
                            className="name"
                          >
                            @{project.mentor.username}
                          </a>
                        </div>

                        <div className="mentor">
                          <FaUsers className="icon" />
                          <div className="label">Co-Mentor:</div>
                          {project.secondary_mentor.username ? (
                            <a
                              href={
                                "https://github.com/" +
                                project.secondary_mentor.username
                              }
                              target="_blank"
                              rel="noreferrer"
                              className="name"
                            >
                              @{project.secondary_mentor.username}
                            </a>
                          ) : (
                            "None"
                          )}
                        </div>
                      </div>

                      <ProjectTags
                        tags={project.tags}
                        selectedTag={selectedTag}
                        isExpanded={expandedProjectIds.has(project.id)}
                        onToggle={() => toggleExpandedTags(project.id)}
                      />

                      <div className="actions">
                        <a
                          href={project.repo_link}
                          target="_blank"
                          rel="noreferrer"
                        >
                          <Button className="blue">View Repo</Button>
                        </a>
                        <a
                          href={project.comm_channel}
                          target="_blank"
                          rel="noreferrer"
                        >
                          <Button className="green">
                            Communication Channel
                          </Button>
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </>
      ) : (
        <p className="stay-tuned">Stay Tuned!</p>
      )}
    </div>
  );
}

export default Projects;
