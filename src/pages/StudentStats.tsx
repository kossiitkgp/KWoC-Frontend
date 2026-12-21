import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import LinesChanged from "../components/LinesChanged";
import "../styles/students.css";
import { makeRequest } from "../util/backend";
import { IStudentStats } from "../util/types";

function StudentStats() {
  const { username } = useParams<{ username: string }>();
  const [student, setStudent] = useState<IStudentStats | null>(null);
  const [status, setStatus] = useState<
    "loading" | "fetched" | "failed" | "not-found"
  >("loading");

  useEffect(() => {
    const controller = new AbortController();

    setStatus("loading");
    setStudent(null);

    async function fetchStudent() {
      try {
        const result = await makeRequest("stats/students", "get", null, null, {
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        if (result.is_ok) {
          const match = result.response.find(
            (entry) => entry.username.toLowerCase() === username?.toLowerCase(),
          );
          setStudent(match ?? null);
          setStatus(match ? "fetched" : "not-found");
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

    fetchStudent();

    return () => {
      controller.abort();
    };
  }, [username]);

  return (
    <div className="student-stats-page">
      <Link className="student-back-link" to="/students">
        Back to all students
      </Link>

      {status === "loading" && <p role="status">Loading student stats...</p>}
      {status === "failed" && (
        <div className="error-message">
          <p>Failed to load student stats. Please try again later.</p>
        </div>
      )}
      {status === "not-found" && (
        <div className="error-message">
          <h1>Student not found</h1>
          <p>No public stats are available for @{username}.</p>
        </div>
      )}

      {status === "fetched" && student && (
        <article>
          <header>
            <p className="student-eyebrow">KWoC contributor</p>
            <h1>{student.name}</h1>
            <a
              href={`https://github.com/${encodeURIComponent(student.username)}`}
              target="_blank"
              rel="noreferrer"
            >
              @{student.username}
            </a>
          </header>

          <dl className="student-detail-stats">
            <div>
              <dt>Pull requests</dt>
              <dd>{student.pull_count.toLocaleString()}</dd>
            </div>
            <div>
              <dt>Commits</dt>
              <dd>{student.commit_count.toLocaleString()}</dd>
            </div>
            <div>
              <dt>Lines changed</dt>
              <dd>
                <LinesChanged
                  lines_added={student.lines_added}
                  lines_removed={student.lines_removed}
                />
              </dd>
            </div>
          </dl>
        </article>
      )}
    </div>
  );
}

export default StudentStats;
