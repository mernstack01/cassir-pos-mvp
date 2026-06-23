import { FormEvent, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { login } from "../api/auth";
import { getApiError } from "../api/client";
import { useAuthStore } from "../store/authStore";

export const Login = () => {
  const navigate = useNavigate();
  const setSession = useAuthStore((state) => state.setSession);
  const [tenantId, setTenantId] = useState("tenant-a");
  const [email, setEmail] = useState("cashier@tenant-a.test");
  const [password, setPassword] = useState("password123");

  const mutation = useMutation({
    mutationFn: login,
    onSuccess: ({ token, user }) => {
      setSession(token, user);
      navigate(user.role === "admin" ? "/admin/report" : "/products");
    }
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    mutation.mutate({ tenantId, email, password });
  };

  return (
    <section className="auth-panel">
      <form onSubmit={submit} className="panel">
        <h1>Cashier Login</h1>
        <label>
          Tenant
          <select value={tenantId} onChange={(event) => {
            const nextTenant = event.target.value;
            setTenantId(nextTenant);
            setEmail(`cashier@${nextTenant}.test`);
          }}>
            <option value="tenant-a">tenant-a</option>
            <option value="tenant-b">tenant-b</option>
          </select>
        </label>
        <label>
          Email
          <input value={email} onChange={(event) => setEmail(event.target.value)} />
        </label>
        <label>
          Password
          <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} />
        </label>
        {mutation.isError && <p className="error">{getApiError(mutation.error)}</p>}
        <button disabled={mutation.isPending}>{mutation.isPending ? "Signing in..." : "Login"}</button>
        <p className="hint">Try admin@tenant-a.test for admin reports. Password: password123.</p>
      </form>
    </section>
  );
};
