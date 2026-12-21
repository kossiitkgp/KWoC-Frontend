import { useEffect, useMemo, useState } from "react";
import { FaSearch, FaTimes } from "react-icons/fa";
import { Link } from "react-router-dom";
import LinesChanged from "../components/LinesChanged";
import "../styles/students.css";
import { makeRequest } from "../util/backend";
import { IStudentStats } from "../util/types";

function Students() {
  const [students, setStudents] = useState<IStudentStats[]>([]);
  const [status, setStatus] = useState<"loading" | "fetched" | "failed">(
    "loading",
  );
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function fetchStudents() {
      try {
        const result = await makeRequest("stats/students", "get", null, null, {
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        if (result.is_ok) {
          setStudents(result.response);
          setStatus("fetched");
        } else {
          console.error("Error fetching student stats:", result.response);
          setStatus("failed");
        }
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error("Error fetching student stats:", error);
        setStatus("failed");
      }
    }

    fetchStudents();

    return () => {
      controller.abort();
    };
  }, []);

  const filteredStudents = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return [...students]
      .filter((student) => {
        if (!query) return true;
        return (
          student.name.toLowerCase().includes(query) ||
          student.username.toLowerCase().includes(query)
        );
      })
      .sort((a, b) => b.pull_count - a.pull_count);
  }, [searchQuery, students]);

  return (
    <div className="students-page">
      <h1>Student Stats</h1>

      {status === "loading" && <p role="status">Loading students...</p>}
      {status === "failed" && (
        <div className="error-message">
          <p>Failed to load student stats. Please try again later.</p>
        </div>
      )}

      {status === "fetched" && students.length === 0 && (
        <p>No student stats are available yet.</p>
      )}

      {status === "fetched" && students.length > 0 && (
        <>
          <div className="students-search search-bar">
            <FaSearch className="search-icon" aria-hidden="true" />
            <input
              type="text"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search by name or GitHub username..."
              aria-label="Search students"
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

          {filteredStudents.length === 0 ? (
            <p className="empty-filter-state">No students match your search.</p>
          ) : (
            <div className="students-list">
              {filteredStudents.map((student) => (
                <Link
                  className="student-card"
                  key={student.username}
                  to={`/students/${encodeURIComponent(student.username)}`}
                >
                  <div>
                    <h2>{student.name}</h2>
                    <p>@{student.username}</p>
                  </div>
                  <dl className="student-card-stats">
                    <div>
                      <dt>PRs</dt>
                      <dd>{student.pull_count.toLocaleString()}</dd>
                    </div>
                    <div>
                      <dt>Commits</dt>
                      <dd>{student.commit_count.toLocaleString()}</dd>
                    </div>
                    <div className="student-card-lines">
                      <dt>Lines changed</dt>
                      <dd>
                        <LinesChanged
                          lines_added={student.lines_added}
                          lines_removed={student.lines_removed}
                        />
                      </dd>
                    </div>
                  </dl>
                </Link>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default Students;
