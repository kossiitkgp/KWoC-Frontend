import { useEffect, useRef, useState } from "react";
import { useAuthContext } from "../util/auth";
import { useLocation, useNavigate } from "react-router-dom";
import { makeRequest } from "../util/backend";
import { clearOAuthState, verifyOAuthState } from "../util/oauth";

function OAuth() {
  const authContext = useAuthContext();
  const [err, setErr] = useState<string | null>(null);
  const navigate = useNavigate();
  const { search } = useLocation();
  const authContextRef = useRef(authContext);
  authContextRef.current = authContext;
  const isMountedRef = useRef(true);
  const requestedCodeRef = useRef<string | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    const urlParams = new URLSearchParams(search);
    const oauthCode = urlParams.get("code");
    const oauthError = urlParams.get("error");

    if (oauthError !== null || oauthCode === null) {
      // GitHub sent the user back without a code (e.g. they declined):
      // drop the stored state so it cannot be replayed, and keep the
      // message on screen instead of navigating away from it.
      clearOAuthState();
      setErr(
        oauthError !== null
          ? "GitHub login was not completed. Please try again."
          : "No OAuth code found. Please try logging in again.",
      );
      return;
    }

    if (requestedCodeRef.current === oauthCode) {
      return;
    }
    requestedCodeRef.current = oauthCode;

    // Verify after the single-run guard above: StrictMode runs this
    // effect twice in development, and verifyOAuthState consumes the
    // stored state, so a second run must not verify (and fail) again.
    if (!verifyOAuthState(urlParams.get("state"))) {
      setErr("Login state did not match. Please try logging in again.");
      return;
    }

    const loginHandler = async () => {
      const { userData, onLogin, onLogout } = authContextRef.current;
      try {
        const authRes = await makeRequest("oauth", "post", {
          code: oauthCode,
          type: userData.type,
        });

        if (!isMountedRef.current) return;

        if (!authRes.is_ok) {
          setErr(authRes.response.message);
        } else {
          const auth = authRes.response;
          const studentRegOpen =
            import.meta.env.VITE_REGISTRATIONS_OPEN === "true";
          const mentorRegOpen =
            studentRegOpen || import.meta.env.VITE_MENTOR_REG_OPEN === "true";
          const regOpenForType =
            auth.type === "mentor" ? mentorRegOpen : studentRegOpen;

          if (auth.is_new_user && !regOpenForType) {
            onLogout(false);
            setErr("Registrations are closed.");
            return;
          }

          onLogin({
            jwt: auth.jwt,
            isRegistered: !auth.is_new_user,
            userData: {
              username: auth.username,
              name: auth.name,
              email: auth.email,
              type: auth.type,
              college: auth.college,
            },
          });
        }
      } catch (e) {
        if (!isMountedRef.current) return;
        setErr("Error connecting to the server. Please try again later.");
        console.log(e);
      }
    };

    loginHandler();
  }, [search, navigate]);

  useEffect(() => {
    if (authContext.isAuthenticated) {
      if (authContext.isRegistered) {
        navigate(authContext.dashboardLink);
      } else {
        navigate(authContext.formLink);
      }
    }
  }, [
    authContext.isAuthenticated,
    authContext.isRegistered,
    authContext.dashboardLink,
    authContext.formLink,
    navigate,
  ]);

  return (
    <div style={{ display: "flex", justifyContent: "center", padding: "2rem" }}>
      {err === null ? (
        <div>Redirecting...</div>
      ) : (
        <div className="error-message" role="alert">
          {err}
        </div>
      )}
    </div>
  );
}

export default OAuth;
