import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import api from "../../services/api";

export const fetchMe = createAsyncThunk("auth/me", async () => (await api.get("/auth/me")).data.user);
export const signIn = createAsyncThunk("auth/login", async (credentials) => (await api.post("/auth/login", credentials)).data.user);
export const signUp = createAsyncThunk("auth/register", async (details) => (await api.post("/auth/register", details)).data.user);
export const signOut = createAsyncThunk("auth/logout", async () => {
  await api.post("/auth/logout");
});

const authSlice = createSlice({
  name: "auth",
  initialState: { user: null, status: "idle", error: null },
  reducers: { clearAuthError(state) { state.error = null; } },
  extraReducers(builder) {
    builder
      .addCase(fetchMe.pending, (state) => { state.status = "loading"; })
      .addCase(fetchMe.fulfilled, (state, action) => { state.status = "ready"; state.user = action.payload; })
      .addCase(fetchMe.rejected, (state) => { state.status = "ready"; })
      .addCase(signIn.fulfilled, (state, action) => { state.user = action.payload; state.error = null; })
      .addCase(signUp.fulfilled, (state, action) => { state.user = action.payload; state.error = null; })
      .addCase(signOut.fulfilled, (state) => { state.user = null; })
      .addMatcher((action) => [signIn.rejected.type, signUp.rejected.type].includes(action.type), (state, action) => { state.error = action.error.message; });
  }
});

export const { clearAuthError } = authSlice.actions;
export default authSlice.reducer;
