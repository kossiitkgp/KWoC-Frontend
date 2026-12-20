export const KWOC_URL = "https://kwoc.kossiitkgp.org";
export const SHARE_HASHTAGS = "KWoC,OpenSource,KOSS";


const MAX_MESSAGE_LENGTH = 220;
const MAX_PROJECTS_SHOWN = 3;
const GENERAL_MESSAGE =
  "I'm contributing to open source through KWoC! Join me! 🚀";

export interface ShareStats {
  pull_count: number;
  commit_count: number;
  project_names: string[];
}

function pluralize(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

function formatProjectNames(names: string[]): string {
  const shown = names.slice(0, MAX_PROJECTS_SHOWN);
  if (shown.length <= 1) return shown[0] ?? "";
  if (shown.length === 2) return `${shown[0]} and ${shown[1]}`;
  return `${shown.slice(0, -1).join(", ")} and ${shown[shown.length - 1]}`;
}

export function buildShareText(stats: ShareStats): string {
  const { pull_count, commit_count, project_names } = stats;

  if (pull_count === 0 && commit_count === 0) {
    return GENERAL_MESSAGE;
  }

  const prs = pluralize(pull_count, "merged PR");
  const commits = pluralize(commit_count, "commit");
  const summary = `${prs} and ${commits}. Join me in contributing! 🚀`;
  const projects = formatProjectNames(project_names);

  if (projects) {
    const withProjects = `I just contributed to ${projects} through KWoC! ${summary}`;
    if (withProjects.length <= MAX_MESSAGE_LENGTH) {
      return withProjects;
    }
  }

  return `I just contributed to open source through KWoC! ${summary}`;
}