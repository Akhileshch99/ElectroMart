import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import api from "../../services/api";

export const fetchProducts = createAsyncThunk("products/list", async (params = {}) => {
  const { data } = await api.get("/products", { params });
  return data;
});

const productsSlice = createSlice({
  name: "products",
  initialState: { items: [], pagination: null, status: "idle", error: null },
  reducers: {},
  extraReducers(builder) {
    builder
      .addCase(fetchProducts.pending, (state) => { state.status = "loading"; state.error = null; })
      .addCase(fetchProducts.fulfilled, (state, action) => {
        state.status = "ready"; state.items = action.payload.products; state.pagination = action.payload.pagination;
      })
      .addCase(fetchProducts.rejected, (state, action) => { state.status = "error"; state.error = action.error.message; });
  }
});

export default productsSlice.reducer;
