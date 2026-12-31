import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useNavigate } from "react-router-dom";
import { UserType } from "./types";
import { makeRequest } from "./backend";
import { ROUTER_PATHS } from "./constants";

type MENTOR_FORM = typeof ROUTER_PATHS.MENTOR_FORM;
type STUDENT_FORM = typeof ROUTER_PATHS.STUDENT_FORM;
type MENTOR_DASHBOARD = typeof ROUTER_PATHS.MENTOR_DASHBOARD;
type STUDENT_DASHBOARD = typeof ROUTER_PATHS.STUDENT_DASHBOARD;

interface IUserAuthData {
  username: string;
  name: string;
  email: string;
  type: UserType;
  college: string | undefined;
}

interface ILocalStorageAuthObj {
  jwt: string;
  isRegistered: boolean;
  userData: IUserAuthData;
}
const DEFAULT_AUTH_OBJ: ILocalStorageAuthObj = {
  // Random defaults
  jwt: "",
  isRegistered: false,
  userData: {
    username: "",
    name: "",
    email: "",
    type: "mentor",
    college: "",
  },
};

interface IAuthContext {
  isAuthenticated: boolean;
  isRegistered: boolean;
  jwt: string;
  userData: IUserAuthData;
  formLink: STUDENT_FORM | MENTOR_FORM;
  dashboardLink: STUDENT_DASHBOARD | MENTOR_DASHBOARD;
  setUserType: (type: UserType) => void;
  updateUserData: (
    name: string,
    email: string,
    college: string | undefined,
  ) => void;
  onLogin: (auth: ILocalStorageAuthObj) => void;
  onRegister: (auth: IUserAuthData) => void;
  onLogout: (redirectToHome?: boolean) => void;
}

const DEFAULT_AUTH_CONTEXT: IAuthContext = {
  isAuthenticated: false,
  isRegistered: false,
  // Random defaults
  userData: DEFAULT_AUTH_OBJ.userData,
  formLink: ROUTER_PATHS.STUDENT_FORM,
  dashboardLink: ROUTER_PATHS.STUDENT_DASHBOARD,
  jwt: DEFAULT_AUTH_OBJ.jwt,
  setUserType: () => {},
  updateUserData: () => {},
  onLogin: () => {},
  onRegister: () => {},
  onLogout: () => {},
};

const AUTH_STORAGE_KEY = "auth";

function isValidUserType(value: unknown): value is UserType {
  return value === "mentor" || value === "student";
}

function isValidAuthObj(value: unknown): value is ILocalStorageAuthObj {
  if (typeof value !== "object" || value === null) return false;
  const obj = value as Record<string, unknown>;
  if (typeof obj.jwt !== "string" || typeof obj.isRegistered !== "boolean") {
    return false;
  }
  if (typeof obj.userData !== "object" || obj.userData === null) {
    return false;
  }
  const user = obj.userData as Record<string, unknown>;
  return (
    typeof user.username === "string" &&
    typeof user.name === "string" &&
    typeof user.email === "string" &&
    isValidUserType(user.type) &&
    (user.college === undefined ||
      user.college === null ||
      typeof user.college === "string")
  );
}

const getLsAuthObj = (): ILocalStorageAuthObj | null => {
  try {
    const lsAuthKey = localStorage.getItem(AUTH_STORAGE_KEY);
    if (lsAuthKey === null) return null;

    const parsed: unknown = JSON.parse(lsAuthKey);
    if (isValidAuthObj(parsed)) {
      return parsed;
    }

    localStorage.removeItem(AUTH_STORAGE_KEY);
    return null;
  } catch {
    try {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      /* ignore storage errors */
    }
    return null;
  }
};

const saveLsAuthObj = (auth: ILocalStorageAuthObj): void => {
  try {
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(auth));
  } catch {
    /* ignore storage errors */
  }
};

const clearLsAuthObj = (): void => {
  try {
    localStorage.removeItem(AUTH_STORAGE_KEY);
  } catch {
    /* ignore storage errors */
  }
};

const AuthContext = createContext<IAuthContext>(DEFAULT_AUTH_CONTEXT);

export const useAuthContext = () => useContext(AuthContext);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();

  const [userAuth, setUserAuth] = useState<ILocalStorageAuthObj>(
    () => getLsAuthObj() ?? DEFAULT_AUTH_OBJ,
  );
  const userAuthRef = useRef(userAuth);
  userAuthRef.current = userAuth;
  const initialJwtRef = useRef(userAuth.jwt);
  const initialCollegeRef = useRef(userAuth.userData.college);

  const [isAuthenticated, setIsAuthenticated] = useState(
    () => userAuth.jwt !== "",
  );

  const [isRegistered, setIsRegistered] = useState(() => userAuth.isRegistered);

  const formLink: IAuthContext["formLink"] =
    userAuth.userData.type === "mentor"
      ? ROUTER_PATHS.MENTOR_FORM
      : ROUTER_PATHS.STUDENT_FORM;

  const dashboardLink: IAuthContext["dashboardLink"] =
    userAuth.userData.type === "mentor"
      ? ROUTER_PATHS.MENTOR_DASHBOARD
      : ROUTER_PATHS.STUDENT_DASHBOARD;

  const setUserType = useCallback((type: UserType) => {
    const next: ILocalStorageAuthObj = {
      ...userAuthRef.current,
      userData: {
        ...userAuthRef.current.userData,
        type,
      },
    };
    userAuthRef.current = next;
    saveLsAuthObj(next);
    setUserAuth(next);
  }, []);

  const updateUserData = useCallback(
    (name: string, email: string, college: string | undefined = undefined) => {
      const next: ILocalStorageAuthObj = {
        ...userAuthRef.current,
        userData: {
          ...userAuthRef.current.userData,
          name,
          email,
          college,
        },
      };
      userAuthRef.current = next;
      saveLsAuthObj(next);
      setUserAuth(next);
    },
    [],
  );

  const onLogin = useCallback((auth: ILocalStorageAuthObj) => {
    userAuthRef.current = auth;
    saveLsAuthObj(auth);
    setIsAuthenticated(auth.jwt !== "");
    setIsRegistered(auth.isRegistered);
    setUserAuth(auth);
  }, []);

  const onRegister = useCallback((userData: IUserAuthData) => {
    const next: ILocalStorageAuthObj = {
      ...userAuthRef.current,
      userData,
      isRegistered: true,
    };
    userAuthRef.current = next;
    saveLsAuthObj(next);
    setIsRegistered(true);
    setUserAuth(next);
  }, []);

  const onLogout = useCallback(
    (redirectToHome = true) => {
      userAuthRef.current = DEFAULT_AUTH_OBJ;
      clearLsAuthObj();

      setIsAuthenticated(false);
      setIsRegistered(false);
      setUserAuth(DEFAULT_AUTH_OBJ);

      if (redirectToHome) {
        navigate("/");
      }
    },
    [navigate],
  );

  // Load the profile once on mount if a stored JWT exists
  useEffect(() => {
    const jwt = initialJwtRef.current;
    if (!jwt) return;

    let cancelled = false;
    makeRequest("profile", "get", null, jwt)
      .then(({ response, is_ok }) => {
        if (cancelled) return;
        if (is_ok) {
          onRegister({
            username: response.username,
            name: response.name,
            email: response.email,
            college: initialCollegeRef.current,
            type: response.type,
          });
        } else if (response.status_code === 400) {
          const next: ILocalStorageAuthObj = {
            ...userAuthRef.current,
            isRegistered: false,
          };
          userAuthRef.current = next;
          saveLsAuthObj(next);
          setIsRegistered(false);
          setUserAuth(next);
        } else {
          onLogout();
        }
      })
      .catch((err) => {
        if (!cancelled) {
          console.log("Error fetching profile from the backend: ", err);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [onLogout, onRegister]);

  const value = useMemo(
    () => ({
      isAuthenticated,
      isRegistered,
      userData: userAuth.userData,
      formLink,
      dashboardLink,
      jwt: userAuth.jwt,
      setUserType,
      onLogin,
      onRegister,
      onLogout,
      updateUserData,
    }),
    [
      isAuthenticated,
      isRegistered,
      userAuth,
      formLink,
      dashboardLink,
      setUserType,
      onLogin,
      onRegister,
      onLogout,
      updateUserData,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
