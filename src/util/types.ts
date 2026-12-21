export type UserType = "mentor" | "student";

export interface IHTTPMessage {
  status_code: number;
  message: string;
}

export interface IOverallStats {
  total_commit_count: number;
  total_pull_count: number;
  total_lines_added: number;
  total_lines_removed: number;
  gen_time: number;
}

export interface IStudentStats {
  name: string;
  username: string;
  pull_count: number;
  commit_count: number;
  lines_added: number;
  lines_removed: number;
}

export interface IEndpointTypes {
  "stats/overall": {
    request: null;
    response: IOverallStats[] | null;
  };
  "stats/students": {
    request: null;
    response: IStudentStats[];
  };
  oauth: {
    request: {
      code: string;
      type: UserType;
    };
    response: {
      email: string;
      is_new_user: boolean;
      jwt: string;
      name: string;
      type: UserType;
      username: string;
      college: string | undefined;
    };
  };
  profile: {
    request: null;
    response: {
      name: string;
      username: string;
      email: string;
      type: UserType;
    };
  };
  "student/form": {
    request: {
      username: string;
      name: string;
      email: string;
      college: string;
    };
    response: IHTTPMessage;
  };
  "student/dashboard": {
    request: null;
    response: {
      name: string;
      username: string;
      college: string;
      passed_mid_evals: boolean;
      passed_end_evals: boolean;
      blog_link: string;
      commit_count: number;
      pull_count: number;
      lines_added: number;
      lines_removed: number;
      languages_used: string[];
      pulls: string[];
      projects_worked: { name: string; repo_link: string }[];
    };
  };
  "mentor/form": {
    request: {
      username: string;
      name: string;
      email: string;
    };
    response: IHTTPMessage;
  };
  project: {
    request: IProjectReg | IProjectEdit;
    response: IProject[];
  };
  "project/unapproved": {
    request: null;
    response: IProject[];
  };
  isadmin: {
    request: null;
    response: {
      is_admin: boolean;
    };
  };
  "mentor/dashboard": {
    request: null;
    response: {
      name: string;
      username: string;
      email: string;
      projects: IProjectDashboardInfo[];
      students: IStudentInfo[];
    };
  };
  "student/bloglink": {
    request: {
      username: string;
      blog_link: string;
    };
    response: null;
  };
  [route: `project/${number}`]: {
    request: null;
    response: IProject;
  };
  [route: `project/${number}/approve`]: {
    request: null;
    response: IHTTPMessage;
  };
}

export interface IMentor {
  name: string;
  username: string;
}

export interface IStudentInfo {
  name: string;
  username: string;
}

export interface IProject {
  id: number;
  name: string;
  description: string;
  tags: string[];
  repo_link: string;
  comm_channel: string;
  readme_link: string;
  mentor: IMentor;
  secondary_mentor: IMentor;
}

interface IProjectReg {
  name: string;
  description: string;
  tags: string[];
  repo_link: string;
  comm_channel: string;
  readme_link: string;
  secondary_mentor_username: string;
  mentor_username: string;
}

interface IProjectEdit extends IProjectReg {
  id: number;
}

export interface IProjectDashboardInfo extends IProject {
  project_status: boolean;
  status_remark?: string | null;
  commit_count: number;
  pull_count: number;
  lines_added: number;
  lines_removed: number;
  pulls: string[];
}

export interface IProjectTags {
  [key: string]: string;
}
