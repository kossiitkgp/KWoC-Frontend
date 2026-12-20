import { useEffect, useRef, useState } from "react";
import { makeRequest } from "../util/backend";
import { IEndpointTypes } from "../util/types";
import { useAuthContext } from "../util/auth";
import { useNavigate } from "react-router-dom";
import "../styles/student-dashboard.css";
import UserCard from "../components/Dashboard/UserCard";
import { HiOutlineDocumentReport } from "react-icons/hi";
import {
  FiArrowUpRight,
  FiBookOpen,
  FiFolder,
  FiMessageSquare,
  FiShare2,
} from "react-icons/fi";
import {
  BLOG_FORMID,
  DISCORD_INVITE,
  END_EVALS_ENDED,
  MID_EVALS_ENDED,
  REPORT_SUBMISSION_OPEN,
  STUDENT_MANUAL_DARK,
  STUDENT_MANUAL_LIGHT,
} from "../util/constants";
import { useTheme } from "../components/ThemeContext";
import LinesChanged from "../components/LinesChanged";
import StudentResources from "../data/studentResources.json";
import { IoDocument } from "react-icons/io5";
import Button from "../components/Button";
import { getLanguage, Language } from "../util/languages";
import { getPRDetails } from "../util/pull-request";
import {
  buildShareText,
  KWOC_URL,
  SHARE_HASHTAGS,
  ShareStats,
} from "../util/share";
import { canvasToBlob, drawShareImage } from "../util/shareImage";

type StudentDashData = IEndpointTypes["student/dashboard"]["response"];

function StudentDashboard(): JSX.Element {
  const [data, setData] = useState<StudentDashData | null>(null);
  const [status, setStatus] = useState<"loading" | "fetched" | "failed">(
    "loading",
  );
  const [copied, setCopied] = useState(false);
  const copyResetTimer = useRef<number | undefined>(undefined);
  const auth = useAuthContext();
  const { theme } = useTheme();
  const navigate = useNavigate();

  // Clear the "Copied!" timer if the page unmounts before it fires.
  useEffect(() => {
    return () => window.clearTimeout(copyResetTimer.current);
  }, []);

  const shareStats: ShareStats | null = data
    ? {
        pull_count: data.pull_count,
        commit_count: data.commit_count,
        project_names: data.projects_worked.map((project) => project.name),
      }
    : null;

  const shareText = shareStats ? buildShareText(shareStats) : "";

  // Touch devices that support the Web Share API get the native share sheet.
  // Other devices keep the X and LinkedIn buttons.
  const canUseNativeShare =
    typeof navigator !== "undefined" &&
    typeof navigator.share === "function" &&
    window.matchMedia("(pointer: coarse)").matches;

  const handleShareStats = (platform: "x" | "linkedin"): void => {
    if (!shareStats) return;

    const url = encodeURIComponent(KWOC_URL);

    const shareUrls = {
      x: `https://x.com/intent/post?text=${encodeURIComponent(shareText)}&url=${url}&hashtags=${SHARE_HASHTAGS}`,
      // LinkedIn only accepts a URL; the preview comes from the site's Open Graph tags.
      linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${url}`,
    };

    window.open(shareUrls[platform], "_blank", "noopener,noreferrer");
  };

  const handleNativeShare = async (): Promise<void> => {
    if (!shareStats) return;

    try {
      await navigator.share({
        title: "My KWoC contributions",
        text: shareText,
        url: KWOC_URL,
      });
    } catch (error) {
      // Closing the share sheet throws AbortError. That isn't a failure.
      if (error instanceof DOMException && error.name === "AbortError") return;
      console.error("Native share failed:", error);
    }
  };

  const handleCopy = async (): Promise<void> => {
    if (!shareStats) return;

    try {
      await navigator.clipboard.writeText(`${shareText} ${KWOC_URL}`);
      setCopied(true);
      copyResetTimer.current = window.setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error("Could not copy share text:", error);
    }
  };

  const handleDownloadImage = async (): Promise<void> => {
    if (!data || !shareStats) return;

    try {
      const canvas = await drawShareImage({
        ...shareStats,
        name: data.name,
        username: data.username,
      });
      const blob = await canvasToBlob(canvas);
      const objectUrl = URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = `kwoc-${data.username}.png`;
      link.click();

      setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    } catch (error) {
      console.error("Could not create share image:", error);
    }
  };

  useEffect(() => {
    async function fetchData() {
      if (
        !auth.isAuthenticated ||
        auth.userData.type !== "student" ||
        !auth.isRegistered
      ) {
        navigate("/");
        return;
      }
      try {
        const response = await makeRequest(
          "student/dashboard",
          "get",
          null,
          auth.jwt,
        );
        if (response.is_ok) {
          setData(response.response);
          setStatus("fetched");
        } else {
          console.error(
            "Error fetching student dashboard data:",
            response.response,
          );
          setStatus("failed");
        }
      } catch (error) {
        console.error("Error fetching student dashboard data:", error);
        setStatus("failed");
      }
    }

    fetchData();
  }, [auth, navigate]);

  const languagesUsed = [
    ...new Set(
      data?.languages_used
        .map(getLanguage)
        .filter(Boolean)
        .map((l) => l?.extensions?.[0]) ?? [],
    ),
  ];

  const otherLinks = [
    {
      title: "Projects",
      icon: <FiFolder size={22} />,
      description:
        "Discover exciting projects that you can contribute to and collaborate on. Each project is an opportunity to apply your skills, learn new technologies, and make a real impact.",
      buttonLabel: "View Projects",
      to: "/projects",
    },
    {
      title: "Student's Manual",
      icon: <FiBookOpen size={22} />,
      description:
        "Download the KWoC Student's Manual for comprehensive information about the program's structure, guidelines and expectations.",
      buttonLabel: "Student's Manual",
      to: theme === "day" ? STUDENT_MANUAL_LIGHT : STUDENT_MANUAL_DARK,
    },
    {
      title: "Stay Connected",
      icon: <FiMessageSquare size={22} />,
      description:
        "Connect with fellow participants, mentors and organisers. Join our discord server to engage in discussions, seek help, and stay updated on the latest program announcements.",
      buttonLabel: "Discord",
      to: DISCORD_INVITE,
    },
  ];

  return (
    <div className="student-dash dashboard">
      {data ? (
        <>
          <UserCard username={data.username} name={data.name} auth={auth} />

          <div className="stats">
            <div className="stat-card">
              <h3>Total PRs</h3>
              <p>{data.pull_count.toLocaleString()}</p>
            </div>
            <div className="stat-card">
              <h3>Total Commits</h3>
              <p>{data.commit_count.toLocaleString()}</p>
            </div>
            <div className="stat-card">
              <h3>Lines Changed</h3>
              <LinesChanged
                lines_added={data.lines_added}
                lines_removed={data.lines_removed}
              />
            </div>
            <div className="stat-card">
              <h3>Languages Used</h3>
              <div className="languages-used">
                {data.languages_used.length === 0
                  ? "None"
                  : languagesUsed
                      .map((l) => getLanguage(l!)!)
                      .map((lang: Language) => (
                        <div key={lang.extensions[0]} className="language">
                          <div
                            className="language-color"
                            style={{ backgroundColor: lang.color }}
                          />
                          {lang.name}
                        </div>
                      ))}
              </div>
            </div>
          </div>

          <div className="info">
            <div className="evaluation">
              <div className="eval">
                <div className="eval-header">
                  <HiOutlineDocumentReport />
                  <span>Mid Evaluation:</span>
                </div>
                <p className="eval-result">
                  {data?.passed_mid_evals ? (
                    <span className="passed">Passed</span>
                  ) : MID_EVALS_ENDED ? (
                    <span className="failed">Failed</span>
                  ) : (
                    <span className="pending">Pending</span>
                  )}
                </p>
              </div>

              <div className="eval">
                <div className="eval-header">
                  <HiOutlineDocumentReport />
                  <span>End Evaluation:</span>
                </div>
                <p className="eval-result">
                  {data?.passed_end_evals ? (
                    <span className="passed">Passed</span>
                  ) : END_EVALS_ENDED ||
                    (!data?.passed_mid_evals && MID_EVALS_ENDED) ? (
                    <span className="failed">Failed</span>
                  ) : (
                    <span className="pending">Pending</span>
                  )}
                </p>
              </div>
            </div>

            <div className="details">
              <h3>Projects Worked On</h3>
              {data.projects_worked.length === 0 ? (
                <p>None</p>
              ) : (
                <div className="projects-worked">
                  {data.projects_worked.map((project) => (
                    <a
                      key={project.repo_link}
                      href={project.repo_link}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {project.name}
                    </a>
                  ))}
                </div>
              )}

              <h3>Merged Pull Requests</h3>
              <div className="pulls">
                {data.pull_count === 0 ? (
                  <p>None</p>
                ) : (
                  data.pulls.map((url) => {
                    const pr = getPRDetails(url);
                    return (
                      <a key={url} href={url} target="_blank" rel="noreferrer">
                        {pr.owner}/{pr.repo}#{pr.number}
                      </a>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {data.passed_end_evals && REPORT_SUBMISSION_OPEN && (
            <div className="report-submission">
              <h2>Submit Your Report</h2>
              <p>
                Congratulations on passing your end evaluations! You are now
                eligible to submit your final report. Please ensure that your
                report is submitted before the deadline.
              </p>
              <a
                href={`https://docs.google.com/forms/d/e/${BLOG_FORMID}/viewform`}
                target="_blank"
                rel="noreferrer"
                className="green"
              >
                Submit Report
              </a>
            </div>
          )}

          <h2>Resources</h2>
          <div className="student-resources-grid">
            {StudentResources.map((resource) => (
              <a
                href={resource.url}
                key={resource.message}
                target="_blank"
                rel="noreferrer"
                className="student-resource-box"
              >
                <span className="resource-link-content">
                  {resource.avatar ? (
                    <img
                      src={resource.avatar}
                      alt={resource.message}
                      className={
                        resource.noAvatarRounding ? "unrounded" : undefined
                      }
                    />
                  ) : (
                    <IoDocument className="icon" size="28px" />
                  )}
                  <span>{resource.message}</span>
                </span>
                <FiArrowUpRight
                  className="resource-link-arrow"
                  aria-hidden="true"
                />
              </a>
            ))}
          </div>

          <h2>Other Links</h2>
          <div className="links">
            {otherLinks.map((link, index) => (
              <div className="link-card" key={link.title}>
                <div className="card-top">
                  <span className="card-icon" aria-hidden="true">
                    {link.icon}
                  </span>
                  <span className="card-num" aria-hidden="true">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </div>
                <h3>{link.title}</h3>
                <p>{link.description}</p>
                <div className="card-actions">
                  <Button to={link.to} className="blue">
                    {link.buttonLabel}
                  </Button>
                </div>
                <div className="card-line" aria-hidden="true" />
              </div>
            ))}

            {data.passed_end_evals && (
              <div className="link-card">
                <div className="card-top">
                  <span className="card-icon" aria-hidden="true">
                    <FiShare2 size={22} />
                  </span>
                  <span className="card-num" aria-hidden="true">
                    {String(otherLinks.length + 1).padStart(2, "0")}
                  </span>
                </div>
                <h3>Share Your Journey</h3>
                <p>
                  Inspire others by sharing your open source contributions on
                  social media. Help spread the word about KWoC!
                </p>
                <div
                  className="card-actions"
                  style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}
                >
                  {canUseNativeShare ? (
                    <Button
                      className="blue"
                      ariaLabel="Share your KWoC contributions"
                      onClick={handleNativeShare}
                    >
                      Share
                    </Button>
                  ) : (
                    <>
                      <Button
                        className="blue"
                        ariaLabel="Share on X (opens in a new tab)"
                        onClick={() => handleShareStats("x")}
                      >
                        Share on X
                      </Button>
                      <Button
                        className="blue"
                        ariaLabel="Share on LinkedIn (opens in a new tab)"
                        onClick={() => handleShareStats("linkedin")}
                      >
                        Share on LinkedIn
                      </Button>
                    </>
                  )}
                  <Button className="blue" onClick={handleCopy}>
                    {copied ? "Copied!" : "Copy Text"}
                  </Button>
                  <Button
                    className="blue"
                    ariaLabel="Download your KWoC stats as an image"
                    onClick={handleDownloadImage}
                  >
                    Download Image
                  </Button>
                </div>
                <div className="card-line" aria-hidden="true" />
              </div>
            )}
          </div>
        </>
      ) : status === "loading" ? (
        <p>Loading your dashboard...</p>
      ) : (
        <div className="error-message">
          <h2>Something went wrong.</h2>
          <p>Please try again later.</p>
        </div>
      )}
    </div>
  );
}

export default StudentDashboard;
