import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useContext, useEffect, useState } from "react";
import api from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(null);
  const [usuario, setUsuario] = useState(null);
  const [rol, setRol] = useState(null);
  const [loading, setLoading] = useState(true);

  const saveSession = async ({ token, usuario, rol }) => {
    await AsyncStorage.setItem("token", token);
    await AsyncStorage.setItem("usuario", JSON.stringify(usuario));
    await AsyncStorage.setItem("rol", rol);

    setToken(token);
    setUsuario(usuario);
    setRol(rol);
  };

  const restoreSession = async () => {
    try {
      const storedToken = await AsyncStorage.getItem("token");
      const storedUsuario = await AsyncStorage.getItem("usuario");
      const storedRol = await AsyncStorage.getItem("rol");

      if (storedToken && storedUsuario && storedRol) {
        setToken(storedToken);
        setUsuario(JSON.parse(storedUsuario));
        setRol(storedRol);
      }
    } catch (error) {
      await logout();
    } finally {
      setLoading(false);
    }
  };

  const login = async (credentials) => {
    const response = await api.post("/auth/login", credentials);

    const data = response.data;

    await saveSession({
      token: data.token,
      usuario: data.usuario,
      rol: data.rol || data.usuario?.rol,
    });

    return {
      usuario: data.usuario,
      rol: data.rol || data.usuario?.rol,
      token: data.token,
    };
  };

  const logout = async () => {
    await AsyncStorage.removeItem("token");
    await AsyncStorage.removeItem("usuario");
    await AsyncStorage.removeItem("rol");

    setToken(null);
    setUsuario(null);
    setRol(null);
  };

  useEffect(() => {
    restoreSession();
  }, []);

  return (
    <AuthContext.Provider
      value={{
        token,
        usuario,
        rol,
        loading,
        login,
        logout,
        restoreSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
