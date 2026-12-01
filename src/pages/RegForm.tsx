import { useNavigate } from "react-router-dom";
import { useAuthContext } from "../util/auth";
import { useEffect, useState } from "react";
import Form, { type InputSettings } from "../components/Form";
import { makeRequest } from "../util/backend";

function RegForm({ isStudent }: { isStudent: boolean }) {
  const authContext = useAuthContext();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  const userType = isStudent ? "student" : "mentor";

  const [isRegistering, setIsRegistering] = useState(false);
  const registrationsOpen =
    import.meta.env.VITE_REGISTRATIONS_OPEN === "true" ||
    (!isStudent && import.meta.env.VITE_MENTOR_REG_OPEN === "true");

  useEffect(() => {
    setIsRegistering(!authContext.isRegistered);

    if (!authContext.isRegistered && !registrationsOpen) {
      authContext.onLogout();
      navigate("/");
      return;
    }

    if (!authContext.isAuthenticated) {
      navigate("/");
      return;
    }
    if (authContext.userData.type !== userType) {
      navigate("/");
      return;
    }
  }, [
    authContext.isAuthenticated,
    authContext.isRegistered,
    authContext.userData.type,
    userType,
  ]);

  const title = isRegistering
    ? `Complete ${userType[0].toUpperCase() + userType.slice(1)} Registration`
    : "Edit Your Information";

  const fields: InputSettings = {
    name: {
      field: "Name",
      placeholder: "Jane Doe",
      type: "text",
      defaultValue: authContext.userData.name ?? "",
      required: true,
    },
    email: {
      field: "Email",
      placeholder: "jane.doe@example.com",
      type: "email",
      defaultValue: authContext.userData.email ?? "",
      required: true,
    },
  };

  if (isStudent) {
    fields["college"] = {
      field: "College (Optional)",
      placeholder: "IIT Kharagpur",
      type: "text",
      defaultValue: authContext.userData?.college ?? "",
      required: false,
    };
  }

  return (
    <div>
      <Form
        title={title}
        error={error}
        info={info}
        loading={loading}
        disabled={loading}
        submitWithoutChange={isRegistering}
        staticMessage={
          isStudent
            ? "Note: Students cannot register as mentors"
            : "Note: Mentors cannot register as students"
        }
        fields={fields}
        onCancel={() => {
          if (isRegistering) authContext.onLogout();
          else navigate(authContext.dashboardLink);
        }}
        onSubmit={async (responses) => {
          setError(null);
          setInfo(null);

          const userData = {
            username: authContext.userData.username,
            name: responses.name,
            email: responses.email,
            college: responses.college,
          };

          try {
            setLoading(true);
            const res = await makeRequest(
              `${userType}/form`,
              isRegistering ? "post" : "put",
              userData,
              authContext.jwt,
            );

            if (!res.is_ok) setError(res.response.message);
            else {
              if (isRegistering) {
                authContext.onRegister({ ...userData, type: userType });

                navigate(authContext.dashboardLink);
              } else {
                authContext.updateUserData(
                  responses.name,
                  responses.email,
                  responses?.college,
                );
                setInfo("Information successfully changed.");
              }
            }

            setLoading(false);
            return res.is_ok;
          } catch (e) {
            setError("Error sending the request. Please try again later.");
            setLoading(false);

            console.log(e);
            return false;
          }
        }}
      />
    </div>
  );
}

export default RegForm;
