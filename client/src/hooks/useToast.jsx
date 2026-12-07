import { createContext, useContext, useMemo, useState } from "react";

const ToastContext = createContext(() => {});

export function ToastProvider({ children }) {
  const [message, setMessage] = useState("");
  const toast = useMemo(() => (text) => {
    setMessage(text);
    window.setTimeout(() => setMessage(""), 2800);
  }, []);
  return (
    <ToastContext.Provider value={toast}>
      {children}
      {message && <div role="status" className="toast">{message}</div>}
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
